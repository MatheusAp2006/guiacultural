"""
Serializers de usuarios y autenticación (HU13).

"""
from django.core.exceptions import ValidationError as DjangoValidationError
from django.contrib.auth import password_validation
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from apps.usuarios.models import Rol, Usuario


class UsuarioSerializer(serializers.ModelSerializer):
    """
    Datos públicos de un usuario. Se usa en el perfil y en el listado.
    Nunca incluye la contraseña.
    """

    rol_descripcion = serializers.CharField(source="get_rol_display", read_only=True)

    class Meta:
        model = Usuario
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "rol",
            "rol_descripcion",
            "is_active",
            "date_joined",
        )
        # El usuario puede editar su nombre y apellido, pero no su rol, su
        # estado ni su nombre de usuario: eso solo lo gestiona el administrador.
        read_only_fields = ("id", "username", "email", "rol", "is_active", "date_joined")


class RegistroSerializer(serializers.ModelSerializer):
    """
    Registro público de visitantes (HU13).

    `rol` NO está en los campos a propósito: si se aceptara, cualquiera
    podría registrarse como administrador. Si alguien lo envía, se ignora.
    """

    # write_only: se recibe, pero nunca se devuelve en la respuesta.
    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    password2 = serializers.CharField(write_only=True, style={"input_type": "password"})

    class Meta:
        model = Usuario
        fields = ("username", "email", "first_name", "last_name", "password", "password2")

    def validate(self, datos):
        """Reglas que involucran varios campos a la vez."""
        if datos["password"] != datos["password2"]:
            raise serializers.ValidationError({"password2": "Las contraseñas no coinciden."})

        # Aplica los mismos validadores de AUTH_PASSWORD_VALIDATORS: longitud
        # mínima, contraseñas comunes, solo números y parecido con el usuario.
        # Se pasa un usuario temporal, sin guardar, para poder detectar una
        # contraseña parecida al username o al correo.
        usuario_temporal = Usuario(
            username=datos.get("username"),
            email=datos.get("email"),
            first_name=datos.get("first_name", ""),
            last_name=datos.get("last_name", ""),
        )
        try:
            password_validation.validate_password(datos["password"], usuario_temporal)
        except DjangoValidationError as error:
            # Solo se capturan los errores de validación de contraseña.
            # Cualquier otro error debe verse tal cual, no como "contraseña inválida".
            raise serializers.ValidationError({"password": list(error.messages)})
        return datos

    def create(self, datos_validados):
        datos_validados.pop("password2")
        password = datos_validados.pop("password")
        usuario = Usuario(**datos_validados, rol=Rol.VISITANTE)
        # set_password guarda la contraseña hasheada, nunca en texto plano.
        usuario.set_password(password)
        usuario.save()
        return usuario


class LoginSerializer(TokenObtainPairSerializer):
    """
    Login JWT con el rol del usuario.

    SimpleJWT ya valida usuario y contraseña, rechaza cuentas desactivadas
    (is_active=False) y genera los tokens. Solo agregamos el rol dentro del
    token y los datos básicos del usuario en la respuesta.
    """

    @classmethod
    def get_token(cls, usuario):
        token = super().get_token(usuario)
        # El contenido de un token se puede LEER sin la clave: está firmado,
        # no cifrado. Nunca se pone aquí nada secreto.
        token["username"] = usuario.username
        token["rol"] = usuario.rol
        return token

    def validate(self, datos):
        respuesta = super().validate(datos)
        respuesta["usuario"] = UsuarioSerializer(self.user).data
        return respuesta