from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from apps.usuarios.models import Usuario


@admin.register(Usuario)
class UsuarioAdmin(UserAdmin):
    """
    Reutiliza el admin de usuarios de Django, que ya maneja bien las
    contraseñas, y le agrega el campo rol.
    """

    list_display = ("username", "email", "rol", "is_active", "date_joined")
    list_filter = ("rol", "is_active", "is_staff")
    search_fields = ("username", "email", "first_name", "last_name")

    # Formulario de edición: las secciones de Django más una con el rol.
    fieldsets = UserAdmin.fieldsets + (("GuíaCultural", {"fields": ("rol",)}),)

    # Formulario de creación: pide también correo y rol.
    add_fieldsets = UserAdmin.add_fieldsets + (
        ("GuíaCultural", {"fields": ("email", "rol")}),
    )