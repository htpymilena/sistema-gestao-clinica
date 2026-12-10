# Requisitos do Sistema - Sistema de Apoio à Clínica

## Requisitos Funcionais

### Gestão de Acesso

- **RF01:** O sistema deve permitir o gerenciamento de contas de acesso (criar, inativar, editar, resetar senha) para os funcionários, sendo obrigatória a definição do perfil do usuário (Secretária, Doutora, Administração) no momento exato do cadastro. (Administração)

### Gestão de Pacientes

- **RF02:** O sistema deve permitir o cadastro, edição, listagem e inativação de pacientes, contendo os dados essenciais (Nome completo, Data de nascimento, Sexo e Endereço com título de identificação do local). É obrigatório o preenchimento dos dados básicos do responsável legal (Nome, Parentesco, CPF e Contato), mantendo uma interface simples e ágil para a recepção. (Secretária)

### Agenda e Sessões

- **RF03:** O sistema deve permitir o agendamento e a organização das sessões, exibindo a agenda com visões por dia e por semana. (Secretária)

- **RF04:** O sistema deve permitir marcar novas sessões diretamente na agenda caso haja necessidade de continuidade identificada durante o atendimento clínico. (Doutora)

- **RF05:** O sistema deve permitir a definição de dias e horários de disponibilidade na agenda e o cancelamento de sessões, gerando um aviso/notificação visual no próprio sistema para informar sobre as alterações. (Doutora, Secretária)

- **RF06:** O sistema deve permitir visualizar a lista de pacientes agendados e alterar o status da sessão (ex: agendada, cancelada, falta, realizada), possibilitando a conclusão do atendimento do dia. (Secretária, Doutora)

### Prontuário e Anamnese

- **RF07:** O sistema deve possuir uma área específica no prontuário para o registro da anamnese inicial, exibindo a data de nascimento do paciente no cabeçalho. A interface deve permitir o registro em formato de texto livre para os critérios de avaliação específicos (escolaridade, tipo de parto - normal ou cesariana, intercorrências, seletividade alimentar, dificuldade com rotina, sensibilidade a roupas com etiquetas, histórico familiar de autismo/transtornos e adesão a regras), permitindo sua edição a qualquer momento. (Doutora)

- **RF08:** O sistema deve bloquear inteiramente o acesso a anamneses, anotações de sessões, relatórios e resumos gerados, restringindo a visualização apenas a dados básicos de orientação, cadastro e horários. (Secretária)

- **RF09:** O sistema deve permitir o registro das sessões de acompanhamento em formato de texto livre simples ("Sessão Avaliativa/Interventiva"), armazenando cronologicamente os históricos de evolução. (Doutora)

### Parecer Conclusivo (Laudos)

- **RF10:** O sistema deve possuir uma funcionalidade dedicada para a elaboração do "Parecer Conclusivo" ao final de um ciclo de acompanhamentos, permitindo a redação do documento estruturado em formato de texto livre, isolado das anotações de rotina. (Doutora)

- **RF11:** O sistema deve permitir a exportação do Parecer Conclusivo (ex: geração de arquivo PDF) com formatação adequada, facilitando a impressão física ou o envio do documento por e-mail aos responsáveis. (Doutora)

## Requisitos Não Funcionais

### Segurança e Privacidade (LGPD)

- **RNF01:** As senhas de acesso dos usuários devem ser armazenadas no banco de dados utilizando um algoritmo de hash seguro e atualizado.

- **RNF02:** A validação do controle de acesso por papéis (RBAC) deve ocorrer obrigatoriamente no back-end (API). Rotas de dados clínicos devem retornar erro de autorização (403 Forbidden) caso a requisição parta do perfil "Secretária", independentemente de ocultações no front-end.

- **RNF03:** O sistema deve utilizar identificadores universais únicos (UUID) no banco de dados para os registros, em vez de IDs sequenciais numéricos, evitando a exposição e adivinhação de rotas nas requisições da API.

### Usabilidade e Acessibilidade

- **RNF04:** O sistema deve ser uma aplicação web acessível pelos principais navegadores modernos (Chrome, Firefox, Edge, Safari), sem qualquer necessidade de instalação local além do ambiente Docker.

- **RNF05:** A interface de usuário deve ser projetada e otimizada com foco no uso em telas de computadores (desktop e notebooks), respeitando a restrição do escopo de não desenvolver versão mobile.

- **RNF06:** O sistema deve exibir feedbacks visuais de carregamento (loading states) de forma clara durante operações assíncronas demoradas.

### Arquitetura e Desempenho

- **RNF07:** A arquitetura do sistema deve separar claramente as responsabilidades de front-end (React) e back-end (API REST em FastAPI), centralizando todas as regras de negócio e validações na camada do servidor.

- **RNF08:** O tempo de resposta do servidor para operações de rotina (CRUD de pacientes, atualização de agenda) deve ser inferior a 2 segundos, garantindo agilidade no fluxo da recepção.

- **RNF09:** A aplicação web (React), a API (FastAPI) e a base de dados (PostgreSQL) devem ser executadas em contêineres Docker independentes, orquestrados via Docker Compose, garantindo a fácil execução e o isolamento total dos processos no ambiente local.

- **RNF10:** O armazenamento dos dados clínicos e configurações na base de dados relacional deve ser obrigatoriamente gerido através de Volumes Docker persistentes associados ao disco físico da máquina local, evitando perda de dados ao reiniciar os contêineres.
