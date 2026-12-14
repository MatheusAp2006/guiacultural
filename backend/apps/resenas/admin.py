from django.contrib import admin

from apps.resenas.models import Resena


@admin.register(Resena)
class ResenaAdmin(admin.ModelAdmin):
    list_display = ("usuario", "sitio", "evento", "puntuacion", "oculta", "activo")
    list_filter = ("oculta", "activo", "puntuacion")
    search_fields = ("comentario", "usuario__username")
