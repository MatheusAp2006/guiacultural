from django.utils import timezone
from rest_framework import serializers

from apps.categorias.models import Categoria
from apps.eventos.models import EventoCultural
from apps.sitios.models import SitioCultural


class EventoCulturalSerializer(serializers.ModelSerializer):
    sitio = serializers.PrimaryKeyRelatedField(queryset=SitioCultural.activos.all())
    sitio_nombre = serializers.CharField(source="sitio.nombre", read_only=True)
    categoria = serializers.PrimaryKeyRelatedField(queryset=Categoria.activos.all())
    categoria_nombre = serializers.CharField(source="categoria.nombre", read_only=True)

    class Meta:
        model = EventoCultural
        fields = [
            "id",
            "sitio",
            "sitio_nombre",
            "categoria",
            "categoria_nombre",
            "nombre",
            "tipo",
            "descripcion",
            "fecha",
            "hora",
            "activo",
            "creado_en",
            "actualizado_en",
        ]
        read_only_fields = ["id", "activo", "creado_en", "actualizado_en"]

    def validate_fecha(self, value):
        if self.instance and self.instance.fecha == value:
            return value
        if value < timezone.localdate():
            raise serializers.ValidationError(
                "La fecha del evento no puede ser anterior a hoy."
            )
        return value