import uuid
from datetime import datetime, date, timedelta
from app.core.database import SessionLocal
from app.core.security import get_password_hash
from app.models.usuario import Usuario
from app.models.paciente import Paciente
from app.models.endereco import Endereco
from app.models.responsavel import Responsavel
from app.models.anamnese import Anamnese
from app.models.sessao import Sessao
from app.models.anotacao_sessao import AnotacaoSessao
from app.models.bloqueio_agenda import BloqueioAgenda
from app.models.parecer_conclusivo import ParecerConclusivo


def populate_clean_seed():
    db = SessionLocal()
    try:
        print("=== Limpando registros de testes duplicados ===")
        # Deleta pareceres, anotações, sessões, bloqueios e anamneses para recriação limpa
        db.query(ParecerConclusivo).delete()
        db.query(AnotacaoSessao).delete()
        db.query(Sessao).delete()
        db.query(BloqueioAgenda).delete()
        db.query(Anamnese).delete()
        db.query(Responsavel).delete()
        db.query(Endereco).delete()
        db.query(Paciente).delete()

        # Remove usuários de teste com sufixos hexadecimais aleatórios
        test_pattern = "%@clinica.com.br"
        all_users = db.query(Usuario).all()
        allowed_emails = {
            "admin@clinica.com.br",
            "beatriz.doutora@clinica.com.br",
            "doutora@clinica.com.br",
            "mariana.secretaria@clinica.com.br",
            "secretaria@clinica.com.br",
            "doutora_teste@clinica.com.br",
            "doutora_test@clinica.com.br",
            "secretaria_test@clinica.com.br",
            "secretaria_agenda@clinica.com.br",
            "admin_test@clinica.com.br",
        }
        for u in all_users:
            if u.email not in allowed_emails and ("." in u.email.split("@")[0] or "_" in u.email):
                db.delete(u)
        db.commit()

        print("=== [1] Garantindo Usuários Oficiais ===")
        # Doutora Beatriz
        doutora = db.query(Usuario).filter(Usuario.email == "beatriz.doutora@clinica.com.br").first()
        if not doutora:
            doutora = Usuario(
                nome="Dra. Beatriz Santos",
                email="beatriz.doutora@clinica.com.br",
                senha=get_password_hash("Doutora@123"),
                role="Doutora",
                status=True
            )
            db.add(doutora)
        else:
            doutora.nome = "Dra. Beatriz Santos"
            doutora.senha = get_password_hash("Doutora@123")
            doutora.role = "Doutora"
            doutora.status = True

        # Doutora alias (doutora@clinica.com.br)
        doutora_alias = db.query(Usuario).filter(Usuario.email == "doutora@clinica.com.br").first()
        if not doutora_alias:
            doutora_alias = Usuario(
                nome="Dra. Beatriz Santos",
                email="doutora@clinica.com.br",
                senha=get_password_hash("Doutora@123"),
                role="Doutora",
                status=True
            )
            db.add(doutora_alias)
        else:
            doutora_alias.senha = get_password_hash("Doutora@123")
            doutora_alias.status = True

        # Secretária Mariana
        secretaria = db.query(Usuario).filter(Usuario.email == "mariana.secretaria@clinica.com.br").first()
        if not secretaria:
            secretaria = Usuario(
                nome="Secretária Mariana Silva",
                email="mariana.secretaria@clinica.com.br",
                senha=get_password_hash("Secretaria@123"),
                role="Secretária",
                status=True
            )
            db.add(secretaria)
        else:
            secretaria.nome = "Secretária Mariana Silva"
            secretaria.senha = get_password_hash("Secretaria@123")
            secretaria.role = "Secretária"
            secretaria.status = True

        # Secretária alias (secretaria@clinica.com.br)
        sec_alias = db.query(Usuario).filter(Usuario.email == "secretaria@clinica.com.br").first()
        if not sec_alias:
            sec_alias = Usuario(
                nome="Secretária Mariana Silva",
                email="secretaria@clinica.com.br",
                senha=get_password_hash("Secretaria@123"),
                role="Secretária",
                status=True
            )
            db.add(sec_alias)
        else:
            sec_alias.senha = get_password_hash("Secretaria@123")
            sec_alias.status = True

        # Administrador
        admin = db.query(Usuario).filter(Usuario.email == "admin@clinica.com.br").first()
        if not admin:
            admin = Usuario(
                nome="Administrador do Sistema",
                email="admin@clinica.com.br",
                senha=get_password_hash("Admin@123456"),
                role="Administração",
                status=True
            )
            db.add(admin)
        else:
            admin.senha = get_password_hash("Admin@123456")
            admin.status = True

        db.commit()
        db.refresh(doutora)
        db.refresh(secretaria)

        print("=== [2] Cadastrando Pacientes (Ativos e Inativos) ===")
        pacientes_dados = [
            # 1. Lucas (Ativo, Anamnese, Consulta Agendada Hoje, Sessões Anteriores, Parecer Emitido)
            {
                "nome_completo": "Lucas Henrique de Almeida",
                "data_nascimento": date(2017, 8, 15),
                "sexo": "Masculino",
                "status": True,
                "endereco": {
                    "titulo_local": "Residência Principal",
                    "cep": "01310-100",
                    "logradouro": "Avenida Paulista",
                    "numero": "1000",
                    "bairro": "Bela Vista",
                    "cidade": "São Paulo",
                    "estado": "SP"
                },
                "responsavel": {
                    "nome_completo": "Camila de Almeida",
                    "cpf": "52998224725",
                    "contato": "(11) 98888-7777",
                    "parentesco": "Mãe"
                },
                "anamnese": {
                    "escolaridade": "2º ano do Ensino Fundamental - Colégio São Bento",
                    "tipo_parto": "Cesariana a termo sem intercorrências",
                    "intercorrencias": "Icterícia neonatal leve tratada com fototerapia por 2 dias",
                    "seletividade_alimentar": "Resistência a texturas pastosas; boa aceitação de alimentos crocantes",
                    "dificuldade_rotina": "Apresenta irritabilidade com mudanças bruscas de rotina escolar",
                    "sensibilidade_etiquetas": "Incomodo moderado com etiquetas e tecidos sintéticos",
                    "historico_familiar": "Tio paterno com diagnóstico de TDAH na infância",
                    "adesao_regras": "Boa adesão com apoio de pistas visuais e combinados prévios",
                    "observacao": "Criança colaborativa, demonstra interesse por jogos lúdicos e blocos de montar."
                }
            },
            # 2. Ana Clara (Ativa, Anamnese, Consulta Agendada Hoje, Sessões Anteriores, Parecer Emitido)
            {
                "nome_completo": "Ana Clara Martins",
                "data_nascimento": date(2019, 2, 20),
                "sexo": "Feminino",
                "status": True,
                "endereco": {
                    "titulo_local": "Casa",
                    "cep": "04567-000",
                    "logradouro": "Rua das Camélias",
                    "numero": "42",
                    "bairro": "Jardins",
                    "cidade": "São Paulo",
                    "estado": "SP"
                },
                "responsavel": {
                    "nome_completo": "Roberto Martins",
                    "cpf": "12345678909",
                    "contato": "(11) 97777-6666",
                    "parentesco": "Pai"
                },
                "anamnese": {
                    "escolaridade": "Jardim II - Escola Infantil Pequenos Passos",
                    "tipo_parto": "Parto normal humanizado a termo",
                    "intercorrencias": "Nenhuma",
                    "seletividade_alimentar": "Sem queixas alimentares",
                    "dificuldade_rotina": "Transição tranquila entre atividades",
                    "sensibilidade_etiquetas": "Não apresenta sensibilidades táteis relevantes",
                    "historico_familiar": "Sem histórico relevante na família",
                    "adesao_regras": "Segue instruções verbais com facilidade",
                    "observacao": "Em acompanhamento para aprimoramento da articulação dos fonemas /r/ e /s/."
                }
            },
            # 3. Felipe Nogueira (Ativo, Anamnese, Consulta Agendada Hoje, Sessão Realizada, Parecer em Rascunho)
            {
                "nome_completo": "Felipe Nogueira Silva",
                "data_nascimento": date(2016, 11, 10),
                "sexo": "Masculino",
                "status": True,
                "endereco": {
                    "titulo_local": "Apartamento",
                    "cep": "01305-000",
                    "logradouro": "Rua Augusta",
                    "numero": "500",
                    "bairro": "Consolação",
                    "cidade": "São Paulo",
                    "estado": "SP"
                },
                "responsavel": {
                    "nome_completo": "Patrícia Nogueira",
                    "cpf": "98765432100",
                    "contato": "(11) 96666-5555",
                    "parentesco": "Mãe"
                },
                "anamnese": {
                    "escolaridade": "3º ano do Ensino Fundamental - Escola Horizonte",
                    "tipo_parto": "Cesariana a termo",
                    "intercorrencias": "Episódios recorrentes de otite média na primeira infância",
                    "seletividade_alimentar": "Alimentação balanceada e variada",
                    "dificuldade_rotina": "Necessita de rotina previsível para melhor concentração",
                    "sensibilidade_etiquetas": "Leve intolerância a ruídos altos e ambientes com eco",
                    "historico_familiar": "Primo materno com transtorno do desenvolvimento da linguagem",
                    "adesao_regras": "Excelente cumprimento de regras e combinados",
                    "observacao": "Apresenta excelente evolução na consciência fonológica e interação social."
                }
            },
            # 4. Sofia Carvalho (Ativa, Anamnese, Consulta com Falta Hoje, Parecer em Rascunho)
            {
                "nome_completo": "Sofia Carvalho de Souza",
                "data_nascimento": date(2018, 4, 12),
                "sexo": "Feminino",
                "status": True,
                "endereco": {
                    "titulo_local": "Casa Familiar",
                    "cep": "01426-000",
                    "logradouro": "Rua Oscar Freire",
                    "numero": "220",
                    "bairro": "Cerqueira César",
                    "cidade": "São Paulo",
                    "estado": "SP"
                },
                "responsavel": {
                    "nome_completo": "Marcos de Souza",
                    "cpf": "32165498700",
                    "contato": "(11) 95555-4444",
                    "parentesco": "Pai"
                },
                "anamnese": {
                    "escolaridade": "1º ano do Ensino Fundamental - Colégio Integrado",
                    "tipo_parto": "Cesárea a termo",
                    "intercorrencias": "Nenhuma intercorrência no parto ou pós-parto",
                    "seletividade_alimentar": "Boa aceitação de legumes, frutas e carnes",
                    "dificuldade_rotina": "Adaptação rápida a novos ambientes e cuidadores",
                    "sensibilidade_etiquetas": "Sem queixas sensoriais",
                    "historico_familiar": "Sem histórico familiar relevante",
                    "adesao_regras": "Muito participativa e atenta às instruções verbais",
                    "observacao": "Estimulação preventiva de leitura e escrita."
                }
            },
            # 5. Gabriel Mendes (Ativo, Anamnese, Consulta Cancelada Hoje)
            {
                "nome_completo": "Gabriel Mendes Lima",
                "data_nascimento": date(2020, 9, 5),
                "sexo": "Masculino",
                "status": True,
                "endereco": {
                    "titulo_local": "Residência",
                    "cep": "05422-000",
                    "logradouro": "Rua dos Pinheiros",
                    "numero": "340",
                    "bairro": "Pinheiros",
                    "cidade": "São Paulo",
                    "estado": "SP"
                },
                "responsavel": {
                    "nome_completo": "Juliana Mendes",
                    "cpf": "45678912300",
                    "contato": "(11) 94444-3333",
                    "parentesco": "Mãe"
                },
                "anamnese": {
                    "escolaridade": "Maternal II - Centro de Educação Infantil Girassol",
                    "tipo_parto": "Normal humanizado",
                    "intercorrencias": "Nenhuma",
                    "seletividade_alimentar": "Preferência por alimentos sólidos",
                    "dificuldade_rotina": "Tranquilo em trocas de sala e cuidadores",
                    "sensibilidade_etiquetas": "Sem alterações",
                    "historico_familiar": "Sem alterações na família",
                    "adesao_regras": "Responde prontamente ao chamado e comandos simples",
                    "observacao": "Intervenção precoce para expansão do vocabulário expressivo."
                }
            },
            # 6. Enzo Gabriel (INATIVO — status = False)
            {
                "nome_completo": "Enzo Gabriel Ribeiro",
                "data_nascimento": date(2017, 3, 14),
                "sexo": "Masculino",
                "status": False,
                "endereco": {
                    "titulo_local": "Antiga Residência",
                    "cep": "01415-000",
                    "logradouro": "Rua Bela Cintra",
                    "numero": "800",
                    "bairro": "Consolação",
                    "cidade": "São Paulo",
                    "estado": "SP"
                },
                "responsavel": {
                    "nome_completo": "Renata Ribeiro",
                    "cpf": "11122233344",
                    "contato": "(11) 91111-2222",
                    "parentesco": "Mãe"
                },
                "anamnese": {
                    "escolaridade": "2º ano - Escola São Judas",
                    "tipo_parto": "Cesariana",
                    "intercorrencias": "Nenhuma",
                    "seletividade_alimentar": "Sem queixas",
                    "dificuldade_rotina": "Adaptação regular",
                    "sensibilidade_etiquetas": "Nenhuma",
                    "historico_familiar": "Nenhum",
                    "adesao_regras": "Boa",
                    "observacao": "Paciente inativado a pedido dos pais devido a mudança de município."
                }
            },
            # 7. Manuela Costa (INATIVA — status = False)
            {
                "nome_completo": "Manuela Costa Ferreira",
                "data_nascimento": date(2019, 7, 28),
                "sexo": "Feminino",
                "status": False,
                "endereco": {
                    "titulo_local": "Apartamento",
                    "cep": "04001-000",
                    "logradouro": "Alameda Santos",
                    "numero": "400",
                    "bairro": "Paraíso",
                    "cidade": "São Paulo",
                    "estado": "SP"
                },
                "responsavel": {
                    "nome_completo": "Carlos Ferreira",
                    "cpf": "55566677788",
                    "contato": "(11) 92222-3333",
                    "parentesco": "Pai"
                },
                "anamnese": {
                    "escolaridade": "Jardim I - Escola Carrossel",
                    "tipo_parto": "Normal",
                    "intercorrencias": "Nenhuma",
                    "seletividade_alimentar": "Sem restrições",
                    "dificuldade_rotina": "Tranquila",
                    "sensibilidade_etiquetas": "Nenhuma",
                    "historico_familiar": "Sem registros",
                    "adesao_regras": "Excelente",
                    "observacao": "Paciente inativada após conclusão do protocolo fonoaudiológico pré-escolar."
                }
            }
        ]

        pacientes_map = {}
        for pdados in pacientes_dados:
            pac = Paciente(
                nome_completo=pdados["nome_completo"],
                data_nascimento=pdados["data_nascimento"],
                sexo=pdados["sexo"],
                status=pdados["status"]
            )
            db.add(pac)
            db.commit()
            db.refresh(pac)

            # Endereço
            end_data = pdados["endereco"]
            end = Endereco(
                paciente_id=pac.id,
                titulo_local=end_data["titulo_local"],
                cep=end_data["cep"],
                logradouro=end_data["logradouro"],
                numero=end_data["numero"],
                bairro=end_data["bairro"],
                cidade=end_data["cidade"],
                estado=end_data["estado"]
            )
            db.add(end)

            # Responsável
            resp_data = pdados["responsavel"]
            resp = Responsavel(
                paciente_id=pac.id,
                nome_completo=resp_data["nome_completo"],
                cpf=resp_data["cpf"],
                contato=resp_data["contato"],
                parentesco=resp_data["parentesco"]
            )
            db.add(resp)

            # Anamnese
            a_data = pdados["anamnese"]
            anam = Anamnese(
                paciente_id=pac.id,
                escolaridade=a_data["escolaridade"],
                tipo_parto=a_data["tipo_parto"],
                intercorrencias=a_data["intercorrencias"],
                seletividade_alimentar=a_data["seletividade_alimentar"],
                dificuldade_rotina=a_data["dificuldade_rotina"],
                sensibilidade_etiquetas=a_data["sensibilidade_etiquetas"],
                historico_familiar=a_data["historico_familiar"],
                adesao_regras=a_data["adesao_regras"],
                observacao=a_data["observacao"]
            )
            db.add(anam)
            db.commit()

            pacientes_map[pac.nome_completo] = pac

        lucas = pacientes_map["Lucas Henrique de Almeida"]
        ana = pacientes_map["Ana Clara Martins"]
        felipe = pacientes_map["Felipe Nogueira Silva"]
        sofia = pacientes_map["Sofia Carvalho de Souza"]
        gabriel = pacientes_map["Gabriel Mendes Lima"]

        print("=== [3] Cadastrando Sessões na Agenda (Hoje e Semana) ===")
        hoje = datetime(2026, 11, 30)

        sessoes_lista = [
            # Segunda (Hoje - 30/11)
            (lucas.id, hoje.replace(hour=8, minute=0), hoje.replace(hour=9, minute=0), "Agendada", "Interventiva"),
            (ana.id, hoje.replace(hour=9, minute=30), hoje.replace(hour=10, minute=30), "Agendada", "Avaliativa"),
            (felipe.id, hoje.replace(hour=11, minute=0), hoje.replace(hour=12, minute=0), "Realizada", "Interventiva"),
            (sofia.id, hoje.replace(hour=14, minute=0), hoje.replace(hour=15, minute=0), "Falta", "Interventiva"),
            (gabriel.id, hoje.replace(hour=16, minute=0), hoje.replace(hour=17, minute=0), "Cancelada", "Avaliativa"),

            # Terça (01/12)
            (lucas.id, (hoje + timedelta(days=1)).replace(hour=9, minute=0), (hoje + timedelta(days=1)).replace(hour=10, minute=0), "Agendada", "Interventiva"),
            (sofia.id, (hoje + timedelta(days=1)).replace(hour=10, minute=30), (hoje + timedelta(days=1)).replace(hour=11, minute=30), "Agendada", "Avaliativa"),

            # Quarta (02/12)
            (ana.id, (hoje + timedelta(days=2)).replace(hour=14, minute=0), (hoje + timedelta(days=2)).replace(hour=15, minute=0), "Agendada", "Interventiva"),
            (gabriel.id, (hoje + timedelta(days=2)).replace(hour=15, minute=30), (hoje + timedelta(days=2)).replace(hour=16, minute=30), "Agendada", "Avaliativa"),

            # Quinta (03/12)
            (felipe.id, (hoje + timedelta(days=3)).replace(hour=8, minute=30), (hoje + timedelta(days=3)).replace(hour=9, minute=30), "Agendada", "Interventiva"),
            (lucas.id, (hoje + timedelta(days=3)).replace(hour=16, minute=0), (hoje + timedelta(days=3)).replace(hour=17, minute=0), "Agendada", "Interventiva"),

            # Sexta (04/12)
            (lucas.id, (hoje + timedelta(days=4)).replace(hour=10, minute=0), (hoje + timedelta(days=4)).replace(hour=11, minute=0), "Agendada", "Interventiva"),
            (ana.id, (hoje + timedelta(days=4)).replace(hour=15, minute=0), (hoje + timedelta(days=4)).replace(hour=16, minute=0), "Agendada", "Interventiva"),
        ]

        for pac_id, ini, fim, st, tipo in sessoes_lista:
            s = Sessao(
                paciente_id=pac_id,
                usuario_id=doutora.id,
                data_hora_inicio=ini,
                data_hora_fim=fim,
                status=st,
                tipo_sessao=tipo
            )
            db.add(s)
            db.commit()
            db.refresh(s)

            if st == "Realizada":
                anot = AnotacaoSessao(
                    sessao_id=s.id,
                    tipo=tipo,
                    texto_livre="Sessão concluída com êxito. Paciente demonstrou excelente engajamento nas atividades de consciência fonológica e estruturação frasal.",
                    data_registro=ini
                )
                db.add(anot)
                db.commit()

        # Sessões passadas realizadas com evolução clínica registrada (Prontuário)
        semana_passada = hoje - timedelta(days=7)
        s_passada_lucas = Sessao(
            paciente_id=lucas.id,
            usuario_id=doutora.id,
            data_hora_inicio=semana_passada.replace(hour=9, minute=0),
            data_hora_fim=semana_passada.replace(hour=10, minute=0),
            status="Realizada",
            tipo_sessao="Interventiva"
        )
        db.add(s_passada_lucas)
        db.commit()
        db.refresh(s_passada_lucas)
        db.add(AnotacaoSessao(
            sessao_id=s_passada_lucas.id,
            tipo="Interventiva",
            texto_livre="Trabalhado processamento auditivo temporal e memória de trabalho fonológica. Utilizados jogos interativos de rimas e aliterações. Demonstrou ótima retenção dos estímulos verbais.",
            data_registro=semana_passada.replace(hour=9, minute=0)
        ))

        s_passada_ana = Sessao(
            paciente_id=ana.id,
            usuario_id=doutora.id,
            data_hora_inicio=semana_passada.replace(hour=14, minute=0),
            data_hora_fim=semana_passada.replace(hour=15, minute=0),
            status="Realizada",
            tipo_sessao="Avaliativa"
        )
        db.add(s_passada_ana)
        db.commit()
        db.refresh(s_passada_ana)
        db.add(AnotacaoSessao(
            sessao_id=s_passada_ana.id,
            tipo="Avaliativa",
            texto_livre="Aplicação do protocolo de avaliação fonológica infantil. Paciente apresentou fala inteligível com ligeira distorção nos encontros consonantais com /r/. Boa resposta à estimulação.",
            data_registro=semana_passada.replace(hour=14, minute=0)
        ))

        s_passada_felipe = Sessao(
            paciente_id=felipe.id,
            usuario_id=doutora.id,
            data_hora_inicio=(semana_passada + timedelta(days=2)).replace(hour=10, minute=0),
            data_hora_fim=(semana_passada + timedelta(days=2)).replace(hour=11, minute=0),
            status="Realizada",
            tipo_sessao="Interventiva"
        )
        db.add(s_passada_felipe)
        db.commit()
        db.refresh(s_passada_felipe)
        db.add(AnotacaoSessao(
            sessao_id=s_passada_felipe.id,
            tipo="Interventiva",
            texto_livre="Intervenção na velocidade de leitura e decodificação grafofonêmica. Ótima evolução nos testes de compreensão leitora.",
            data_registro=(semana_passada + timedelta(days=2)).replace(hour=10, minute=0)
        ))
        db.commit()

        print("=== [4] Cadastrando Bloqueios de Agenda ===")
        bloqueios = [
            (hoje.replace(hour=12, minute=0), hoje.replace(hour=13, minute=0), "Almoço / Intervalo"),
            ((hoje + timedelta(days=1)).replace(hour=12, minute=0), (hoje + timedelta(days=1)).replace(hour=13, minute=0), "Almoço / Intervalo"),
            ((hoje + timedelta(days=2)).replace(hour=12, minute=0), (hoje + timedelta(days=2)).replace(hour=13, minute=0), "Almoço / Intervalo"),
            ((hoje + timedelta(days=3)).replace(hour=12, minute=0), (hoje + timedelta(days=3)).replace(hour=13, minute=0), "Almoço / Intervalo"),
            ((hoje + timedelta(days=3)).replace(hour=14, minute=0), (hoje + timedelta(days=3)).replace(hour=15, minute=0), "Reunião de Equipe Multidisciplinar"),
            ((hoje + timedelta(days=4)).replace(hour=12, minute=0), (hoje + timedelta(days=4)).replace(hour=13, minute=0), "Almoço / Intervalo"),
        ]
        for ini, fim, mot in bloqueios:
            db.add(BloqueioAgenda(
                usuario_id=doutora.id,
                criado_por_id=doutora.id,
                data_hora_inicio=ini,
                data_hora_fim=fim,
                motivo=mot,
                status=True
            ))
        db.commit()

        print("=== [5] Cadastrando Pareceres Conclusivos (Emitidos e Rascunhos) ===")
        resp_lucas = db.query(Responsavel).filter(Responsavel.paciente_id == lucas.id).first()
        foto_lucas = {
            "clinica": {
                "razao_social": "Clínica Fonoaudiológica Integrada Especializada",
                "cnpj": "12.345.678/0001-90",
                "endereco": "Av. Brigadeiro Faria Lima, 1500, São Paulo - SP",
                "telefone": "(11) 3333-4444"
            },
            "paciente": {
                "nome_completo": lucas.nome_completo,
                "data_nascimento": lucas.data_nascimento.strftime("%d/%m/%Y"),
                "idade_na_emissao": "9 anos e 3 meses",
                "sexo": lucas.sexo
            },
            "responsavel": {
                "nome": resp_lucas.nome_completo if resp_lucas else "Camila de Almeida",
                "cpf": resp_lucas.cpf if resp_lucas else "52998224725",
                "parentesco": resp_lucas.parentesco if resp_lucas else "Mãe",
                "contato": resp_lucas.contato if resp_lucas else "(11) 98888-7777"
            },
            "profissional": {
                "nome": doutora.nome,
                "registro": "CRFa 2-19842"
            },
            "emissao": {
                "data_hora": datetime(2026, 11, 28, 14, 30).strftime("%d/%m/%Y às %H:%M (Horário de Brasília)"),
                "hash_autenticidade": str(uuid.uuid4())[:18].upper()
            }
        }

        parecer_1 = ParecerConclusivo(
            paciente_id=lucas.id,
            usuario_id=doutora.id,
            estado="Emitido",
            data_emissao=datetime(2026, 11, 28, 14, 30),
            escola="Colégio São Bento",
            serie="2º ano do Ensino Fundamental",
            finalidade="Avaliação fonoaudiológica conclusiva para planejamento terapêutico e adaptação curricular escolar",
            historico_desenvolvimento="Paciente encaminhado pela coordenação pedagógica por apresentar queixas de lentidão na aquisição do processo de alfabetização, dificuldades na discriminação auditiva de pares mínimos e dispersão atencional em sala de aula.",
            exame_estado_mental="Criança cooperativa, receptiva às atividades avaliativas e atenta às instruções. Linguagem compreensiva preservada. Apresenta hesitações na recuperação lexical e trocas fonológicas esporádicas no nível grafofonêmico.",
            hipotese_diagnostica="Quadro clínico compatível com Transtorno do Desenvolvimento da Linguagem (TDL), de intensidade leve a moderada, com reflexos no processamento fonológico.",
            conduta_recomendacoes="1. Manutenção do acompanhamento fonoaudiológico clínico individualizado semanal.\n2. Adaptação curricular: tempo adicional de 20% para a realização de avaliações escritas.\n3. Apoio pedagógico com pistas visuais para instruções complexas.\n4. Reavaliação clínica fonoaudiológica após 6 meses de intervenção contínua.",
            cid_classificacao="CID-10",
            cid_codigo="F80.2",
            autorizacao_responsavel_id=resp_lucas.id if resp_lucas else None,
            autorizacao_responsavel_nome=resp_lucas.nome_completo if resp_lucas else "Camila de Almeida",
            autorizacao_data=date(2026, 11, 28),
            autorizacao_forma="Presencial e assinada",
            fotografia_emissao=foto_lucas
        )
        db.add(parecer_1)

        # Parecer 2: Emitido para Ana Clara
        resp_ana = db.query(Responsavel).filter(Responsavel.paciente_id == ana.id).first()
        foto_ana = {
            "clinica": {
                "razao_social": "Clínica Fonoaudiológica Integrada Especializada",
                "cnpj": "12.345.678/0001-90",
                "endereco": "Av. Brigadeiro Faria Lima, 1500, São Paulo - SP",
                "telefone": "(11) 3333-4444"
            },
            "paciente": {
                "nome_completo": ana.nome_completo,
                "data_nascimento": ana.data_nascimento.strftime("%d/%m/%Y"),
                "idade_na_emissao": "7 anos e 9 meses",
                "sexo": ana.sexo
            },
            "responsavel": {
                "nome": resp_ana.nome_completo if resp_ana else "Roberto Martins",
                "cpf": resp_ana.cpf if resp_ana else "12345678909",
                "parentesco": resp_ana.parentesco if resp_ana else "Pai",
                "contato": resp_ana.contato if resp_ana else "(11) 97777-6666"
            },
            "profissional": {
                "nome": doutora.nome,
                "registro": "CRFa 2-19842"
            },
            "emissao": {
                "data_hora": datetime(2026, 11, 25, 16, 0).strftime("%d/%m/%Y às %H:%M (Horário de Brasília)"),
                "hash_autenticidade": str(uuid.uuid4())[:18].upper()
            }
        }

        parecer_2 = ParecerConclusivo(
            paciente_id=ana.id,
            usuario_id=doutora.id,
            estado="Emitido",
            data_emissao=datetime(2026, 11, 25, 16, 0),
            escola="Escola Infantil Pequenos Passos",
            serie="Jardim II",
            finalidade="Conclusão e encerramento de plano terapêutico fonoaudiológico com alta clínica",
            historico_desenvolvimento="Paciente iniciou tratamento aos 5 anos apresentando distorções na emissão de fonemas líquidos (/r/ e /l/). Ao longo de 24 sessões terapêuticas, evidenciou excelente resposta aos exercícios de motricidade orofacial e automatização fonética.",
            exame_estado_mental="Adequada postura corporal, tônus muscular orofacial normotenso, praxias linguais e labiais precisas. Fala espontânea inteligível e sem distorções articulatórias residuais.",
            hipotese_diagnostica="Adequação e superação completa do Transtorno Articulatório / Fonológico.",
            conduta_recomendacoes="1. Alta clínica fonoaudiológica concedida com êxito pleno.\n2. Continuidade das atividades pedagógicas regulares sem necessidade de intervenção especializada.\n3. Retorno apenas sob demanda caso os pais ou a escola identifiquem novas queixas.",
            cid_classificacao="CID-10",
            cid_codigo="F80.0",
            autorizacao_responsavel_id=resp_ana.id if resp_ana else None,
            autorizacao_responsavel_nome=resp_ana.nome_completo if resp_ana else "Roberto Martins",
            autorizacao_data=date(2026, 11, 25),
            autorizacao_forma="Presencial e assinada",
            fotografia_emissao=foto_ana
        )
        db.add(parecer_2)

        # Parecer 3: Rascunho para Felipe Nogueira
        parecer_3 = ParecerConclusivo(
            paciente_id=felipe.id,
            usuario_id=doutora.id,
            estado="Rascunho",
            data_emissao=None,
            escola="Escola Horizonte",
            serie="3º ano do Ensino Fundamental",
            finalidade="Parecer fonoaudiológico semestral para acompanhamento pedagógico escolar e orientação parental",
            historico_desenvolvimento="Em acompanhamento periódico fonoaudiológico desde agosto de 2026 para aprimoramento da consciência fonológica e fluência de leitura.",
            exame_estado_mental="Excelente engajamento nas sessões. Demonstrou avanço significativo no teste de velocidade leitora e compreensão de textos narrativos.",
            hipotese_diagnostica="Evolução favorável do quadro de atraso no desenvolvimento da leitura e escrita.",
            conduta_recomendacoes="Manutenção das sessões quinzenais de reforço fonoaudiológico.",
            cid_classificacao="CID-10",
            cid_codigo="F81.0"
        )
        db.add(parecer_3)

        # Parecer 4: Rascunho para Sofia Carvalho
        parecer_4 = ParecerConclusivo(
            paciente_id=sofia.id,
            usuario_id=doutora.id,
            estado="Rascunho",
            data_emissao=None,
            escola="Colégio Integrado",
            serie="1º ano do Ensino Fundamental",
            finalidade="Relatório de avaliação inicial das funções estomatognáticas e fala",
            historico_desenvolvimento="Criança trazida pelos pais para avaliação preventiva das funções de deglutição, mastigação e respiração.",
            exame_estado_mental="Criança ativa e atenta. Respiração predominantemente nasal, oclusão dental em conformidade.",
            hipotese_diagnostica="Funções orofaciais sem evidência de alterações anatomofisiológicas.",
            conduta_recomendacoes="Orientações aos pais quanto à mastigação bilateral e postura correta em repouso."
        )
        db.add(parecer_4)

        db.commit()
        print("=== Concluído com sucesso! Banco de dados 100% populado e limpo. ===")
    except Exception as e:
        db.rollback()
        print(f"Erro ao executar seed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    populate_clean_seed()
