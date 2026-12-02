from django.db import models
from django.db.models import Q

from apps.categorias.models import Categoria
from apps.sitios.models import SitioCultural
from core.models import ModeloBase
from core.validators import validar_nombre


class RutaCultural(ModeloBase):
    categoria = models.ForeignKey(Categoria, on_delete=models.PROTECT, related_name="rutas")
    nombre = models.CharField(max_length=150, validators=[validar_nombre])
    descripcion = models.TextField(blank=True, default="")
    sitios = models.ManyToManyField(SitioCultural, through="RutaSitio", related_name="rutas")

    class Meta(ModeloBase.Meta):
        db_table = "ruta_cultural"
        verbose_name = "Ruta Cultural"
        verbose_name_plural = "Rutas Culturales"

    def __str__(self):
        return self.nombre

    def paradas_visibles(self):
        # SOLO PARADAS ACTIVAS CON SITIO ACTIVO, EN ORDEN (HU09)
        return (
            self.paradas.filter(activo=True, sitio__activo=True)
            .select_related("sitio")
            .order_by("orden")
        )


class RutaSitio(ModeloBase):
    ruta = models.ForeignKey(RutaCultural, on_delete=models.PROTECT, related_name="paradas")
    sitio = models.ForeignKey(SitioCultural, on_delete=models.PROTECT, related_name="paradas")
    orden = models.PositiveIntegerField()

    class Meta(ModeloBase.Meta):
        db_table = "ruta_sitio"
        verbose_name = "Sitio de la ruta"
        verbose_name_plural = "Sitios de la ruta"
        ordering = ["orden"]
        constraints = [
            # UN SITIO NO SE REPITE EN LA MISMA RUTA
            models.UniqueConstraint(fields=["ruta", "sitio"], name="ruta_sitio_unico"),
            # DOS PARADAS ACTIVAS NO COMPARTEN ORDEN
            models.UniqueConstraint(
                fields=["ruta", "orden"], condition=Q(activo=True), name="ruta_orden_unico"
            ),
        ]

    def __str__(self):
        return f"{self.ruta} #{self.orden}: {self.sitio}"
