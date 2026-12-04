from django.contrib import admin

from apps.favoritos.models import Favorito


@admin.register(Favorito)
class FavoritoAdmin(admin.ModelAdmin):
    list_display = ("usuario", "sitio", "activo", "creado_en")
    list_filter = ("activo",)
