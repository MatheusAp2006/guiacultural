from django.contrib import admin

from apps.rutas.models import RutaCultural, RutaSitio


class RutaSitioInline(admin.TabularInline):
    model = RutaSitio
    extra = 0


@admin.register(RutaCultural)
class RutaCulturalAdmin(admin.ModelAdmin):
    list_display = ("nombre", "categoria", "activo")
    list_filter = ("activo", "categoria")
    search_fields = ("nombre",)
    inlines = [RutaSitioInline]
