from django.contrib import admin
from apps.sitios.models import SitioCultural


@admin.register(SitioCultural)
class SitioCulturalAdmin(admin.ModelAdmin):
    list_display = ("id", "nombre", "categoria", "costo_entrada", "activo")
    list_filter = ("activo", "categoria")
    search_fields = ("nombre", "direccion")