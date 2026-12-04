from django.conf import settings
from django.db import models

from apps.sitios.models import SitioCultural
from core.models import ModeloBase


class Favorito(ModeloBase):
    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="favoritos")
    sitio = models.ForeignKey(SitioCultural, on_delete=models.PROTECT, related_name="favoritos")

    class Meta(ModeloBase.Meta):
        db_table = "favorito"
        verbose_name = "Favorito"
        verbose_name_plural = "Favoritos"
        constraints = [
            # UN USUARIO NO GUARDA DOS VECES EL MISMO SITIO
            models.UniqueConstraint(fields=["usuario", "sitio"], name="favorito_unico"),
        ]

    def __str__(self):
        return f"{self.usuario} -> {self.sitio}"
