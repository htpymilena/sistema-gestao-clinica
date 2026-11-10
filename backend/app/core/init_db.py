import os
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.security import get_password_hash
from app.models.usuario import Usuario


def run_migrations():
    """Executa as migrações do Alembic ou faz fallback para create_all."""
    try:
        from alembic.config import Config
        from alembic import command
        ini_path = "alembic.ini"
        if not os.path.exists(ini_path):
            backend_ini = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "alembic.ini")
            if os.path.exists(backend_ini):
                ini_path = backend_ini
        if os.path.exists(ini_path):
            cfg = Config(ini_path)
            command.upgrade(cfg, "head")
            return
    except Exception as e:
        print(f"[AVISO] Falha ao executar migrações Alembic: {e}")

    try:
        from app.core.database import Base, engine
        import app.models  # noqa: F401
        Base.metadata.create_all(bind=engine)
    except Exception as e:
        print(f"[AVISO] Falha ao executar Base.metadata.create_all: {e}")


def init_db(db: Session) -> Usuario:
    """
    Inicializa o banco de dados garantindo a existência das tabelas
    e de usuários administradores pré-cadastrados (seed).
    """
    run_migrations()

    emails_to_seed = [
        (settings.FIRST_SUPERUSER_EMAIL, settings.FIRST_SUPERUSER_NAME, settings.FIRST_SUPERUSER_PASSWORD),
        ("admin@clinica.com.br", "Administrador do Sistema", settings.FIRST_SUPERUSER_PASSWORD),
        ("admin@clinica.local", "Administrador do Sistema", settings.FIRST_SUPERUSER_PASSWORD),
    ]

    admin = None
    for email, name, password in emails_to_seed:
        user = db.query(Usuario).filter(Usuario.email == email).first()
        if not user:
            user = Usuario(
                nome=name,
                email=email,
                senha=get_password_hash(password),
                role="Administração",
                status=True
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            print(f"[INFO] Usuário Administrador cadastrado com sucesso: {user.email}")
        else:
            changed = False
            if user.role != "Administração":
                user.role = "Administração"
                changed = True
            if not user.status:
                user.status = True
                changed = True
            if changed:
                db.commit()
                db.refresh(user)
        if not admin:
            admin = user

    return admin
