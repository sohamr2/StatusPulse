from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://statuspulse:statuspulse@localhost:5432/statuspulse"
    SECRET_KEY: str = "change-this-to-a-random-string"
    DEBUG: bool = False

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
