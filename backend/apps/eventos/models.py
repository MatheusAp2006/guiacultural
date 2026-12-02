from django.db import models
from core.models import ModeloBase
from core.validators import validar_nombre
from apps.categorias.models import Categoria
from apps.sitios.models import SitioCultural


class EventoCultural(ModeloBase):
    sitio = models.ForeignKey(
        SitioCultural, on_delete=models.PROTECT, related_name="eventos"
    )
    categoria = models.ForeignKey(
        Categoria, on_delete=models.PROTECT, related_name="eventos"
    )
    nombre = models.CharField(max_length=150, validators=[validar_nombre])
    tipo = models.CharField(max_length=80)
    descripcion = models.TextField()
    fecha = models.DateField()
    hora = models.TimeField()

    class Meta(ModeloBase.Meta):
        db_table = "evento_cultural"
        verbose_name = "Evento Cultural"
        verbose_name_plural = "Eventos Culturales"

    def __str__(self):
        return f"{self.nombre} ({self.fecha})"