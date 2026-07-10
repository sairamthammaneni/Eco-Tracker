import os
import secrets
from dotenv import load_dotenv

load_dotenv()

class Config:
    FLASK_ENV = os.getenv("FLASK_ENV", "development")
    DEBUG = FLASK_ENV == "development"
    PORT = int(os.getenv("PORT", 5000))
    
    # JWT Secrets
    JWT_SECRET = os.getenv("JWT_SECRET", "ecotrack_super_secret_jwt_key_2026")
    JWT_ALGORITHM = "HS256"
    JWT_EXPIRATION_HOURS = int(os.getenv("JWT_EXPIRATION_HOURS", 24))
    
    # Firebase configuration
    # Can be a file path or a raw JSON string of the service account
    FIREBASE_SERVICE_ACCOUNT_KEY = os.getenv("FIREBASE_SERVICE_ACCOUNT_KEY", "")
    
    # External APIs
    CARBON_INTERFACE_API_KEY = os.getenv("CARBON_INTERFACE_API_KEY", "")
    GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
    
    # Rate Limiting
    RATE_LIMIT_LIMIT = int(os.getenv("RATE_LIMIT_LIMIT", 100)) # requests per window
    RATE_LIMIT_WINDOW = int(os.getenv("RATE_LIMIT_WINDOW", 60)) # in seconds
    
    # Local fallback settings
    # DB path for SQLite fallback if Firebase credentials aren't provided
    SQLITE_DB_PATH = os.getenv("SQLITE_DB_PATH", os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "ecotrack.db"))
