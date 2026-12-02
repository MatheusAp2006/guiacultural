"""
Favoritos del visitante (HU12).

    GET     /api/favoritos/       con sesión  mis favoritos de sitios activos
    POST    /api/favoritos/       con sesión  guardar un sitio {"sitio": ID}
    DELETE  /api/favoritos/{id}/  dueño       quitar (borrado lógico)

Responsable: Ian Di Filippo.
"""
from django.db import IntegrityError, transaction
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from apps.favoritos.models import Favorito
from apps.favoritos.serializers import FavoritoSerializer
from core.permissions import EsPropietarioOAdmin
from core.views import ViewSetBorradoLogico

MENSAJE_DUPLICADO = "Este sitio ya está en tus favoritos."


class FavoritoViewSet(ViewSetBorradoLogico):
    queryset = Favorito.activos.select_related("sitio", "sitio__categoria")
    serializer_class = FavoritoSerializer
    permission_classes = [EsPropietarioOAdmin]
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        if self.action in ("reactivar", "inactivos"):
            return super().get_queryset()
        # CADA USUARIO VE SOLO LOS SUYOS Y SOLO DE SITIOS ACTIVOS
        return super().get_queryset().filter(usuario=self.request.user, sitio__activo=True)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        sitio = serializer.validated_data["sitio"]

        existente = Favorito.objects.filter(usuario=request.user, sitio=sitio).first()
        if existente and existente.activo:
            raise ValidationError({"sitio": [MENSAJE_DUPLICADO]})
        if existente:
            # VOLVER A GUARDAR REACTIVA EL MISMO REGISTRO (HU12)
            existente.reactivar()
            return Response(self.get_serializer(existente).data, status=status.HTTP_200_OK)

        try:
            with transaction.atomic():
                favorito = Favorito.objects.create(usuario=request.user, sitio=sitio)
        except IntegrityError:
            # DOS PETICIONES AL TIEMPO: LA RESTRICCION UNICA EVITA EL DUPLICADO
            raise ValidationError({"sitio": [MENSAJE_DUPLICADO]}) from None
        return Response(self.get_serializer(favorito).data, status=status.HTTP_201_CREATED)
