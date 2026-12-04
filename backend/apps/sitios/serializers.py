from rest_framework import serializers
from apps.sitios.models import SitioCultural


class SitioCulturalSerializer(serializers.ModelSerializer):
    categoria_nombre = serializers.CharField(source="categoria.nombre", read_only=True)

    class Meta:
        model = SitioCultural
        fields = [
            "id",
            "categoria",
            "categoria_nombre",
            "nombre",
            "descripcion",
            "direccion",
            "latitud",
            "longitud",
            "url_web",
            "hora_apertura",
            "hora_cierre",
            "costo_entrada",
            "activo",
            "creado_en",
            "actualizado_en",
        ]
        read_only_fields = ["id", "activo", "creado_en", "actualizado_en"]

    def validate(self, attrs):
        hora_apertura = attrs.get(
            "hora_apertura", getattr(self.instance, "hora_apertura", None)
        )
        hora_cierre = attrs.get(
            "hora_cierre", getattr(self.instance, "hora_cierre", None)
        )
        if hora_apertura and hora_cierre and hora_cierre <= hora_apertura:
            raise serializers.ValidationError(
                {"hora_cierre": "La hora de cierre debe ser posterior a la hora de apertura."}
            )
        return attrs