from rest_framework import serializers

from apps.eventos.models import EventoCultural
from apps.resenas.models import LARGO_MAXIMO_COMENTARIO, PUNTUACION_MAXIMA, PUNTUACION_MINIMA, Resena
from apps.sitios.models import SitioCultural

MENSAJE_PUNTUACION = "La puntuación debe ser un número entero de 1 a 5."


class ResenaSerializer(serializers.ModelSerializer):
    usuario = serializers.CharField(source="usuario.username", read_only=True)
    sitio = serializers.PrimaryKeyRelatedField(
        queryset=SitioCultural.activos.all(),
        required=False,
        allow_null=True,
        error_messages={"does_not_exist": "El sitio no existe o no está activo."},
    )
    evento = serializers.PrimaryKeyRelatedField(
        queryset=EventoCultural.activos.all(),
        required=False,
        allow_null=True,
        error_messages={"does_not_exist": "El evento no existe o no está activo."},
    )
    puntuacion = serializers.IntegerField(
        min_value=PUNTUACION_MINIMA,
        max_value=PUNTUACION_MAXIMA,
        error_messages={"min_value": MENSAJE_PUNTUACION, "max_value": MENSAJE_PUNTUACION, "invalid": MENSAJE_PUNTUACION},
    )
    comentario = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=LARGO_MAXIMO_COMENTARIO,
        error_messages={"max_length": "El comentario no puede superar los 500 caracteres."},
    )
    sitio_nombre = serializers.CharField(source="sitio.nombre", read_only=True, default=None)
    evento_nombre = serializers.CharField(source="evento.nombre", read_only=True, default=None)

    class Meta:
        model = Resena
        fields = (
            "id", "usuario", "sitio", "sitio_nombre", "evento", "evento_nombre",
            "puntuacion", "comentario", "oculta", "creado_en",
        )
        read_only_fields = ("id", "usuario", "oculta", "creado_en")

    def validate(self, datos):
        sitio = datos.get("sitio", getattr(self.instance, "sitio", None))
        evento = datos.get("evento", getattr(self.instance, "evento", None))
        if bool(sitio) == bool(evento):
            raise serializers.ValidationError(
                {"sitio": "La reseña debe asociarse a un sitio o a un evento, solo a uno."}
            )
        return datos
