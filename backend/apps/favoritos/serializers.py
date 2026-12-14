from rest_framework import serializers

from apps.favoritos.models import Favorito
from apps.sitios.models import SitioCultural


class SitioFavoritoSerializer(serializers.ModelSerializer):
    categoria_nombre = serializers.CharField(source="categoria.nombre", read_only=True)

    class Meta:
        model = SitioCultural
        fields = ("id", "nombre", "categoria_nombre", "direccion", "hora_apertura", "hora_cierre", "costo_entrada")


class FavoritoSerializer(serializers.ModelSerializer):
    sitio = serializers.PrimaryKeyRelatedField(
        queryset=SitioCultural.activos.all(),
        error_messages={"does_not_exist": "El sitio no existe o no está activo."},
    )
    sitio_detalle = SitioFavoritoSerializer(source="sitio", read_only=True)

    class Meta:
        model = Favorito
        fields = ("id", "sitio", "sitio_detalle", "creado_en")
        read_only_fields = ("id", "creado_en")
