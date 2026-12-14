from django.db import models

from core.managers import ActivosManager


class ModeloBase(models.Model):
    """
    Campos y comportamiento comunes a las seis entidades del sistema.

    - activo:          bandera del borrado lógico
    - creado_en:       fecha de creación, automática
    - actualizado_en:  fecha de la última modificación, automática
    """

    activo = models.BooleanField(
        "activo",
        default=True,
        # Casi todas las consultas filtran por activo; el índice las acelera.
        db_index=True,
        help_text="Falso significa borrado lógico: el registro se conserva pero no se lista.",
    )
    creado_en = models.DateTimeField("creado en", auto_now_add=True)
    actualizado_en = models.DateTimeField("actualizado en", auto_now=True)

    # El PRIMER manager declarado es el que Django usa por defecto en el
    # admin y en las relaciones. Por eso `objects`, que ve todo, va primero.
    objects = models.Manager()
    activos = ActivosManager()

    class Meta:
        # abstract = True: Django NO crea una tabla para ModeloBase.
        # Sus campos se copian en la tabla de cada modelo que lo herede.
        abstract = True
        ordering = ["-creado_en"]

    def desactivar(self):
        """Borrado lógico: marca el registro como inactivo sin eliminarlo."""
        self.activo = False
        # update_fields guarda solo esas columnas, no el registro completo.
        self.save(update_fields=["activo", "actualizado_en"])

    def reactivar(self):
        """Vuelve a activar un registro. Lo necesita HU12 (favoritos)."""
        self.activo = True
        self.save(update_fields=["activo", "actualizado_en"])