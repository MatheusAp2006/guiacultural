"""
Rutas raíz de la API de GuíaCultural.

ARCHIVO CRÍTICO 
Cada integrante agrega UNA línea para su módulo, por Pull Request.
"""
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.usuarios.urls")),
    path("api/rutas/", include("apps.rutas.urls")),
    path("api/resenas/", include("apps.resenas.urls")),
    path("api/favoritos/", include("apps.favoritos.urls")),
]