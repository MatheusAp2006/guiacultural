from django.apps import AppConfig


class UsuariosConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    # Ruta de importación completa: la app está dentro de la carpeta apps/
    name = "apps.usuarios"
    # Nombre corto. Es el que se usa en AUTH_USER_MODEL y en las migraciones.
    label = "usuarios"
    verbose_name = "Usuarios y autenticación"