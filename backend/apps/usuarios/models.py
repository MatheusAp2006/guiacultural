from django.contrib.auth.models import AbstractUser
from django.db import models


class Rol(models.TextChoices):
    """
    Roles del sistema.

    El primer valor es lo que se guarda en la base de datos; el segundo es
    el texto que se muestra en pantalla.
    """

    ADMINISTRADOR = "ADMIN", "Administrador"
    VISITANTE = "VISITANTE", "Visitante"


class Usuario(AbstractUser):
    """
    Cuenta de administrador o de visitante.

    De AbstractUser hereda: username (único), password (hasheada),
    first_name, last_name, is_active, is_staff, is_superuser y date_joined.
    """

    # Django no exige que el correo sea único. HU13 sí lo exige.
    email = models.EmailField(
        "correo electrónico",
        unique=True,
        error_messages={"unique": "Ya existe una cuenta con ese correo."},
    )

    # Todo usuario nuevo nace como VISITANTE. Un administrador solo se crea
    # con createsuperuser o desde el admin de Django, nunca desde el registro
    # público de la API.
    rol = models.CharField(
        "rol",
        max_length=10,
        choices=Rol.choices,
        default=Rol.VISITANTE,
    )

    # createsuperuser pedirá también el correo, porque ahora es obligatorio.
    REQUIRED_FIELDS = ["email"]

    class Meta:
        # Nombre de la tabla igual al modelo relacional del artefacto.
        db_table = "usuario"
        verbose_name = "usuario"
        verbose_name_plural = "usuarios"
        ordering = ["-date_joined"]

    def __str__(self):
        return f"{self.username} ({self.get_rol_display()})"

    @property
    def es_administrador(self):
        """Lo usarán los permisos de la API para decidir quién gestiona el catálogo."""
        return self.rol == Rol.ADMINISTRADOR or self.is_superuser

    def save(self, *args, **kwargs):
        # Un superusuario creado con createsuperuser debe quedar como ADMIN.
        # Si no, tendría acceso total al admin de Django pero la API lo
        # trataría como visitante.
        if self.is_superuser:
            self.rol = Rol.ADMINISTRADOR
        super().save(*args, **kwargs)