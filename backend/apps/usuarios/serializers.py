from rest_framework_simplejwt.serializers import TokenObtainPairSerializer


class LoginSerializer(TokenObtainPairSerializer):
    """
    Login JWT con el rol del usuario.

    SimpleJWT ya valida usuario y contraseña, rechaza cuentas desactivadas
    (is_active=False) y genera los tokens. Solo agregamos dos cosas:
    el rol dentro del token y los datos básicos del usuario en la respuesta.
    """

    @classmethod
    def get_token(cls, usuario):
        token = super().get_token(usuario)
        # Datos extra dentro del token. Cualquiera puede LEERLOS, porque el
        # token no está cifrado, solo firmado: nunca se pone aquí nada secreto.
        token["username"] = usuario.username
        token["rol"] = usuario.rol
        return token

    def validate(self, datos):
        # super().validate comprueba las credenciales y genera access y refresh.
        respuesta = super().validate(datos)
        respuesta["usuario"] = {
            "id": self.user.id,
            "username": self.user.username,
            "email": self.user.email,
            "rol": self.user.rol,
        }
        return respuesta