from pydantic_settings import BaseSettings
from pydantic import ConfigDict
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Settings(BaseSettings):
    """
    Manages application settings and environment variables using Pydantic v2 syntax.
    """
    model_config = ConfigDict(env_file=".env", env_file_encoding="utf-8")

    # --- Application Settings ---
    MONGO_URI: str
    MONGO_DB_NAME: str
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    ALGORITHM: str = "HS256"
    
    # --- Third-Party Service Keys ---
    SENDGRID_API_KEY: str
    FIREBASE_SERVICE_ACCOUNT_KEY_PATH: str
    FIREBASE_STORAGE_BUCKET: str

# Create a single instance of the settings to be used throughout the app
settings = Settings()