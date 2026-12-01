from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.views import TokenObtainPairView

from apps.usuarios.serializers import LoginSerializer


class LoginView(TokenObtainPairView):
    """
    POST /api/auth/login/  - público

    Entrada:  {"username": "...", "password": "..."}
    Salida:   {"refresh": "...", "access": "...", "usuario": {...}}
    """

    serializer_class = LoginSerializer
    # Explícito: sin esto aplicaría IsAuthenticated, y nadie podría iniciar
    # sesión porque para iniciar sesión habría que tener sesión.
    permission_classes = [AllowAny]