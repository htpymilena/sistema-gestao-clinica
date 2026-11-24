# Sistema de Apoio à Gestão Clínica

Aplicação web desenvolvida exclusivamente para desktop/notebooks, focada na centralização do atendimento clínico fonoaudiológico infantil, gestão de acessos e prontuários com proteção rigorosa de dados de pacientes (LGPD).

Este repositório contempla as implementações das seguintes atividades:
- **ATV-004:** Configuração da base do projeto com API REST (FastAPI) e aplicação web (React + Vite + TypeScript), orquestrados via Docker Compose.
- **ATV-005:** Modelagem relacional no PostgreSQL com UUIDs, criptografia de senhas com bcrypt, autenticação segura via JWT, controle de acesso baseado em papéis (RBAC - Administração, Secretária e Doutora), pré-cadastro (seed) do usuário administrador e telas de Login e CRUD de Usuários.
- **ATV-006:** Gestão completa de Pacientes, Endereços e Responsáveis Legais com validação estrita de CPF, proteção a duplicidades, exclusão lógica (*soft-delete*) e auditoria.
- **ATV-007:** Módulo de Agenda Clínica com marcação de sessões (acolhimento e continuidade), gestão de bloqueios de agenda por profissional, prevenção contra conflitos de horários e regras estritas de perfil (acesso exclusivo de Secretária e Doutora, bloqueando o acesso de Administradores a dados clínicos).
- **ATV-008:** Prontuário Eletrônico Infantil, Anamnese Clínica com 8 critérios estruturados e campo livre de observação, Registro de Evoluções Clínicas por Sessão Realizada (tipos 'Avaliativa' e 'Interventiva'), histórico cronológico decrescente e proteção de sigilo médico/clínico (restrição estrita à Doutora).

---

## 🛠️ Tecnologias Utilizadas

- **Banco de Dados:** PostgreSQL 15+ (identificadores universais UUIDv4 e volume persistente).
- **Back-end:** Python 3.11+ / FastAPI, SQLAlchemy 2.0, Alembic (migrações), PyJWT e Passlib (Bcrypt).
- **Front-end:** React 18, TypeScript, Vite, Tailwind CSS com a paleta oficial do projeto e tipografia **IBM Plex Sans**, Lucide Icons.
- **Contêineres:** Docker e Docker Compose com healthcheck nativo do PostgreSQL.

---

## 🏛️ Perfis de Acesso e Regras de Segurança (RBAC & LGPD)

O sistema possui 3 perfis de usuários com privilégios estritamente delimitados:

1. **Administração:**
   - Gestão de contas de usuários (criação, edição, redefinição de senha e inativação).
   - **Restrição de Privacidade:** Por conformidade com a LGPD e privacidade clínica, o administrador **não tem acesso** à visualização de dados de pacientes, prontuários ou agenda.

2. **Secretária:**
   - Cadastro demográfico e atualização cadastral de pacientes, endereços e responsáveis.
   - Gestão da agenda: marcação, reagendamento, cancelamento e confirmação de presença em sessões.
   - Criação de bloqueios de horário nas agendas das profissionais.
   - **Restrição Clínica:** Sem acesso a dados clínicos confidenciais, anamneses, evoluções ou pareceres.

3. **Doutora:**
   - Visualização da própria agenda e marcação direta de sessões de continuidade.
   - Acesso ao prontuário eletrônico completo da criança.
   - Registro de anamnese clínica com os 8 critérios essenciais e campo de observação livre.
   - Registro de anotações e evoluções de sessão.
   - Emissão de pareceres conclusivos e laudos.

---

## 💻 Como Executar o Sistema em Outro Computador

Siga as instruções abaixo para clonar e rodar o projeto em um novo ambiente ou computador.

### Pré-requisitos
- **Git** instalado no computador.
- Escolha uma das duas formas de execução:
  - **Opção A (Recomendada - Mais Rápida e Prática):** [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado e em execução.
  - **Opção B (Manual / Ambiente Local):** Python 3.11+, Node.js 18+ (LTS) e PostgreSQL 15+ instalados localmente.

---

### Passo 1: Clonar o Repositório

Abra o terminal (PowerShell, CMD ou Bash) e clone o projeto:

```bash
git clone https://github.com/htpymilena/sistema-gestao-clinica.git
cd sistema-gestao-clinica
```

---

### Passo 2: Configuração das Variáveis de Ambiente (.env)

O repositório disponibiliza um arquivo de exemplo `.env.example`. Crie o seu arquivo `.env` na raiz do projeto com base nele:

**No Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**No Linux/macOS:**
```bash
cp .env.example .env
```

> **Nota:** As configurações padrão do `.env.example` já vêm prontas para execução imediata em ambiente de desenvolvimento.

---

### Opção A: Execução via Docker Compose (Recomendada)

Com o Docker Desktop aberto e funcionando:

1. Na raiz do projeto, execute o comando de build e subida dos serviços:
   ```bash
   docker compose up --build
   ```

2. Aguarde os contêineres inicializarem. As migrações do banco e o usuário administrador padrão serão criados automaticamente.

3. Acesse os serviços no navegador:
   - 🌐 **Aplicação Web (Front-end):** [http://localhost:3000](http://localhost:3000)
   - 📑 **Documentação da API (Swagger UI):** [http://localhost:8000/api/v1/docs](http://localhost:8000/api/v1/docs)
   - 🐘 **Gerenciador de Banco de Dados (pgAdmin 4 Web):** [http://localhost:5050](http://localhost:5050)

4. Para parar os contêineres:
   ```bash
   docker compose down
   ```

---

### Opção B: Execução em Ambiente Local (Sem Docker)

Caso prefira rodar diretamente no sistema operacional:

#### 1. Banco de Dados PostgreSQL
- Certifique-se de que o serviço do PostgreSQL esteja rodando na porta `5432`.
- Crie a base de dados chamada `clinica_db`:
  ```sql
  CREATE DATABASE clinica_db;
  ```

#### 2. Configurar e Iniciar o Back-end
Abra um terminal na pasta do projeto:

```bash
cd backend

# Criar e ativar o ambiente virtual Python
python -m venv .venv

# No Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# (Caso haja restrição de script, utilize: .\.venv\Scripts\activate.bat no CMD)

# No Linux/macOS:
source .venv/bin/activate

# Instalar dependências
pip install -r requirements.txt

# Executar migrações do banco de dados (Alembic)
alembic upgrade head

# Iniciar o servidor FastAPI
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### 3. Configurar e Iniciar o Front-end
Abra um segundo terminal na raiz do projeto:

```bash
cd frontend

# Instalar dependências do Node
npm install

# Iniciar servidor de desenvolvimento do Vite
npm run dev
```

Acesse a aplicação no navegador em: [http://localhost:5173](http://localhost:5173).

---

## 🔐 Primeiro Acesso ao Sistema (Seed Automático)

Na primeira inicialização do sistema, um usuário administrador padrão é criado automaticamente com as credenciais:

- **E-mail:** `admin@clinica.com.br`
- **Senha:** `Admin@123456`
- **Perfil:** `Administração`

### Primeiros Passos Recomendados:
1. Faça login com o usuário administrador.
2. Acesse a aba **Usuários** no menu lateral.
3. Cadastre as contas para sua equipe:
   - Crie uma usuária com perfil **Doutora** (necessária para vincular atendimentos e sessões na agenda).
   - Crie uma usuária com perfil **Secretária** (para gestão de recepção e agendamentos).
4. Faça logout e entre com a conta da **Secretária** ou **Doutora** para acessar as funcionalidades da **Agenda** e cadastro de **Pacientes**.

---

## 🐘 Como Acessar o Banco de Dados com pgAdmin (Sem Baixar Nada)

Você não precisa fazer o download nem instalar o instalador desktop do pgAdmin no seu computador. O sistema já disponibiliza o **pgAdmin 4 Web**, que roda diretamente no navegador de forma 100% conteinerizada.

### 1. Acessando a Interface Web
Ao rodar `docker compose up`, o pgAdmin fica disponível no navegador em:
👉 **[http://localhost:5050](http://localhost:5050)**

### 2. Login Inicial no pgAdmin
Na tela de login do pgAdmin, utilize as credenciais padrão de desenvolvimento:
- **Email Address / Username:** `admin@clinica.com.br`
- **Password:** `admin123`
*(Essas credenciais podem ser customizadas no arquivo `.env` via `PGADMIN_DEFAULT_EMAIL` e `PGADMIN_DEFAULT_PASSWORD`).*

---

### 3. Conectando ao Banco de Dados da Clínica
Ao acessar pela primeira vez, você precisa conectar o pgAdmin à base do PostgreSQL. Siga os passos:

1. No menu lateral esquerdo, clique com o botão direito em **Servers** ➔ **Register** ➔ **Server...** (ou clique no atalho **Add New Server** na página inicial).
2. Na aba **General**:
   - **Name:** Digite um nome para a conexão (ex: `Clinica PostgreSQL`).
3. Na aba **Connection**:
   - **Host name/address:** 
     - Digite `db` (se você iniciou o sistema via Docker Compose).
     - *Caso seu PostgreSQL esteja rodando localmente fora do Docker, use `host.docker.internal`.*
   - **Port:** `5432`
   - **Maintenance database:** `clinica_db`
   - **Username:** `postgres`
   - **Password:** `postgres` *(ou a senha que você configurou no `.env`)*
   - Marque a caixa **Save password?** para salvar a senha.
4. Clique em **Save**.

---

### 4. Consultando as Tabelas e Executando SQL
1. No menu lateral esquerdo, navegue pela árvore:  
   `Servers` ➔ `Clinica PostgreSQL` ➔ `Databases` ➔ `clinica_db` ➔ `Schemas` ➔ `public` ➔ `Tables`.
2. Você terá acesso visual a todas as tabelas:
   - `usuarios`
   - `pacientes`
   - `enderecos`
   - `responsaveis`
   - `sessoes`
   - `bloqueios_agenda`
   - `anamneses`
   - `anotacoes_sessao`
   - `pareceres_conclusivos`
3. Para visualizar registros de uma tabela, clique com o botão direito sobre ela ➔ **View/Edit Data** ➔ **All Rows**.
4. Para abrir o console de consultas SQL livres, selecione `clinica_db` e clique no ícone **Query Tool** (ou pressione `Alt + Shift + Q`).

---

### 💡 Alternativa Rápida: Subir apenas o pgAdmin via Docker (Comando Único)
Se você estiver executando o projeto de forma manual (sem `docker compose up`) e quiser abrir o pgAdmin no navegador sem instalar nada na máquina:

```bash
docker run -p 5050:80 \
  -e PGADMIN_DEFAULT_EMAIL=admin@clinica.com.br \
  -e PGADMIN_DEFAULT_PASSWORD=admin123 \
  --name pgadmin_dev -d dpage/pgadmin4
```
Em seguida, acesse [http://localhost:5050](http://localhost:5050) e conecte usando `host.docker.internal` no campo **Host**.

---

## 📋 Módulo Clínico: Prontuário, Anamnese e Evoluções (ATV-008)

O Módulo Clínico centraliza a atuação da **Doutora**, permitindo gerenciar o histórico do paciente de ponta a ponta.

### Rotas e Contratos da API (`/api/v1/clinico`):

Todas as rotas clínicas exigem autenticação JWT com perfil **Doutora** (`require_role(["Doutora"])`). Chamadas não autenticadas retornam `401 Unauthorized`; chamadas de Secretária ou Administração retornam `403 Forbidden`.

1. **`GET /api/v1/clinico/prontuario/{paciente_id}`**
   - Retorna o prontuário completo agregado: identificação da criança, data de nascimento, situação cadastral, anamnese completa (se houver) e lista de sessões com suas respectivas evoluções ordenadas da mais recente para a mais antiga (`data_hora_inicio` decrescente).
   - Códigos: `200 OK`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

2. **`GET /api/v1/clinico/anamnese/{paciente_id}`**
   - Consulta a anamnese clínica do paciente.
   - Códigos: `200 OK`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

3. **`PUT /api/v1/clinico/anamnese/{paciente_id}`**
   - Criação ou atualização idempotente da anamnese única do paciente. Preserva a `data_registro` original na reedição e atualiza `data_ultima_atualizacao`.
   - **Campos aceitos (todos em texto livre):** `escolaridade`, `tipo_parto`, `intercorrencias`, `seletividade_alimentar`, `dificuldade_rotina`, `sensibilidade_etiquetas`, `historico_familiar`, `adesao_regras`, `observacao`.
   - Códigos: `200 OK`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`.

4. **`POST /api/v1/clinico/prontuario/{paciente_id}/sessoes/{sessao_id}/anotacao`**
   - Registra uma única evolução clínica em sessão com status `Realizada`.
   - **Corpo da requisição:**
     ```json
     {
       "tipo": "Avaliativa", // ou "Interventiva"
       "texto_livre": "Evolução do atendimento clínico..."
     }
     ```
   - Validações: rejeita texto vazio ou espaços (`422`), rejeita sessões não realizadas (`400`), rejeita sessões que não pertencem ao paciente (`404`), impede evolução duplicada na mesma sessão (`409`).
   - Códigos: `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `422 Unprocessable Entity`.

5. **`GET /api/v1/clinico/anotacoes/{sessao_id}`**
   - Consulta a anotação/evolução clínica vinculada à sessão informada.
   - Códigos: `200 OK`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

### Fluxo de Uso Clínico no Front-end:
1. A Doutora acessa a **Agenda** ou o cadastro de **Pacientes**.
2. Ao clicar no botão **"Prontuário"** de um paciente ou sessão realizada, a tela do prontuário é aberta exibindo o cabeçalho com nome e data de nascimento da criança.
3. Na aba **Anamnese**, é possível preencher ou atualizar os 8 critérios e observações complementares.
4. Na aba **Sessões e Evoluções**, é exibida a linha do tempo decrescente das sessões. Para qualquer sessão com status `Realizada` sem anotação, a Doutora pode selecionar o tipo (`Avaliativa` ou `Interventiva`) e registrar a evolução clínica.

---

## 🧪 Execução dos Testes Automatizados

### Back-end (Pytest)
Para rodar a suíte de testes unitários e de integração da API:
```bash
cd backend
pytest -v
```

### Front-end (Validação de Build e Tipagem TypeScript)
Para verificar a integridade da tipagem e compilação do front-end:
```bash
cd frontend
npm run build
```

---

## ⚠️ Resolução de Problemas Frequentes (Troubleshooting)

- **Erro de Porta 5432 em uso (Docker):** Se você já possui uma instância local do PostgreSQL rodando no seu computador, pare o serviço local antes de rodar `docker compose up`, ou altere a porta no `docker-compose.yml`.
- **Política de Execução no PowerShell (Windows):** Ao rodar scripts npm ou venv no PowerShell, se aparecer erro de segurança (`PSSecurityException`), execute o terminal como Administrador e rode `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`, ou use os comandos via `.cmd` (ex: `npm.cmd run dev`).
- **Problema de Conexão com o Banco:** Verifique se as variáveis `POSTGRES_USER` e `POSTGRES_PASSWORD` no seu arquivo `.env` coincidem com as credenciais do seu banco local.
