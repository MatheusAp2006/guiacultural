from rest_framework import serializers

from apps.categorias.models import Categoria
from apps.resenas.models import Resena
from apps.sitios.models import SitioCultural


class SitioCulturalSerializer(serializers.ModelSerializer):
    categoria = serializers.PrimaryKeyRelatedField(queryset=Categoria.activos.all())
    categoria_nombre = serializers.CharField(source="categoria.nombre", read_only=True)
    calificacion = serializers.SerializerMethodField()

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
            "calificacion",
            "activo",
            "creado_en",
            "actualizado_en",
        ]
        read_only_fields = ["id", "activo", "creado_en", "actualizado_en"]

    def get_calificacion(self, obj):
        return Resena.promedio(sitio=obj)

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