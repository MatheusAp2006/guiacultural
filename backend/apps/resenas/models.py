from django.conf import settings
from django.core.validators import MaxLengthValidator, MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Avg, Q

from apps.eventos.models import EventoCultural
from apps.sitios.models import SitioCultural
from core.models import ModeloBase

PUNTUACION_MINIMA = 1
PUNTUACION_MAXIMA = 5
LARGO_MAXIMO_COMENTARIO = 500


class ResenasValidasManager(models.Manager):
    # LAS QUE CUENTAN EN EL PROMEDIO: ACTIVAS Y NO OCULTAS (HU11)
    def get_queryset(self):
        return super().get_queryset().filter(activo=True, oculta=False)


class Resena(ModeloBase):
    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="resenas")
    sitio = models.ForeignKey(
        SitioCultural, on_delete=models.PROTECT, related_name="resenas", null=True, blank=True
    )
    evento = models.ForeignKey(
        EventoCultural, on_delete=models.PROTECT, related_name="resenas", null=True, blank=True
    )
    puntuacion = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(PUNTUACION_MINIMA), MaxValueValidator(PUNTUACION_MAXIMA)]
    )
    comentario = models.TextField(
        blank=True, default="", validators=[MaxLengthValidator(LARGO_MAXIMO_COMENTARIO)]
    )
    oculta = models.BooleanField(default=False)

    validas = ResenasValidasManager()

    class Meta(ModeloBase.Meta):
        db_table = "resena"
        verbose_name = "Reseña"
        verbose_name_plural = "Reseñas"
        constraints = [
            # VA A UN SITIO O A UN EVENTO, NUNCA A LOS DOS NI A NINGUNO
            models.CheckConstraint(
                condition=(Q(sitio__isnull=False) & Q(evento__isnull=True))
                | (Q(sitio__isnull=True) & Q(evento__isnull=False)),
                name="resena_sitio_o_evento",
            ),
            models.CheckConstraint(
                condition=Q(puntuacion__gte=PUNTUACION_MINIMA) & Q(puntuacion__lte=PUNTUACION_MAXIMA),
                name="resena_puntuacion_1_a_5",
            ),
        ]

    def __str__(self):
        return f"{self.usuario} - {self.puntuacion}/5"

    def ocultar(self):
        self.oculta = True
        self.save(update_fields=["oculta", "actualizado_en"])

    def mostrar(self):
        self.oculta = False
        self.save(update_fields=["oculta", "actualizado_en"])

    @classmethod
    def promedio(cls, sitio=None, evento=None):
        # PROMEDIO DE PUNTUACION PARA EL DETALLE DEL SITIO O EVENTO (HU03, HU10)
        filtro = {"sitio": sitio} if sitio is not None else {"evento": evento}
        datos = cls.validas.filter(**filtro).aggregate(promedio=Avg("puntuacion"), total=models.Count("id"))
        promedio = round(float(datos["promedio"]), 2) if datos["promedio"] is not None else None
        return {"promedio": promedio, "total": datos["total"]}
