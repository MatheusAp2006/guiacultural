from django.db import transaction
from rest_framework import serializers

from apps.categorias.models import Categoria
from apps.rutas.models import RutaCultural, RutaSitio
from apps.sitios.models import SitioCultural

MINIMO_SITIOS = 2


class ParadaEntradaSerializer(serializers.Serializer):
    sitio = serializers.IntegerField()
    orden = serializers.IntegerField(min_value=1)


class ParadaSalidaSerializer(serializers.ModelSerializer):
    sitio = serializers.IntegerField(source="sitio.id")
    nombre = serializers.CharField(source="sitio.nombre")
    direccion = serializers.CharField(source="sitio.direccion")
    hora_apertura = serializers.TimeField(source="sitio.hora_apertura")
    hora_cierre = serializers.TimeField(source="sitio.hora_cierre")
    costo_entrada = serializers.DecimalField(source="sitio.costo_entrada", max_digits=10, decimal_places=2)
    latitud = serializers.DecimalField(source="sitio.latitud", max_digits=9, decimal_places=6)
    longitud = serializers.DecimalField(source="sitio.longitud", max_digits=9, decimal_places=6)

    class Meta:
        model = RutaSitio
        fields = (
            "orden", "sitio", "nombre", "direccion", "hora_apertura",
            "hora_cierre", "costo_entrada", "latitud", "longitud",
        )


class RutaSerializer(serializers.ModelSerializer):
    categoria = serializers.PrimaryKeyRelatedField(
        queryset=Categoria.activos.all(),
        error_messages={"does_not_exist": "La categoría no existe o no está activa."},
    )
    categoria_nombre = serializers.CharField(source="categoria.nombre", read_only=True)
    sitios = ParadaEntradaSerializer(many=True, write_only=True)
    paradas = serializers.SerializerMethodField()
    costo_total = serializers.SerializerMethodField()

    class Meta:
        model = RutaCultural
        fields = (
            "id", "nombre", "descripcion", "categoria", "categoria_nombre",
            "sitios", "paradas", "costo_total", "activo",
        )
        read_only_fields = ("id", "activo")

    def get_paradas(self, ruta):
        return ParadaSalidaSerializer(ruta.paradas_visibles(), many=True).data

    def get_costo_total(self, ruta):
        total = sum(p.sitio.costo_entrada for p in ruta.paradas_visibles())
        return f"{total:.2f}"

    def validate_sitios(self, paradas):
        # REGLAS DE HU08: MINIMO 2 SITIOS ACTIVOS, SIN REPETIR, ORDEN 1..N
        if len(paradas) < MINIMO_SITIOS:
            raise serializers.ValidationError("La ruta debe tener mínimo dos sitios activos.")

        ids = [p["sitio"] for p in paradas]
        if len(ids) != len(set(ids)):
            raise serializers.ValidationError("Un sitio no puede repetirse dentro de la misma ruta.")

        ordenes = sorted(p["orden"] for p in paradas)
        if ordenes != list(range(1, len(paradas) + 1)):
            raise serializers.ValidationError(
                "El orden de los sitios debe ser consecutivo empezando en 1."
            )

        activos = set(SitioCultural.activos.filter(id__in=ids).values_list("id", flat=True))
        faltantes = [i for i in ids if i not in activos]
        if faltantes:
            raise serializers.ValidationError(
                f"Estos sitios no existen o no están activos: {faltantes}."
            )
        return sorted(paradas, key=lambda p: p["orden"])

    def guardar_paradas(self, ruta, paradas):
        # PRIMERO SE DESACTIVAN TODAS Y LUEGO SE REACTIVAN LAS QUE LLEGAN (NO HAY BORRADO FISICO)
        ruta.paradas.update(activo=False)
        for parada in paradas:
            RutaSitio.objects.update_or_create(
                ruta=ruta,
                sitio_id=parada["sitio"],
                defaults={"orden": parada["orden"], "activo": True},
            )

    @transaction.atomic
    def create(self, datos):
        paradas = datos.pop("sitios")
        ruta = RutaCultural.objects.create(**datos)
        self.guardar_paradas(ruta, paradas)
        return ruta

    @transaction.atomic
    def update(self, ruta, datos):
        paradas = datos.pop("sitios", None)
        ruta = super().update(ruta, datos)
        if paradas is not None:
            self.guardar_paradas(ruta, paradas)
        return ruta
