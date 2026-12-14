"""
Configuración de GuíaCultural.

ARCHIVO CRÍTICO - responsable: Matheus Aponte (líder técnico).
Los demás integrantes no lo editan directamente: los cambios se piden por
Pull Request.

Los valores secretos o que cambian entre computadores (claves, contraseñas,
puertos) NO se escriben aquí: se leen del archivo .env de la raíz del
repositorio. Ver .env.example.
"""
import os
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

# BASE_DIR apunta a la carpeta backend/
BASE_DIR = Path(__file__).resolve().parent.parent

# El .env está en la raíz del repositorio, una carpeta arriba de backend/
load_dotenv(BASE_DIR.parent / ".env")


def leer_variable(nombre, por_defecto=None):
    """
    Lee una variable de entorno.

    Si no existe y no tiene valor por defecto, detiene Django con un mensaje
    claro. Es preferible fallar al arrancar que funcionar con un valor vacío
    y descubrir el problema horas después.
    """
    valor = os.getenv(nombre, por_defecto)
    if valor is None:
        raise ImproperlyConfigured(
            f"Falta la variable {nombre} en el archivo .env. "
            f"Copia .env.example como .env y completa los valores."
        )
    return valor


def leer_lista(nombre, por_defecto=""):
    """Convierte 'a,b,c' en ['a', 'b', 'c']."""
    texto = leer_variable(nombre, por_defecto)
    return [elemento.strip() for elemento in texto.split(",") if elemento.strip()]


# ---------------------------------------------------------------------------
# Seguridad
# ---------------------------------------------------------------------------
# Sin valor por defecto a propósito: si falta en el .env, Django no arranca.
SECRET_KEY = leer_variable("SECRET_KEY")

# Solo "true" (en cualquier combinación de mayúsculas) activa el modo depuración.
DEBUG = leer_variable("DEBUG", "False").lower() == "true"

ALLOWED_HOSTS = leer_lista("ALLOWED_HOSTS", "localhost,127.0.0.1")


# ---------------------------------------------------------------------------
# Aplicaciones
# ---------------------------------------------------------------------------
# Se separan en tres grupos para que sea claro qué viene de Django, qué es
# una librería externa y qué escribimos nosotros.

APPS_DJANGO = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
]

APPS_TERCEROS = [
    "rest_framework",                # API REST
    "rest_framework_simplejwt",      # autenticación JWT
    "corsheaders",                   # permitir peticiones del frontend
    "django_filters",                # filtros en los listados
]

APPS_PROPIAS = [
    "apps.usuarios",
    "core",
    "apps.categorias",
    "apps.sitios",
    "apps.eventos",
    "apps.rutas",
    "apps.resenas",
    "apps.favoritos",
]

INSTALLED_APPS = APPS_DJANGO + APPS_TERCEROS + APPS_PROPIAS


# ---------------------------------------------------------------------------
# Middleware
# ---------------------------------------------------------------------------
# El orden importa: CorsMiddleware debe ir antes de CommonMiddleware para
# poder agregar los encabezados CORS a todas las respuestas.
MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"


# ---------------------------------------------------------------------------
# Base de datos - PostgreSQL (requisito 3)
# ---------------------------------------------------------------------------
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": leer_variable("DB_NAME"),
        "USER": leer_variable("DB_USER"),
        "PASSWORD": leer_variable("DB_PASSWORD"),
        "HOST": leer_variable("DB_HOST", "localhost"),
        "PORT": leer_variable("DB_PORT", "5432"),
    }
}


# ---------------------------------------------------------------------------
# Contraseñas
# ---------------------------------------------------------------------------
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
        "OPTIONS": {"min_length": 8},
    },
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]


# ---------------------------------------------------------------------------
# Modelo de usuario propio (HU13)
# ---------------------------------------------------------------------------
# Debe definirse ANTES de la primera migración. Formato: "label_de_la_app.Modelo"
AUTH_USER_MODEL = "usuarios.Usuario"

# ---------------------------------------------------------------------------
# Idioma y zona horaria
# ---------------------------------------------------------------------------
LANGUAGE_CODE = "es-co"
TIME_ZONE = "America/Bogota"
USE_I18N = True
# Las fechas se guardan en UTC en la base de datos y se convierten a la hora
# de Bogotá al mostrarlas. Es lo correcto para comparar fechas (HU05).
USE_TZ = True


# ---------------------------------------------------------------------------
# Archivos estáticos (los usa el admin de Django)
# ---------------------------------------------------------------------------
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# ---------------------------------------------------------------------------
# CORS - el frontend de Diego corre en otro puerto (Vite usa el 5173)
# ---------------------------------------------------------------------------
CORS_ALLOWED_ORIGINS = leer_lista("CORS_ORIGENES", "http://localhost:5173")

# ---------------------------------------------------------------------------
# Django REST Framework
# ---------------------------------------------------------------------------
REST_FRAMEWORK = {
    # Las peticiones se identifican con el token JWT del encabezado
    # Authorization: Bearer <token>
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    # Por defecto TODO exige sesión. Cada vista abre el acceso de forma
    # explícita cuando su historia lo pide. Es más seguro olvidar abrir un
    # endpoint (alguien se queja y se corrige) que olvidar cerrarlo
    # (nadie se entera y queda expuesto).
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),
}

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),
    # Todos los errores de la API con el mismo formato (core/exceptions.py)
    "EXCEPTION_HANDLER": "core.exceptions.manejador_de_errores",
    # Todos los listados paginados igual (core/pagination.py)
    "DEFAULT_PAGINATION_CLASS": "core.pagination.PaginacionEstandar",
    "PAGE_SIZE": 20,
    # Filtros disponibles para cualquier listado:
    #   ?categoria=1        (DjangoFilterBackend, campos exactos)  -> HU03, HU06
    #   ?search=museo       (SearchFilter, búsqueda de texto)
    #   ?ordering=nombre    (OrderingFilter, orden)                 -> HU06
    "DEFAULT_FILTER_BACKENDS": (
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ),
}

# ---------------------------------------------------------------------------
# JWT (requisito 2.2)
# ---------------------------------------------------------------------------
from datetime import timedelta  # noqa: E402

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=int(leer_variable("ACCESS_TOKEN_MINUTOS", "60"))),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=int(leer_variable("REFRESH_TOKEN_DIAS", "7"))),
    "AUTH_HEADER_TYPES": ("Bearer",),
}
