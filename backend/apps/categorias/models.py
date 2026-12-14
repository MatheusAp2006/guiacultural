from django.db import models
from core.models import ModeloBase
from core.validators import validar_nombre


class Categoria(ModeloBase):
    nombre = models.CharField(max_length=100, unique=True, validators=[validar_nombre])
    descripcion = models.TextField(blank=True, default="")

    class Meta(ModeloBase.Meta):
        db_table = "categoria"
        verbose_name = "Categoría"
        verbose_name_plural = "Categorías"

    def __str__(self):
        return self.nombre