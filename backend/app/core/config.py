"""Application configuration powered by Pydantic Settings."""

from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]
DEFAULT_ARTIFACTS_DIR = BACKEND_DIR / "app" / "ml" / "artifacts"
DEFAULT_DB_PATH = BACKEND_DIR / "data" / "meridian_admissions.db"


class Settings(BaseSettings):
    app_name: str = "Meridian Admissions & Aid API"
    app_env: str = "development"
    secret_key: str = "meridian-dev-secret-key-replace-in-production-32bytes"
    token_algorithm: str = "HS256"
    token_expire_minutes: int = 720
    database_path: str = str(DEFAULT_DB_PATH)
    artifacts_dir: str = str(DEFAULT_ARTIFACTS_DIR)
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
    admin_email: str = "admin@meridian.edu"
    admin_password: str = "Admin@2026!"
    default_year: int = 2026
    default_quota: int = 12

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
