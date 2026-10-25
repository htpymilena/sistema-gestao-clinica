from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.security import get_password_hash
from app.models.usuario import Usuario


def init_db(db: Session) -> Usuario:
    """
    Inicializa o banco de dados garantindo a existência de pelo menos
    um usuário administrador pré-cadastrado (seed).
    """
    admin = db.query(Usuario).filter(Usuario.role == "Administração").first()
    if not admin:
        # Verifica se o e-mail específico já existe para evitar colisão
        existing_by_email = db.query(Usuario).filter(Usuario.email == settings.FIRST_SUPERUSER_EMAIL).first()
        if not existing_by_email:
            admin = Usuario(
                nome=settings.FIRST_SUPERUSER_NAME,
                email=settings.FIRST_SUPERUSER_EMAIL,
                senha=get_password_hash(settings.FIRST_SUPERUSER_PASSWORD),
                role="Administração",
                status=True
            )
            db.add(admin)
            db.commit()
            db.refresh(admin)
            print(f"[INFO] Usuário Administrador inicial cadastrado com sucesso: {admin.email}")
        else:
            admin = existing_by_email
            if admin.role != "Administração":
                admin.role = "Administração"
                db.commit()
                db.refresh(admin)
    return admin
