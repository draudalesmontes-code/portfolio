from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")

    database_url: str = "postgresql://folioAdmin:password@db:5432/portfolio"
    groq_api_key: str = ""
    # llama-3.1-8b-instant was retired from Groq's free tier on 2026-08-16.
    groq_model: str = "openai/gpt-oss-20b"
    redis_url: str = "redis://redis:6379"
    byok_enabled: bool = False


settings = Settings()
