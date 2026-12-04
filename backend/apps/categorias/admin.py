from django.contrib import admin
from apps.categorias.models import Categoria


@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    list_display = ("id", "nombre", "activo", "creado_en")
    list_filter = ("activo",)
    search_fields = ("nombre",)