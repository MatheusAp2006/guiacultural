from rest_framework import serializers
from apps.eventos.models import EventoCultural


class EventoCulturalSerializer(serializers.ModelSerializer):
    sitio_nombre = serializers.CharField(source="sitio.nombre", read_only=True)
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