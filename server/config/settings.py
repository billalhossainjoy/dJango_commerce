import os
from datetime import timedelta
from pathlib import Path

import environ

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent
REPOSITORY_ROOT = BASE_DIR.parent

ENVIRONMENT = os.environ.get("DJANGO_ENVIRONMENT", "development")
ENV_FILE = Path(
    os.environ.get("DJANGO_ENV_FILE", REPOSITORY_ROOT / f".env.{ENVIRONMENT}")
)
LOCAL_ENV_FILE = Path(
    os.environ.get(
        "DJANGO_LOCAL_ENV_FILE",
        REPOSITORY_ROOT / f".env.{ENVIRONMENT}.local",
    )
)

env = environ.Env(
    DEBUG=(bool, False),
    ALLOWED_HOSTS=(list, []),
    CORS_ALLOWED_ORIGINS=(list, []),
    CORS_ALLOWED_ORIGIN_REGEXES=(list, []),
    CSRF_TRUSTED_ORIGINS=(list, []),
    DATABASE_CONN_MAX_AGE=(int, 0),
    SMTP_PORT=(int, 587),
    SMTP_USE_TLS=(bool, True),
    SECURE_HSTS_SECONDS=(int, 3600),
)

# Runtime variables win over local secrets, and local secrets win over the
# tracked environment defaults.
if LOCAL_ENV_FILE.is_file():
    environ.Env.read_env(LOCAL_ENV_FILE, overwrite=False)
if ENV_FILE.is_file():
    environ.Env.read_env(ENV_FILE, overwrite=False)


# Quick-start development settings - unsuitable for production
# See https://docs.djangoproject.com/en/6.1/howto/deployment/checklist/

SECRET_KEY = env("DJANGO_SECRET_KEY")

DEBUG = env("DEBUG")

ALLOWED_HOSTS = env("ALLOWED_HOSTS")
PLATFORM_ROOT_DOMAIN = env("PLATFORM_ROOT_DOMAIN", default="localhost")
TENANT_ROUTING_MODE = env.str("TENANT_ROUTING_MODE", default="subdomain")

CORS_ALLOWED_ORIGINS = env("CORS_ALLOWED_ORIGINS")
CORS_ALLOWED_ORIGIN_REGEXES = env("CORS_ALLOWED_ORIGIN_REGEXES")
CORS_ALLOW_CREDENTIALS = True
CORS_URLS_REGEX = r"^/api/.*$"


# Application definition

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "rest_framework_simplejwt.token_blacklist",
    "tenancy",
    "accounts",
    "catalog",
    "customers",
    "orders",
    "billing",
    "platform_admin",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

if ENVIRONMENT == "production":
    MIDDLEWARE.insert(1, "whitenoise.middleware.WhiteNoiseMiddleware")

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


# Database
# https://docs.djangoproject.com/en/6.1/ref/settings/#databases

DATABASES = {
    "default": env.db("DATABASE_URL"),
}
DATABASES["default"]["CONN_MAX_AGE"] = env("DATABASE_CONN_MAX_AGE")
DATABASES["default"]["CONN_HEALTH_CHECKS"] = True


# Password validation
# https://docs.djangoproject.com/en/6.1/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]


# Internationalization
# https://docs.djangoproject.com/en/6.1/topics/i18n/

LANGUAGE_CODE = "en-us"

TIME_ZONE = "UTC"

USE_I18N = True

USE_TZ = True


# Static files (CSS, JavaScript, Images)
# https://docs.djangoproject.com/en/6.1/howto/static-files/

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    },
}


# Railway terminates TLS before forwarding requests to Django.
if ENVIRONMENT == "production":
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = True
    SECURE_REDIRECT_EXEMPT = [r"^api/v1/health/$", r"^api/v1/readiness/$"]
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    CSRF_TRUSTED_ORIGINS = env("CSRF_TRUSTED_ORIGINS")
    SECURE_HSTS_SECONDS = env("SECURE_HSTS_SECONDS")


# Product media

CLOUDINARY_CLOUD_NAME = env.str("CLOUDINARY_CLOUD_NAME", default="")
CLOUDINARY_API_KEY = env.str("CLOUDINARY_API_KEY", default="")
CLOUDINARY_API_SECRET = env.str("CLOUDINARY_API_SECRET", default="")
CLOUDINARY_UPLOAD_PRESET = env.str("CLOUDINARY_UPLOAD_PRESET", default="")

# Platform subscriptions

STRIPE_SECRET_KEY = env.str("STRIPE_SECRET_KEY", default="")
STRIPE_WEBHOOK_SECRET = env.str("STRIPE_WEBHOOK_SECRET", default="")
STRIPE_PRICE_ID = env.str("STRIPE_PRICE_ID", default="")
STRIPE_TRIAL_DAYS = env.int("STRIPE_TRIAL_DAYS", default=14)
STRIPE_BILLING_ENFORCED = env.bool("STRIPE_BILLING_ENFORCED", default=False)
PLATFORM_FRONTEND_ORIGIN = env.str(
    "PLATFORM_FRONTEND_ORIGIN",
    default="http://localhost:3000",
)


# Email
# https://docs.djangoproject.com/en/6.1/topics/email/#topic-email-configuration

if (
    ENVIRONMENT == "production"
    and env.str("EMAIL_TRANSPORT", default="smtp") == "resend"
):
    MAILERS = {
        "default": {
            "BACKEND": "accounts.emails.backend.ResendEmailBackend",
            "OPTIONS": {
                "api_key": env.str("RESEND_API_KEY"),
                "timeout": 10,
            },
        },
    }
elif ENVIRONMENT == "production":
    MAILERS = {
        "default": {
            "BACKEND": "django.core.mail.backends.smtp.EmailBackend",
            "OPTIONS": {
                "host": env.str("SMTP_HOST", default="localhost"),
                "port": env("SMTP_PORT"),
                "username": env.str("SMTP_USERNAME", default=""),
                "password": env.str("SMTP_PASSWORD", default=""),
                "use_tls": env("SMTP_USE_TLS"),
                "timeout": 10,
            },
        },
    }
else:
    MAILERS = {
        "default": {
            "BACKEND": "django.core.mail.backends.console.EmailBackend",
        },
    }

DEFAULT_FROM_EMAIL = env.str("DEFAULT_FROM_EMAIL", default="noreply@localhost")


AUTH_USER_MODEL = "accounts.User"

AUTHENTICATION_BACKENDS = [
    "accounts.backends.PlatformAuthenticationBackend",
]

# Email uniqueness is enforced by conditional database constraints: globally for
# platform users and per tenant for customers. The platform authentication
# backend applies the matching account-type scope before looking up a user.
SILENCED_SYSTEM_CHECKS = ["auth.W004"]

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_THROTTLE_RATES": {
        "tenant_login": "5/minute",
        "customer_signup": "3/hour",
    },
}

SIMPLE_JWT = {
    "CHECK_REVOKE_TOKEN": True,
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
}

PASSWORD_RESET_TIMEOUT = 60 * 60

JWT_PLATFORM_REFRESH_COOKIE_NAME = "platform_refresh_token"
JWT_CUSTOMER_REFRESH_COOKIE_NAME = "customer_refresh_token"
JWT_REFRESH_COOKIE_MAX_AGE = int(timedelta(days=7).total_seconds())
JWT_REFRESH_COOKIE_SECURE = not DEBUG
JWT_PLATFORM_REFRESH_COOKIE_DOMAIN = (
    env.str("JWT_PLATFORM_REFRESH_COOKIE_DOMAIN", default="") or None
)
