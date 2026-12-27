import os
from pathlib import Path
from secrets import token_urlsafe

BASE_DIR = Path(__file__).resolve().parent.parent
SECRET_KEY = token_urlsafe(40)
DEBUG = False
ALLOWED_HOSTS = ["localhost", "127.0.0.1"]
PUBLIC_DEMO = os.getenv("PUBLIC_DEMO") == "1"
if PUBLIC_DEMO:
    ALLOWED_HOSTS += [".vercel.app", ".onrender.com", ".up.railway.app"]
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    DATA_UPLOAD_MAX_MEMORY_SIZE = 512_000
ROOT_URLCONF = "scope.urls"
USE_TZ = True
TIME_ZONE = "UTC"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

INSTALLED_APPS = ["django.contrib.contenttypes", "rest_framework", "api"]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
]
WHITENOISE_ROOT = BASE_DIR / "web/dist"
WHITENOISE_INDEX_FILE = True

# Vite forwards API requests to Django during local development.
CSRF_TRUSTED_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [],
    "UNAUTHENTICATED_USER": None,
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
}
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "scope.sqlite3",
    }
}
