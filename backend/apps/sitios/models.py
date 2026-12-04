from django.core.validators import MinValueValidator
from django.db import models
from core.models import ModeloBase
from core.validators import (
    VALIDADORES_LATITUD,
    VALIDADORES_LONGITUD,
    validar_nombre,
    validar_url,
)
from apps.categorias.models import Categoria


class SitioCultural(ModeloBase):
    categoria = models.ForeignKey(
        Categoria, on_delete=models.PROTECT, related_name="sitios"
    )
    nombre = models.CharField(max_length=150, validators=[validar_nombre])
    descripcion = models.TextField()
    direccion = models.CharField(max_length=255)
    latitud = models.DecimalField(
        max_digits=9, decimal_places=6, validators=VALIDADORES_LATITUD
    )
    longitud = models.DecimalField(
        max_digits=9, decimal_places=6, validators=VALIDADORES_LONGITUD
    )
    url_web = models.CharField(
        max_length=255, blank=True, default="", validators=[validar_url]
    )
    hora_apertura = models.TimeField()
    hora_cierre = models.TimeField()
    costo_entrada = models.DecimalField(
        max_digits=10, decimal_places=2, default=0, validators=[MinValueValidator(0)]
    )

    class Meta(ModeloBase.Meta):
        db_table = "sitio_cultural"
        verbose_name = "Sitio Cultural"
        verbose_name_plural = "Sitios Culturales"

    def __str__(self):
        return self.nombre