# In app/core/firebase_setup.py
import firebase_admin
from firebase_admin import credentials
from app.core.config import settings

def init_firebase():
    cred = credentials.Certificate(settings.FIREBASE_SERVICE_ACCOUNT_KEY_PATH)
    firebase_admin.initialize_app(cred, {
        'storageBucket': settings.FIREBASE_STORAGE_BUCKET
    })
    print("✅ Firebase configured successfully.")