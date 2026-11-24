import uuid
from datetime import datetime, timedelta
import pytest
from app.core.database import SessionLocal
from app.models.usuario import Usuario
from app.models.paciente import Paciente
from app.models.sessao import Sessao
from app.models.bloqueio_agenda import BloqueioAgenda
from app.core.security import get_password_hash
from app.services.agenda_service import verificar_conflito_horario


@pytest.fixture
def db_session():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        session.close()


@pytest.fixture
def doutora_e_paciente(db_session):
    # Doutora
    doutora = db_session.query(Usuario).filter(Usuario.email == "doutora_teste@clinica.com.br").first()
    if not doutora:
        doutora = Usuario(
            nome="Doutora Teste",
            email="doutora_teste@clinica.com.br",
            senha=get_password_hash("Doutora@123"),
            role="Doutora",
            status=True
        )
        db_session.add(doutora)
        db_session.commit()
        db_session.refresh(doutora)

    # Paciente
    paciente = db_session.query(Paciente).filter(Paciente.nome_completo == "Paciente Teste Agenda").first()
    if not paciente:
        paciente = Paciente(
            nome_completo="Paciente Teste Agenda",
            data_nascimento=datetime(2018, 5, 10).date(),
            sexo="Masculino",
            status=True
        )
        db_session.add(paciente)
        db_session.commit()
        db_session.refresh(paciente)

    return doutora, paciente


def test_verificar_conflito_sem_sobreposicao(db_session, doutora_e_paciente):
    doutora, _ = doutora_e_paciente
    inicio = datetime(2026, 11, 10, 8, 0)
    fim = datetime(2026, 11, 10, 9, 0)
    conflito = verificar_conflito_horario(db_session, doutora.id, inicio, fim)
    assert conflito is None


def test_verificar_conflito_com_sessao_ativa(db_session, doutora_e_paciente):
    doutora, paciente = doutora_e_paciente
    inicio = datetime(2026, 11, 11, 10, 0)
    fim = datetime(2026, 11, 11, 11, 0)

    # Cria sessão ativa
    sessao = Sessao(
        paciente_id=paciente.id,
        usuario_id=doutora.id,
        data_hora_inicio=inicio,
        data_hora_fim=fim,
        status="Agendada"
    )
    db_session.add(sessao)
    db_session.commit()

    # Tentativa com sobreposição parcial (10:30 às 11:30)
    conflito = verificar_conflito_horario(
        db_session,
        doutora.id,
        datetime(2026, 11, 11, 10, 30),
        datetime(2026, 11, 11, 11, 30)
    )
    assert conflito is not None
    assert "já existe uma sessão agendada" in conflito

    # Limpeza
    db_session.delete(sessao)
    db_session.commit()


def test_sessao_cancelada_nao_gera_conflito(db_session, doutora_e_paciente):
    doutora, paciente = doutora_e_paciente
    inicio = datetime(2026, 11, 12, 14, 0)
    fim = datetime(2026, 11, 12, 15, 0)

    sessao_cancelada = Sessao(
        paciente_id=paciente.id,
        usuario_id=doutora.id,
        data_hora_inicio=inicio,
        data_hora_fim=fim,
        status="Cancelada"
    )
    db_session.add(sessao_cancelada)
    db_session.commit()

    # Mesmo horário exato
    conflito = verificar_conflito_horario(db_session, doutora.id, inicio, fim)
    assert conflito is None

    # Limpeza
    db_session.delete(sessao_cancelada)
    db_session.commit()


def test_verificar_conflito_com_bloqueio_ativo(db_session, doutora_e_paciente):
    doutora, _ = doutora_e_paciente
    inicio_bloqueio = datetime(2026, 11, 13, 13, 0)
    fim_bloqueio = datetime(2026, 11, 13, 17, 0)

    bloqueio = BloqueioAgenda(
        usuario_id=doutora.id,
        data_hora_inicio=inicio_bloqueio,
        data_hora_fim=fim_bloqueio,
        motivo="Reunião Clínica e Supervisão",
        status=True
    )
    db_session.add(bloqueio)
    db_session.commit()

    # Tentativa de agendamento dentro do intervalo bloqueado (14:00 às 15:00)
    conflito = verificar_conflito_horario(
        db_session,
        doutora.id,
        datetime(2026, 11, 13, 14, 0),
        datetime(2026, 11, 13, 15, 0)
    )
    assert conflito is not None
    assert "existe um bloqueio de agenda" in conflito
    assert "Reunião Clínica" in conflito

    # Limpeza
    db_session.delete(bloqueio)
    db_session.commit()


from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings

client = TestClient(app)


@pytest.fixture
def tokens(db_session, doutora_e_paciente):
    doutora, _ = doutora_e_paciente

    # Secretária
    secretaria = db_session.query(Usuario).filter(Usuario.email == "secretaria_agenda@clinica.com.br").first()
    if not secretaria:
        secretaria = Usuario(
            nome="Secretária Agenda",
            email="secretaria_agenda@clinica.com.br",
            senha=get_password_hash("Secretaria@123"),
            role="Secretária",
            status=True
        )
        db_session.add(secretaria)
        db_session.commit()
        db_session.refresh(secretaria)

    # Login Doutora
    r_doc = client.post(
        f"{settings.API_V1_STR}/auth/login",
        json={"email": "doutora_teste@clinica.com.br", "senha": "Doutora@123"}
    )
    token_doc = r_doc.json()["access_token"]

    # Login Secretária
    r_sec = client.post(
        f"{settings.API_V1_STR}/auth/login",
        json={"email": "secretaria_agenda@clinica.com.br", "senha": "Secretaria@123"}
    )
    token_sec = r_sec.json()["access_token"]

    # Login Admin
    r_admin = client.post(
        f"{settings.API_V1_STR}/auth/login",
        json={"email": settings.FIRST_SUPERUSER_EMAIL, "senha": settings.FIRST_SUPERUSER_PASSWORD}
    )
    token_admin = r_admin.json()["access_token"]

    return {"doutora": token_doc, "secretaria": token_sec, "admin": token_admin, "doutora_user": doutora}


def test_api_criar_sessao_e_conflito(tokens, doutora_e_paciente, db_session):
    doutora, paciente = doutora_e_paciente
    token_sec = tokens["secretaria"]

    inicio = "2026-11-20T09:00:00"
    fim = "2026-11-20T10:00:00"

    # Limpa dados prévios se existirem
    db_session.query(Sessao).filter(
        Sessao.usuario_id == doutora.id,
        Sessao.data_hora_inicio == datetime(2026, 11, 20, 9, 0)
    ).delete()
    db_session.commit()

    # 1. Secretária cria sessão
    res = client.post(
        f"{settings.API_V1_STR}/sessoes",
        headers={"Authorization": f"Bearer {token_sec}"},
        json={
            "paciente_id": str(paciente.id),
            "usuario_id": str(doutora.id),
            "data_hora_inicio": inicio,
            "data_hora_fim": fim
        }
    )
    assert res.status_code == 201
    sessao_id = res.json()["id"]
    assert res.json()["status"] == "Agendada"

    # 2. Conflito: tentativa no mesmo horário deve dar 409
    res_conflito = client.post(
        f"{settings.API_V1_STR}/sessoes",
        headers={"Authorization": f"Bearer {token_sec}"},
        json={
            "paciente_id": str(paciente.id),
            "usuario_id": str(doutora.id),
            "data_hora_inicio": "2026-11-20T09:30:00",
            "data_hora_fim": "2026-11-20T10:30:00"
        }
    )
    assert res_conflito.status_code == 409
    assert "Conflito de horário" in res_conflito.json()["detail"]

    # 3. Atualizar status para Realizada
    res_status = client.patch(
        f"{settings.API_V1_STR}/sessoes/{sessao_id}/status",
        headers={"Authorization": f"Bearer {token_sec}"},
        json={"status": "Realizada"}
    )
    assert res_status.status_code == 200
    assert res_status.json()["status"] == "Realizada"

    # Limpeza ao final
    db_session.query(Sessao).filter(Sessao.id == uuid.UUID(sessao_id)).delete()
    db_session.commit()


def test_api_bloqueio_e_consulta_agenda(tokens, doutora_e_paciente):
    doutora, _ = doutora_e_paciente
    token_doc = tokens["doutora"]
    token_sec = tokens["secretaria"]

    inicio = "2026-11-21T14:00:00"
    fim = "2026-11-21T16:00:00"

    # Doutora cria bloqueio
    res_bloq = client.post(
        f"{settings.API_V1_STR}/bloqueios",
        headers={"Authorization": f"Bearer {token_doc}"},
        json={
            "usuario_id": str(doutora.id),
            "data_hora_inicio": inicio,
            "data_hora_fim": fim,
            "motivo": "Capacitação"
        }
    )
    assert res_bloq.status_code == 201
    bloqueio_id = res_bloq.json()["id"]

    # Consulta agenda no período
    res_agenda = client.get(
        f"{settings.API_V1_STR}/agenda?data_inicio=2026-11-21T00:00:00&data_fim=2026-11-21T23:59:59",
        headers={"Authorization": f"Bearer {token_sec}"}
    )
    assert res_agenda.status_code == 200
    data = res_agenda.json()
    assert any(b["id"] == bloqueio_id for b in data["bloqueios"])

    # Cancela bloqueio
    res_del = client.delete(
        f"{settings.API_V1_STR}/bloqueios/{bloqueio_id}",
        headers={"Authorization": f"Bearer {token_sec}"}
    )
    assert res_del.status_code == 200


def test_rf08_bloqueio_dados_clinicos_secretaria(tokens, doutora_e_paciente):
    _, paciente = doutora_e_paciente
    token_sec = tokens["secretaria"]
    token_doc = tokens["doutora"]

    # Secretária tenta acessar prontuário clínico -> DEVE retornar 403 Forbidden
    res_sec = client.get(
        f"{settings.API_V1_STR}/clinico/prontuario/{paciente.id}",
        headers={"Authorization": f"Bearer {token_sec}"}
    )
    assert res_sec.status_code == 403
    assert "restrita" in res_sec.json()["detail"].lower() or "negado" in res_sec.json()["detail"].lower()

    # Doutora acessa prontuário clínico -> DEVE retornar 200 OK
    res_doc = client.get(
        f"{settings.API_V1_STR}/clinico/prontuario/{paciente.id}",
        headers={"Authorization": f"Bearer {token_doc}"}
    )
    assert res_doc.status_code == 200

    # Administração tenta acessar a agenda -> DEVE retornar 403 Forbidden (Admin só tem acesso a Usuários)
    token_admin = tokens["admin"]
    res_admin_agenda = client.get(
        f"{settings.API_V1_STR}/agenda?periodo=dia&data_referencia=2026-11-20",
        headers={"Authorization": f"Bearer {token_admin}"}
    )
    assert res_admin_agenda.status_code == 403
