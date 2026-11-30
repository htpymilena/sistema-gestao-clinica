import uuid
from datetime import datetime, timedelta
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings
from app.core.database import SessionLocal
from app.core.security import get_password_hash, create_access_token
from app.models.usuario import Usuario
from app.models.paciente import Paciente
from app.models.sessao import Sessao

client = TestClient(app)


@pytest.fixture
def auth_tokens():
    db = SessionLocal()
    try:
        # Garante Secretária
        secretaria = db.query(Usuario).filter(Usuario.email == "secretaria_test@clinica.com.br").first()
        if not secretaria:
            secretaria = Usuario(
                nome="Secretária Teste",
                email="secretaria_test@clinica.com.br",
                senha=get_password_hash("Secretaria@123"),
                role="Secretária",
                status=True
            )
            db.add(secretaria)
            db.commit()
            db.refresh(secretaria)

        # Garante Doutora
        doutora = db.query(Usuario).filter(Usuario.email == "doutora_test@clinica.com.br").first()
        if not doutora:
            doutora = Usuario(
                nome="Doutora Teste",
                email="doutora_test@clinica.com.br",
                senha=get_password_hash("Doutora@123"),
                role="Doutora",
                status=True
            )
            db.add(doutora)
            db.commit()
            db.refresh(doutora)

        # Garante Admin
        admin = db.query(Usuario).filter(Usuario.email == "admin_test@clinica.com.br").first()
        if not admin:
            admin = Usuario(
                nome="Admin Teste",
                email="admin_test@clinica.com.br",
                senha=get_password_hash("Admin@123"),
                role="Administração",
                status=True
            )
            db.add(admin)
            db.commit()
            db.refresh(admin)

        token_sec = create_access_token(subject=str(secretaria.id), role=secretaria.role, nome=secretaria.nome)
        token_doc = create_access_token(subject=str(doutora.id), role=doutora.role, nome=doutora.nome)
        token_admin = create_access_token(subject=str(admin.id), role=admin.role, nome=admin.nome)

        return {
            "sec_token": token_sec,
            "doc_token": token_doc,
            "admin_token": token_admin,
            "secretaria": secretaria,
            "doutora": doutora,
            "admin": admin
        }
    finally:
        db.close()


def test_create_paciente_success_and_validations(auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['sec_token']}"}

    # 1. Sucesso na criação atômica
    payload = {
        "nome_completo": "Lucas Henrique de Almeida",
        "data_nascimento": "2017-08-15",
        "sexo": "Masculino",
        "endereco": {
            "titulo_local": "Residência Principal",
            "cep": "01310-100",
            "logradouro": "Avenida Paulista",
            "numero": "1000",
            "bairro": "Bela Vista",
            "cidade": "São Paulo",
            "estado": "SP"
        },
        "responsaveis": [
            {
                "nome_completo": "Camila de Almeida",
                "cpf": "52998224725",
                "contato": "(11) 98888-7777",
                "parentesco": "Mãe"
            }
        ]
    }

    res = client.post(f"{settings.API_V1_STR}/pacientes", json=payload, headers=headers)
    assert res.status_code == 201
    data = res.json()
    assert data["nome_completo"] == "Lucas Henrique de Almeida"
    assert data["status"] is True
    assert len(data["enderecos"]) == 1
    assert data["enderecos"][0]["titulo_local"] == "Residência Principal"
    assert len(data["responsaveis"]) == 1
    assert data["responsaveis"][0]["cpf"] == "529.982.247-25"

    paciente_id = data["id"]

    # 2. Rejeição de CPF inválido (vazio)
    payload_cpf_invalido = dict(payload)
    payload_cpf_invalido["responsaveis"] = [
        {
            "nome_completo": "Pai Invalido",
            "cpf": "",
            "contato": "(11) 99999-9999",
            "parentesco": "Pai"
        }
    ]
    res_err = client.post(f"{settings.API_V1_STR}/pacientes", json=payload_cpf_invalido, headers=headers)
    assert res_err.status_code == 422


def test_list_and_search_pacientes(auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['sec_token']}"}

    # Listagem de ativos
    res = client.get(f"{settings.API_V1_STR}/pacientes?status_filter=ativos", headers=headers)
    assert res.status_code == 200
    lista = res.json()
    assert isinstance(lista, list)

    # Busca textual
    res_busca = client.get(f"{settings.API_V1_STR}/pacientes?busca=Lucas", headers=headers)
    assert res_busca.status_code == 200
    lista_busca = res_busca.json()
    assert any("Lucas" in p["nome_completo"] for p in lista_busca)


def test_get_and_update_paciente(auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['sec_token']}"}

    # Cria paciente para o teste
    create_payload = {
        "nome_completo": "Ana Clara Martins",
        "data_nascimento": "2019-02-20",
        "sexo": "Feminino",
        "endereco": {
            "titulo_local": "Casa",
            "cep": "04567-000",
            "logradouro": "Rua das Camélias",
            "numero": "42",
            "bairro": "Jardins",
            "cidade": "São Paulo",
            "estado": "SP"
        },
        "responsaveis": [
            {
                "nome_completo": "Carlos Martins",
                "cpf": "52998224725",
                "contato": "(11) 91111-2222",
                "parentesco": "Pai"
            }
        ]
    }
    create_res = client.post(f"{settings.API_V1_STR}/pacientes", json=create_payload, headers=headers)
    assert create_res.status_code == 201
    pac_id = create_res.json()["id"]

    # Consulta detalhada
    get_res = client.get(f"{settings.API_V1_STR}/pacientes/{pac_id}", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["nome_completo"] == "Ana Clara Martins"

    # Atualização dos dados
    update_payload = {
        "nome_completo": "Ana Clara Martins Atualizada",
        "responsaveis": [
            {
                "nome_completo": "Carlos Martins Pai",
                "cpf": "52998224725",
                "contato": "(11) 93333-4444",
                "parentesco": "Pai"
            }
        ]
    }
    put_res = client.put(f"{settings.API_V1_STR}/pacientes/{pac_id}", json=update_payload, headers=headers)
    assert put_res.status_code == 200
    assert put_res.json()["nome_completo"] == "Ana Clara Martins Atualizada"
    assert put_res.json()["responsaveis"][0]["contato"] == "(11) 93333-4444"

    # Tentativa de remover todos os responsáveis (deve falhar)
    err_put = client.put(f"{settings.API_V1_STR}/pacientes/{pac_id}", json={"responsaveis": []}, headers=headers)
    assert err_put.status_code == 400


def test_soft_delete_and_reactivate_paciente(auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['sec_token']}"}

    create_payload = {
        "nome_completo": "Felipe Nogueira",
        "data_nascimento": "2016-11-10",
        "sexo": "Masculino",
        "endereco": {
            "cep": "01001-000",
            "logradouro": "Rua Central",
            "numero": "50",
            "bairro": "Centro",
            "cidade": "São Paulo",
            "estado": "SP"
        },
        "responsaveis": [
            {
                "nome_completo": "Fernanda Nogueira",
                "cpf": "52998224725",
                "contato": "(11) 95555-6666",
                "parentesco": "Mãe"
            }
        ]
    }
    create_res = client.post(f"{settings.API_V1_STR}/pacientes", json=create_payload, headers=headers)
    pac_id = create_res.json()["id"]

    # Inativação
    inativar_res = client.patch(f"{settings.API_V1_STR}/pacientes/{pac_id}/inativar", headers=headers)
    assert inativar_res.status_code == 200
    assert inativar_res.json()["status"] is False

    # Consulta listagem ativos (não deve estar)
    res_ativos = client.get(f"{settings.API_V1_STR}/pacientes?status_filter=ativos&busca=Felipe", headers=headers)
    assert not any(p["id"] == pac_id for p in res_ativos.json())

    # Consulta listagem inativos (deve estar)
    res_inativos = client.get(f"{settings.API_V1_STR}/pacientes?status_filter=inativos&busca=Felipe", headers=headers)
    assert any(p["id"] == pac_id for p in res_inativos.json())

    # Reativação
    reativar_res = client.patch(f"{settings.API_V1_STR}/pacientes/{pac_id}/reativar", headers=headers)
    assert reativar_res.status_code == 200
    assert reativar_res.json()["status"] is True

    # Consulta listagem ativos (deve reaparecer)
    res_ativos_apos = client.get(f"{settings.API_V1_STR}/pacientes?status_filter=ativos&busca=Felipe", headers=headers)
    assert any(p["id"] == pac_id for p in res_ativos_apos.json())


def test_rbac_security_and_clinical_access_protection(auth_tokens):
    sec_headers = {"Authorization": f"Bearer {auth_tokens['sec_token']}"}
    doc_headers = {"Authorization": f"Bearer {auth_tokens['doc_token']}"}
    admin_headers = {"Authorization": f"Bearer {auth_tokens['admin_token']}"}

    dummy_paciente_id = uuid.uuid4()

    # Cria um paciente real via secretária para teste de prontuário pela Doutora
    res_pac = client.post(
        f"{settings.API_V1_STR}/pacientes",
        json={
            "nome_completo": "Paciente RBAC Teste",
            "data_nascimento": "2018-05-10",
            "sexo": "Masculino",
            "endereco": {
                "cep": "01310-100",
                "logradouro": "Avenida Paulista",
                "numero": "1000",
                "bairro": "Bela Vista",
                "cidade": "São Paulo",
                "estado": "SP"
            },
            "responsaveis": [
                {
                    "nome_completo": "Mãe RBAC Teste",
                    "cpf": "123.456.789-09",
                    "contato": "11999990000",
                    "parentesco": "Mãe"
                }
            ]
        },
        headers=sec_headers
    )
    real_paciente_id = res_pac.json()["id"] if res_pac.status_code == 201 else dummy_paciente_id

    # Secretária acessa dados clínicos -> 403 Forbidden (RF08, RNF02)
    sec_prontuario = client.get(f"{settings.API_V1_STR}/clinico/prontuario/{dummy_paciente_id}", headers=sec_headers)
    assert sec_prontuario.status_code == 403

    sec_anamnese = client.get(f"{settings.API_V1_STR}/clinico/anamnese/{dummy_paciente_id}", headers=sec_headers)
    assert sec_anamnese.status_code == 403

    # Doutora acessa prontuário -> 200 OK
    doc_prontuario = client.get(f"{settings.API_V1_STR}/clinico/prontuario/{real_paciente_id}", headers=doc_headers)
    assert doc_prontuario.status_code == 200

    # Administração tenta acessar pacientes -> 403 Forbidden (Admin só acessa Usuários)
    admin_pacientes = client.get(f"{settings.API_V1_STR}/pacientes", headers=admin_headers)
    assert admin_pacientes.status_code == 403

    # Administração tenta acessar dados clínicos -> 403 Forbidden
    admin_clinico = client.get(f"{settings.API_V1_STR}/clinico/prontuario/{dummy_paciente_id}", headers=admin_headers)
    assert admin_clinico.status_code == 403
