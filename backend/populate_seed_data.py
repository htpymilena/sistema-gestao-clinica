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


def seed_database():
    db = SessionLocal()
    try:
        print("[1/5] Garantindo usuários padrão...")
        # 1. Usuários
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
            db.commit()
            db.refresh(doutora)
        else:
            doutora.senha = get_password_hash("Doutora@123")
            doutora.status = True
            db.commit()

        # Doutora genérica de fallback
        doutora_alt = db.query(Usuario).filter(Usuario.email == "doutora@clinica.com.br").first()
        if not doutora_alt:
            doutora_alt = Usuario(
                nome="Dra. Beatriz Santos",
                email="doutora@clinica.com.br",
                senha=get_password_hash("Doutora@123"),
                role="Doutora",
                status=True
            )
            db.add(doutora_alt)
            db.commit()

        # Secretária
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
            db.commit()
            db.refresh(secretaria)
        else:
            secretaria.senha = get_password_hash("Secretaria@123")
            secretaria.status = True
            db.commit()

        secretaria_alt = db.query(Usuario).filter(Usuario.email == "secretaria@clinica.com.br").first()
        if not secretaria_alt:
            secretaria_alt = Usuario(
                nome="Secretária Mariana Silva",
                email="secretaria@clinica.com.br",
                senha=get_password_hash("Secretaria@123"),
                role="Secretária",
                status=True
            )
            db.add(secretaria_alt)
            db.commit()

        # Admin
        admin = db.query(Usuario).filter(Usuario.email == "admin@clinica.com.br").first()
        if admin:
            admin.senha = get_password_hash("Admin@123456")
            admin.status = True
            db.commit()

        print("[2/5] Cadastrando pacientes com endereço e responsáveis...")
        pacientes_dados = [
            {
                "nome_completo": "Lucas Henrique de Almeida",
                "data_nascimento": date(2017, 8, 15),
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
                "responsavel": {
                    "nome_completo": "Camila de Almeida",
                    "cpf": "52998224725",
                    "contato": "(11) 98888-7777",
                    "parentesco": "Mãe"
                },
                "anamnese": {
                    "escolaridade": "2º ano do Ensino Fundamental - Colégio São Bento",
                    "tipo_parto": "Cesariana a termo",
                    "intercorrencias": "Icterícia neonatal leve tratada com fototerapia por 2 dias",
                    "seletividade_alimentar": "Resistência a texturas pastosas; boa aceitação de crocantes",
                    "dificuldade_rotina": "Apresenta irritabilidade com mudanças bruscas de rotina",
                    "sensibilidade_etiquetas": "Incomodo com etiquetas e roupas muito apertadas",
                    "historico_familiar": "Tio paterno com diagnóstico de TDAH na infância",
                    "adesao_regras": "Boa adesão com apoio de pistas visuais e combinados prévios",
                    "observacao": "Criança muito colaborativa, demonstra interesse por jogos lúdicos e blocos de montar."
                }
            },
            {
                "nome_completo": "Ana Clara Martins",
                "data_nascimento": date(2019, 2, 20),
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
            {
                "nome_completo": "Felipe Nogueira Silva",
                "data_nascimento": date(2016, 11, 10),
                "sexo": "Masculino",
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
                    "seletividade_alimentar": "Alimentação balanceada",
                    "dificuldade_rotina": "Necessita de rotina previsível para melhor concentração",
                    "sensibilidade_etiquetas": "Leve intolerância a ruídos altos e ambientes com eco",
                    "historico_familiar": "Primo materno com transtorno do desenvolvimento da linguagem",
                    "adesao_regras": "Excelente cumprimento de regras e combinados",
                    "observacao": "Apresenta ótima evolução na consciência fonológica e interação social."
                }
            },
            {
                "nome_completo": "Sofia Carvalho de Souza",
                "data_nascimento": date(2018, 4, 12),
                "sexo": "Feminino",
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
                    "intercorrencias": "Nenhuma",
                    "seletividade_alimentar": "Boa aceitação de legumes e frutas",
                    "dificuldade_rotina": "Adaptação rápida a novos ambientes",
                    "sensibilidade_etiquetas": "Sem queixas",
                    "historico_familiar": "Sem histórico familiar relevante",
                    "adesao_regras": "Muito participativa e atenta às instruções",
                    "observacao": "Estimulação preventiva de leitura e escrita."
                }
            },
            {
                "nome_completo": "Gabriel Mendes Lima",
                "data_nascimento": date(2020, 9, 5),
                "sexo": "Masculino",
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
                    "historico_familiar": "Sem alterações",
                    "adesao_regras": "Responde prontamente ao chamado e comandos simples",
                    "observacao": "Intervenção precoce para expansão do vocabulário expressivo."
                }
            }
        ]

        pacientes_criados = []
        for pdados in pacientes_dados:
            pac = db.query(Paciente).filter(Paciente.nome_completo == pdados["nome_completo"]).first()
            if not pac:
                pac = Paciente(
                    nome_completo=pdados["nome_completo"],
                    data_nascimento=pdados["data_nascimento"],
                    sexo=pdados["sexo"],
                    status=True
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
                db.commit()
            
            # Anamnese
            anam = db.query(Anamnese).filter(Anamnese.paciente_id == pac.id).first()
            if not anam:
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

            pacientes_criados.append(pac)

        lucas = pacientes_criados[0]
        ana = pacientes_criados[1]
        felipe = pacientes_criados[2]
        sofia = pacientes_criados[3]
        gabriel = pacientes_criados[4]

        print("[3/5] Cadastrando sessões e anotações clínicas...")
        # Data de referência de Hoje: 30 de novembro de 2026
        hoje = datetime(2026, 11, 30)

        # Remove sessões antigas dessa semana para criar grade limpa e consistente
        inicio_semana = datetime(2026, 11, 30, 0, 0)
        fim_semana = datetime(2026, 12, 6, 23, 59)
        db.query(Sessao).filter(
            Sessao.usuario_id == doutora.id,
            Sessao.data_hora_inicio >= inicio_semana,
            Sessao.data_hora_inicio <= fim_semana
        ).delete()
        db.commit()

        sessoes_semana = [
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

        for pac_id, ini, fim, st, tipo in sessoes_semana:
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
                    texto_livre="Sessão conduzida com sucesso. Paciente trabalhou estratégias de discriminação fonêmica e estruturação frasal com alto engajamento. Progresso satisfatório nos objetivos traçados.",
                    data_registro=ini
                )
                db.add(anot)
                db.commit()

        # Sessões passadas com evolução clínica
        semana_passada = hoje - timedelta(days=7)
        s_passada_1 = Sessao(
            paciente_id=lucas.id,
            usuario_id=doutora.id,
            data_hora_inicio=semana_passada.replace(hour=9, minute=0),
            data_hora_fim=semana_passada.replace(hour=10, minute=0),
            status="Realizada",
            tipo_sessao="Interventiva"
        )
        db.add(s_passada_1)
        db.commit()
        db.refresh(s_passada_1)
        db.add(AnotacaoSessao(
            sessao_id=s_passada_1.id,
            tipo="Interventiva",
            texto_livre="Trabalhado processamento auditivo temporal e memória operacional fonológica. Utilizados jogos interativos de rima e aliteração. Demonstrou ótima retenção dos estímulos.",
            data_registro=semana_passada.replace(hour=9, minute=0)
        ))

        s_passada_2 = Sessao(
            paciente_id=ana.id,
            usuario_id=doutora.id,
            data_hora_inicio=semana_passada.replace(hour=14, minute=0),
            data_hora_fim=semana_passada.replace(hour=15, minute=0),
            status="Realizada",
            tipo_sessao="Avaliativa"
        )
        db.add(s_passada_2)
        db.commit()
        db.refresh(s_passada_2)
        db.add(AnotacaoSessao(
            sessao_id=s_passada_2.id,
            tipo="Avaliativa",
            texto_livre="Aplicação do teste de linguagem infantil (vocabulário e fonologia). Apresentou adequada compreensão verbal e pequenas omissões em encontros consonantais com /l/ e /r/.",
            data_registro=semana_passada.replace(hour=14, minute=0)
        ))
        db.commit()

        print("[4/5] Cadastrando bloqueios de agenda...")
        # Limpa bloqueios dessa semana para criar grade consistente
        db.query(BloqueioAgenda).filter(
            BloqueioAgenda.usuario_id == doutora.id,
            BloqueioAgenda.data_hora_inicio >= inicio_semana,
            BloqueioAgenda.data_hora_inicio <= fim_semana
        ).delete()
        db.commit()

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

        print("[5/5] Cadastrando pareceres conclusivos (emitidos e rascunhos)...")
        # Remove pareceres existentes para recriar com fotografias completas
        db.query(ParecerConclusivo).delete()
        db.commit()

        # Parecer 1: Emitido para Lucas Henrique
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
        print("Sucesso! Banco de dados populado com exemplos realistas de pacientes, anamneses, sessões, bloqueios e pareceres.")
    except Exception as e:
        db.rollback()
        print(f"Erro ao popular banco de dados: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
