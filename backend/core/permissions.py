from rest_framework.permissions import SAFE_METHODS, BasePermission

# SAFE_METHODS = ("GET", "HEAD", "OPTIONS"): métodos que solo consultan.


def es_administrador(usuario):
    """
    Devuelve True si el usuario inició sesión y es administrador.

    Se revisa is_authenticated primero porque un visitante sin sesión es un
    AnonymousUser, que no tiene el atributo es_administrador.
    """
    return bool(usuario and usuario.is_authenticated and usuario.es_administrador)


class SoloAdministrador(BasePermission):
    """Acceso únicamente para administradores."""

    message = "Esta acción está reservada a los administradores."

    def has_permission(self, request, view):
        return es_administrador(request.user)


class AdminEscribeTodosLeen(BasePermission):
    """
    Consulta pública; creación, edición y borrado solo para administradores.

    HU03 permite consultar los sitios sin iniciar sesión, mientras que HU01,
    HU02, HU04, HU05, HU07 y HU08 reservan la gestión al administrador.
    """

    message = "Solo un administrador puede crear, editar o desactivar este recurso."

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return es_administrador(request.user)


class EsPropietarioOAdmin(BasePermission):
    """
    Exige sesión. Cada usuario modifica solo sus propios registros; el
    administrador puede modificar los de cualquiera.

    HU10 y HU12: reseñar y guardar favoritos requiere sesión.
    HU11: "Un visitante solo modifica sus propias reseñas", y el
    administrador puede ocultar reseñas inapropiadas.

    El modelo debe tener un campo que apunte al usuario. Por defecto se busca
    `usuario`; una vista puede cambiarlo con el atributo `campo_propietario`.
    """

    message = "Solo puedes modificar tus propios registros."

    def has_permission(self, request, view):
        # Sin sesión no hay nada que hacer: DRF responde 401.
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if es_administrador(request.user):
            return True
        campo = getattr(view, "campo_propietario", "usuario")
        return getattr(obj, campo, None) == request.user