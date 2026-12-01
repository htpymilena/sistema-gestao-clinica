from typing import List, Union
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import computed_field, AnyHttpUrl, field_validator
from app.core.validators import validate_cnes, format_cnes


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )

    PROJECT_NAME: str = "Sistema de Apoio à Clínica"
    API_V1_STR: str = "/api/v1"

    # Segurança & JWT
    SECRET_KEY: str = "desenvolvimento_chave_secreta_clinica_2026_super_segura_jwt"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 8  # 8 horas

    # Banco de Dados Exclusivo: PostgreSQL
    POSTGRES_SERVER: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"
    POSTGRES_DB: str = "clinica_db"
    DATABASE_URL: Union[str, None] = None

    @computed_field
    @property
    def SQLALCHEMY_DATABASE_URI(self) -> str:
        if self.DATABASE_URL:
            # Garante que postgresql:// vire postgresql+psycopg2:// se necessário
            if self.DATABASE_URL.startswith("postgresql://"):
                return self.DATABASE_URL.replace("postgresql://", "postgresql+psycopg2://", 1)
            return self.DATABASE_URL
        return (
            f"postgresql+psycopg2://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@"
            f"{self.POSTGRES_SERVER}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )

    # Administrador Padrão (Seed)
    FIRST_SUPERUSER_NAME: str = "Administrador do Sistema"
    FIRST_SUPERUSER_EMAIL: str = "admin@clinica.com.br"
    FIRST_SUPERUSER_PASSWORD: str = "Admin@123456"

    # Configurações Oficiais da Clínica (Opcionais para cabeçalho do Parecer Conclusivo e FHIR)
    CLINICA_NOME: Union[str, None] = None
    CLINICA_ENDERECO: Union[str, None] = None
    CLINICA_LOGOTIPO: Union[str, None] = None
    CLINICA_CNES: Union[str, None] = None

    @field_validator("CLINICA_CNES", mode="before")
    @classmethod
    def validate_clinica_cnes(cls, v: Union[str, None]) -> Union[str, None]:
        if v is None:
            return None
        s = str(v).strip()
        if not s:
            return None
        if not validate_cnes(s):
            raise ValueError("CLINICA_CNES inválido. Deve conter exatamente 7 dígitos numéricos.")
        return format_cnes(s)

    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "http://localhost:80",
        "http://127.0.0.1:80",
        "http://localhost",
        "http://127.0.0.1",
    ]


settings = Settings()
