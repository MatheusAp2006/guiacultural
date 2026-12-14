from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.usuarios.urls")),
    path("api/categorias/", include("apps.categorias.urls")),
    path("api/sitios/", include("apps.sitios.urls")),
    path("api/eventos/", include("apps.eventos.urls")),
    path("api/rutas/", include("apps.rutas.urls")),
    path("api/resenas/", include("apps.resenas.urls")),
    path("api/favoritos/", include("apps.favoritos.urls")),
]