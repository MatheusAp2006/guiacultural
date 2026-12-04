from django.db import models


class ActivosManager(models.Manager):
    """Devuelve únicamente los registros activos."""

    def get_queryset(self):
        return super().get_queryset().filter(activo=True)