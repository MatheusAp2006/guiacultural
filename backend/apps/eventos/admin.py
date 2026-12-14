from django.contrib import admin
from apps.eventos.models import EventoCultural


@admin.register(EventoCultural)
class EventoCulturalAdmin(admin.ModelAdmin):
    list_display = ("id", "nombre", "sitio", "categoria", "fecha", "hora", "activo")
    list_filter = ("activo", "categoria", "fecha")
    search_fields = ("nombre", "tipo")