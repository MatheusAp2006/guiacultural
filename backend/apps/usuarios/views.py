"""
Vistas de usuarios y autenticación (HU13).

Responsable: Matheus Aponte.
"""
from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView

from apps.usuarios.models import Usuario
from apps.usuarios.serializers import LoginSerializer, RegistroSerializer, UsuarioSerializer
from core.permissions import SoloAdministrador


class RegistroView(generics.CreateAPIView):
    """
    POST /api/auth/registro/  - público

    Crea una cuenta de VISITANTE. Responde 201 con los datos del usuario.
    """

    serializer_class = RegistroSerializer
    permission_classes = [AllowAny]

    def perform_create(self, serializer):
        self.usuario_creado = serializer.save()

    def create(self, request, *args, **kwargs):
        respuesta = super().create(request, *args, **kwargs)
        # Se responde con UsuarioSerializer para devolver id, rol y fecha,
        # que RegistroSerializer no tiene.
        respuesta.data = UsuarioSerializer(self.usuario_creado).data
        return respuesta


class LoginView(TokenObtainPairView):
    """
    POST /api/auth/login/  - público

    Entrada:  {"username": "...", "password": "..."}
    Salida:   {"refresh": "...", "access": "...", "usuario": {...}}
    """

    serializer_class = LoginSerializer
    # Sin esto aplicaría IsAuthenticated: para iniciar sesión habría que
    # tener sesión, y nadie podría entrar.
    permission_classes = [AllowAny]


class PerfilView(generics.RetrieveUpdateAPIView):
    """
    GET   /api/auth/yo/  - perfil del dueño del token
    PATCH /api/auth/yo/  - editar nombre y apellido

    Sin token responde 401. El frontend usa ese 401 para llevar al usuario
    al inicio de sesión (HU13).
    """

    serializer_class = UsuarioSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        # El perfil es siempre el del usuario del token: no hay forma de
        # pedir el perfil de otra persona por esta ruta.
        return self.request.user


class ListaUsuariosView(generics.ListAPIView):
    """
    GET /api/auth/usuarios/  - solo administradores

    Listado paginado. Filtros: ?rol=VISITANTE  ?is_active=true  ?search=ana
    """

    serializer_class = UsuarioSerializer
    permission_classes = [SoloAdministrador]
    queryset = Usuario.objects.all()
    filterset_fields = ["rol", "is_active"]
    search_fields = ["username", "email", "first_name", "last_name"]
    ordering_fields = ["username", "date_joined"]