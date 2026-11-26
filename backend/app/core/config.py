from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "LexPK"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False
    SECRET_KEY: str = "dev-secret-key-change-in-production-32bytes"
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    # Database: defaults to local SQLite async for dev/test if PostgreSQL env not set
    DATABASE_URL: str = "sqlite+aiosqlite:///./lexpk.db"
    SYNC_DATABASE_URL: str = "sqlite:///./lexpk.db"

    # Auth
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    JWT_ALGORITHM: str = "HS256"

    # Groq AI (Backend only)
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.3-70b-versatile"
    GROQ_BASE_URL: str = "https://api.groq.com/openai/v1"
    GROQ_TIMEOUT_SECONDS: float = 30.0
    GROQ_MAX_TOKENS: int = 1536

    @property
    def cors_origins(self) -> list[str]:
        val = self.ALLOWED_ORIGINS
        if isinstance(val, list):
            return val
        return [origin.strip() for origin in val.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
