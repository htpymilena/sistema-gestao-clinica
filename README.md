# Sistema de Apoio à Gestão Clínica

Aplicação web desenvolvida exclusivamente para desktop/notebooks, focada na centralização do atendimento clínico fonoaudiológico infantil, gestão de acessos e prontuários com proteção rigorosa de dados de pacientes (LGPD).

Este repositório contempla as implementações das seguintes atividades:
- **ATV-004:** Configuração da base do projeto com API REST (FastAPI) e aplicação web (React + Vite + TypeScript), orquestrados via Docker Compose.
- **ATV-005:** Modelagem relacional no PostgreSQL com UUIDs, criptografia de senhas com bcrypt, autenticação segura via JWT, controle de acesso baseado em papéis (RBAC - Administração, Secretária e Doutora), pré-cadastro (seed) do usuário administrador e telas de Login e CRUD de Usuários.
- **ATV-006:** Gestão completa de Pacientes, Endereços e Responsáveis Legais com validação estrita de CPF, proteção a duplicidades, exclusão lógica (*soft-delete*) e auditoria.
- **ATV-007:** Módulo de Agenda Clínica com marcação de sessões (acolhimento e continuidade), gestão de bloqueios de agenda por profissional, prevenção contra conflitos de horários e regras estritas de perfil (acesso exclusivo de Secretária e Doutora, bloqueando o acesso de Administradores a dados clínicos).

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
