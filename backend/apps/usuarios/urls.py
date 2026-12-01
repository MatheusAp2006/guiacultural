"""
Rutas de usuarios y autenticación. Se montan bajo /api/auth/.

    POST       /api/auth/registro/   público        crear cuenta de visitante
    POST       /api/auth/login/      público        iniciar sesión
    POST       /api/auth/refresh/    público        renovar el access token
    GET/PATCH  /api/auth/yo/         con sesión     perfil propio
    GET        /api/auth/usuarios/   administrador  listado de cuentas
"""
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from apps.usuarios import views

app_name = "usuarios"

urlpatterns = [
    path("registro/", views.RegistroView.as_view(), name="registro"),
    path("login/", views.LoginView.as_view(), name="login"),
    path("refresh/", TokenRefreshView.as_view(), name="refresh"),
    path("yo/", views.PerfilView.as_view(), name="perfil"),
    path("usuarios/", views.ListaUsuariosView.as_view(), name="lista-usuarios"),
]