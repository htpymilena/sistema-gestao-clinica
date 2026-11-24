import uuid
from datetime import datetime, date, timedelta
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.config import settings
from app.core.database import get_db
from app.models.base import BaseEntity
from app.models.usuario import Usuario
from app.models.paciente import Paciente
from app.models.sessao import Sessao
from app.models.anamnese import Anamnese
from app.models.anotacao_sessao import AnotacaoSessao
from app.core.security import get_password_hash, create_access_token

client = TestClient(app)


@pytest.fixture
def test_db():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    BaseEntity.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    session = TestingSessionLocal()

    # Criação de usuários com perfis distintos
    doutora = Usuario(
        id=uuid.uuid4(),
        nome="Dra. Fonoaudióloga",
        email="doutora@clinica.com.br",
        senha=get_password_hash("Doutora@123"),
        role="Doutora",
        status=True
    )
    secretaria = Usuario(
        id=uuid.uuid4(),
        nome="Secretária Recepção",
        email="secretaria@clinica.com.br",
        senha=get_password_hash("Secretaria@123"),
        role="Secretária",
        status=True
    )
    admin = Usuario(
        id=uuid.uuid4(),
        nome="Admin Sistema",
        email="admin@clinica.com.br",
        senha=get_password_hash("Admin@123"),
        role="Administração",
        status=True
    )
    session.add_all([doutora, secretaria, admin])
    session.commit()

    # Criação de pacientes de teste
    paciente1 = Paciente(
        id=uuid.uuid4(),
        nome_completo="Criança Teste Um",
        data_nascimento=date(2018, 6, 20),
        sexo="Masculino",
        status=True
    )
    paciente2 = Paciente(
        id=uuid.uuid4(),
        nome_completo="Criança Teste Dois",
        data_nascimento=date(2019, 1, 10),
        sexo="Feminino",
        status=True
    )
    session.add_all([paciente1, paciente2])
    session.commit()

    tokens = {
        "doutora": {"Authorization": f"Bearer {create_access_token(subject=str(doutora.id), role='Doutora')}"},
        "secretaria": {"Authorization": f"Bearer {create_access_token(subject=str(secretaria.id), role='Secretária')}"},
        "admin": {"Authorization": f"Bearer {create_access_token(subject=str(admin.id), role='Administração')}"},
    }

    yield {
        "session": session,
        "tokens": tokens,
        "doutora": doutora,
        "secretaria": secretaria,
        "admin": admin,
        "paciente1": paciente1,
        "paciente2": paciente2
    }

    session.close()
    app.dependency_overrides.clear()


def test_require_role_doutora_protection(test_db):
    tokens = test_db["tokens"]
    paciente_id = test_db["paciente1"].id
    dummy_uuid = uuid.uuid4()

    urls_get = [
        f"{settings.API_V1_STR}/clinico/prontuario/{paciente_id}",
        f"{settings.API_V1_STR}/clinico/anamnese/{paciente_id}",
        f"{settings.API_V1_STR}/clinico/anotacoes/{dummy_uuid}",
    ]

    # 1. Sem autenticação -> 401
    for url in urls_get:
        resp = client.get(url)
        assert resp.status_code == 401

    # 2. Secretária -> 403 Forbidden
    for url in urls_get:
        resp = client.get(url, headers=tokens["secretaria"])
        assert resp.status_code == 403

    # 3. Administração -> 403 Forbidden
    for url in urls_get:
        resp = client.get(url, headers=tokens["admin"])
        assert resp.status_code == 403

    # 4. Mutações protegidas contra Secretária e Admin
    anamnese_payload = {"escolaridade": "Infantil", "observacao": "Teste de acesso"}
    assert client.put(f"{settings.API_V1_STR}/clinico/anamnese/{paciente_id}", json=anamnese_payload, headers=tokens["secretaria"]).status_code == 403
    assert client.put(f"{settings.API_V1_STR}/clinico/anamnese/{paciente_id}", json=anamnese_payload, headers=tokens["admin"]).status_code == 403

    evolucao_payload = {"tipo": "Avaliativa", "texto_livre": "Tentativa indevida"}
    assert client.post(f"{settings.API_V1_STR}/clinico/prontuario/{paciente_id}/sessoes/{dummy_uuid}/anotacao", json=evolucao_payload, headers=tokens["secretaria"]).status_code == 403
    assert client.post(f"{settings.API_V1_STR}/clinico/prontuario/{paciente_id}/sessoes/{dummy_uuid}/anotacao", json=evolucao_payload, headers=tokens["admin"]).status_code == 403


def test_get_prontuario_paciente_inexistente(test_db):
    headers = test_db["tokens"]["doutora"]
    inexistente = uuid.uuid4()
    resp = client.get(f"{settings.API_V1_STR}/clinico/prontuario/{inexistente}", headers=headers)
    assert resp.status_code == 404
    assert resp.json()["detail"] == "Paciente não encontrado."


def test_get_prontuario_vazio(test_db):
    headers = test_db["tokens"]["doutora"]
    paciente = test_db["paciente1"]

    resp = client.get(f"{settings.API_V1_STR}/clinico/prontuario/{paciente.id}", headers=headers)
    assert resp.status_code == 200
    dados = resp.json()
    assert dados["paciente_id"] == str(paciente.id)
    assert dados["nome"] == paciente.nome_completo
    assert dados["anamnese"] is None
    assert dados["sessoes"] == []


def test_upsert_anamnese_criacao_e_edicao(test_db):
    headers = test_db["tokens"]["doutora"]
    paciente = test_db["paciente1"]

    # Inexistente
    resp_invalido = client.put(f"{settings.API_V1_STR}/clinico/anamnese/{uuid.uuid4()}", json={"escolaridade": "Pré"}, headers=headers)
    assert resp_invalido.status_code == 404

    # 1ª Gravação (criação)
    payload_inicial = {
        "escolaridade": "Educação Infantil II",
        "tipo_parto": "Normal",
        "intercorrencias": "Nenhuma",
        "seletividade_alimentar": "Prefere alimentos crocantes",
        "dificuldade_rotina": "Moderada",
        "sensibilidade_etiquetas": "Incomoda bastante",
        "historico_familiar": "Não relatado",
        "adesao_regras": "Boa com incentivo positivo",
        "observacao": "Primeira consulta de anamnese clínica."
    }
    resp1 = client.put(f"{settings.API_V1_STR}/clinico/anamnese/{paciente.id}", json=payload_inicial, headers=headers)
    assert resp1.status_code == 200
    dados1 = resp1.json()
    assert dados1["paciente_id"] == str(paciente.id)
    assert dados1["tipo_parto"] == "Normal"
    data_registro_original = dados1["data_registro"]
    assert data_registro_original is not None

    # Consulta direta da anamnese
    resp_get = client.get(f"{settings.API_V1_STR}/clinico/anamnese/{paciente.id}", headers=headers)
    assert resp_get.status_code == 200
    assert resp_get.json()["observacao"] == "Primeira consulta de anamnese clínica."

    # 2ª Gravação (edição idempotente da mesma anamnese)
    payload_edicao = {
        "escolaridade": "Ensino Fundamental I",
        "tipo_parto": "Normal",
        "intercorrencias": "Nenhuma",
        "seletividade_alimentar": "Aceita melhor frutas agora",
        "dificuldade_rotina": "Melhorou com rotina visual",
        "sensibilidade_etiquetas": "Sem queixas",
        "historico_familiar": "Não relatado",
        "adesao_regras": "Excelente",
        "observacao": "Reavaliação e atualização da anamnese."
    }
    resp2 = client.put(f"{settings.API_V1_STR}/clinico/anamnese/{paciente.id}", json=payload_edicao, headers=headers)
    assert resp2.status_code == 200
    dados2 = resp2.json()
    assert dados2["id"] == dados1["id"]  # Mesmo registro persistido
    assert dados2["escolaridade"] == "Ensino Fundamental I"
    assert dados2["data_registro"] == data_registro_original  # Data original preservada!
    assert dados2["observacao"] == "Reavaliação e atualização da anamnese."


def test_post_evolucao_sessao_e_validacoes(test_db):
    session = test_db["session"]
    headers = test_db["tokens"]["doutora"]
    doutora = test_db["doutora"]
    paciente1 = test_db["paciente1"]
    paciente2 = test_db["paciente2"]

    agora = datetime.utcnow()

    # Sessão 1: Realizada para paciente 1
    sessao_realizada = Sessao(
        id=uuid.uuid4(),
        paciente_id=paciente1.id,
        usuario_id=doutora.id,
        data_hora_inicio=agora - timedelta(days=2),
        data_hora_fim=agora - timedelta(days=2) + timedelta(minutes=50),
        status="Realizada"
    )
    # Sessão 2: Agendada para paciente 1
    sessao_agendada = Sessao(
        id=uuid.uuid4(),
        paciente_id=paciente1.id,
        usuario_id=doutora.id,
        data_hora_inicio=agora + timedelta(days=1),
        data_hora_fim=agora + timedelta(days=1, minutes=50),
        status="Agendada"
    )
    # Sessão 3: Realizada para paciente 2
    sessao_paciente2 = Sessao(
        id=uuid.uuid4(),
        paciente_id=paciente2.id,
        usuario_id=doutora.id,
        data_hora_inicio=agora - timedelta(days=1),
        data_hora_fim=agora - timedelta(days=1) + timedelta(minutes=50),
        status="Realizada"
    )
    session.add_all([sessao_realizada, sessao_agendada, sessao_paciente2])
    session.commit()

    url_base = f"{settings.API_V1_STR}/clinico/prontuario/{paciente1.id}/sessoes"

    # 1. Paciente inexistente -> 404
    resp = client.post(
        f"{settings.API_V1_STR}/clinico/prontuario/{uuid.uuid4()}/sessoes/{sessao_realizada.id}/anotacao",
        json={"tipo": "Avaliativa", "texto_livre": "Teste"},
        headers=headers
    )
    assert resp.status_code == 404

    # 2. Sessão inexistente -> 404
    resp = client.post(
        f"{url_base}/{uuid.uuid4()}/anotacao",
        json={"tipo": "Avaliativa", "texto_livre": "Teste"},
        headers=headers
    )
    assert resp.status_code == 404

    # 3. Sessão de outro paciente -> 404
    resp = client.post(
        f"{url_base}/{sessao_paciente2.id}/anotacao",
        json={"tipo": "Avaliativa", "texto_livre": "Teste"},
        headers=headers
    )
    assert resp.status_code == 404

    # 4. Sessão com status Agendada (não Realizada) -> 400
    resp = client.post(
        f"{url_base}/{sessao_agendada.id}/anotacao",
        json={"tipo": "Avaliativa", "texto_livre": "Teste"},
        headers=headers
    )
    assert resp.status_code == 400
    assert "Realizada" in resp.json()["detail"]

    # 5. Texto vazio ou apenas espaços -> 422
    resp = client.post(
        f"{url_base}/{sessao_realizada.id}/anotacao",
        json={"tipo": "Avaliativa", "texto_livre": "   "},
        headers=headers
    )
    assert resp.status_code == 422

    # 6. Sucesso no registro da anotação -> 201 Created
    payload_sucesso = {
        "tipo": "Avaliativa",
        "texto_livre": "Paciente apresentou excelente compreensão verbal e atenção compartilhada."
    }
    resp = client.post(
        f"{url_base}/{sessao_realizada.id}/anotacao",
        json=payload_sucesso,
        headers=headers
    )
    assert resp.status_code == 201
    dados_anotacao = resp.json()
    assert dados_anotacao["sessao_id"] == str(sessao_realizada.id)
    assert dados_anotacao["tipo"] == "Avaliativa"
    assert "compreensão verbal" in dados_anotacao["texto_livre"]

    # 7. Tentativa de duplicidade na mesma sessão -> 409 Conflict
    resp_duplicado = client.post(
        f"{url_base}/{sessao_realizada.id}/anotacao",
        json={"tipo": "Interventiva", "texto_livre": "Segunda tentativa na mesma sessão."},
        headers=headers
    )
    assert resp_duplicado.status_code == 409
    assert "Já existe uma evolução" in resp_duplicado.json()["detail"]


def test_get_prontuario_ordem_cronologica_e_agregacao(test_db):
    session = test_db["session"]
    headers = test_db["tokens"]["doutora"]
    doutora = test_db["doutora"]
    paciente = test_db["paciente1"]

    agora = datetime.utcnow()

    # Criação da anamnese
    anamnese = Anamnese(
        id=uuid.uuid4(),
        paciente_id=paciente.id,
        escolaridade="Infantil I",
        tipo_parto="Cesariana",
        observacao="Observação de teste",
        data_registro=agora - timedelta(days=10),
        data_ultima_atualizacao=agora - timedelta(days=5)
    )
    session.add(anamnese)

    # Sessão Antiga (há 5 dias) com anotação
    s1 = Sessao(
        id=uuid.uuid4(),
        paciente_id=paciente.id,
        usuario_id=doutora.id,
        data_hora_inicio=agora - timedelta(days=5),
        data_hora_fim=agora - timedelta(days=5) + timedelta(minutes=50),
        status="Realizada"
    )
    # Sessão Intermediária (há 2 dias) com anotação
    s2 = Sessao(
        id=uuid.uuid4(),
        paciente_id=paciente.id,
        usuario_id=doutora.id,
        data_hora_inicio=agora - timedelta(days=2),
        data_hora_fim=agora - timedelta(days=2) + timedelta(minutes=50),
        status="Realizada"
    )
    # Sessão Recente (hoje) sem anotação
    s3 = Sessao(
        id=uuid.uuid4(),
        paciente_id=paciente.id,
        usuario_id=doutora.id,
        data_hora_inicio=agora,
        data_hora_fim=agora + timedelta(minutes=50),
        status="Realizada"
    )
    session.add_all([s1, s2, s3])
    session.commit()

    # Adicionar anotações
    a1 = AnotacaoSessao(
        id=uuid.uuid4(),
        sessao_id=s1.id,
        tipo="Avaliativa",
        texto_livre="Evolução mais antiga",
        data_registro=agora - timedelta(days=5)
    )
    a2 = AnotacaoSessao(
        id=uuid.uuid4(),
        sessao_id=s2.id,
        tipo="Interventiva",
        texto_livre="Evolução intermediária",
        data_registro=agora - timedelta(days=2)
    )
    session.add_all([a1, a2])
    session.commit()

    # Consulta do prontuário agregado
    resp = client.get(f"{settings.API_V1_STR}/clinico/prontuario/{paciente.id}", headers=headers)
    assert resp.status_code == 200
    prontuario = resp.json()

    assert prontuario["anamnese"]["escolaridade"] == "Infantil I"
    sessoes = prontuario["sessoes"]
    assert len(sessoes) == 3

    # Ordem cronológica da mais recente para a mais antiga: s3, depois s2, depois s1
    assert sessoes[0]["id"] == str(s3.id)
    assert sessoes[0]["evolucao"] is None  # Sem anotação

    assert sessoes[1]["id"] == str(s2.id)
    assert sessoes[1]["evolucao"]["tipo"] == "Interventiva"
    assert sessoes[1]["evolucao"]["texto_livre"] == "Evolução intermediária"

    assert sessoes[2]["id"] == str(s1.id)
    assert sessoes[2]["evolucao"]["tipo"] == "Avaliativa"
    assert sessoes[2]["evolucao"]["texto_livre"] == "Evolução mais antiga"
