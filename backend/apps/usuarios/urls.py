from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from apps.usuarios.views import LoginView

app_name = "usuarios"

urlpatterns = [
    path("login/", LoginView.as_view(), name="login"),
    path("refresh/", TokenRefreshView.as_view(), name="refresh"),
]