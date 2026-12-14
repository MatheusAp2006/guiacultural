"""
Reseñas y puntuaciones (HU10, HU11).

    GET     /api/resenas/?sitio=ID            público        reseñas visibles de un sitio
    GET     /api/resenas/?evento=ID           público        reseñas visibles de un evento
    GET     /api/resenas/?mias=true           con sesión     mis reseñas
    GET     /api/resenas/promedio/?sitio=ID   público        promedio y total de reseñas
    POST    /api/resenas/                     con sesión     reseñar un sitio o un evento
    PATCH   /api/resenas/{id}/                dueño          editar
    DELETE  /api/resenas/{id}/                dueño          eliminar (borrado lógico)
    POST    /api/resenas/{id}/ocultar/        administrador  ocultar una reseña inapropiada
    POST    /api/resenas/{id}/mostrar/        administrador  volver a mostrarla

Responsable: Ian Di Filippo.
"""
from django.shortcuts import get_object_or_404
from rest_framework import serializers
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.resenas.models import Resena
from apps.resenas.serializers import ResenaSerializer
from core.permissions import EsPropietarioOAdmin, SoloAdministrador, es_administrador
from core.views import ViewSetBorradoLogico

ACCIONES_PUBLICAS = ("list", "retrieve", "promedio")
ACCIONES_MODERACION = ("ocultar", "mostrar")


class EsDuenoDeLaResena(EsPropietarioOAdmin):
    # HU11: SOLO EL DUENO EDITA O ELIMINA. EL ADMIN MODERA CON OCULTAR, NO EDITA TEXTOS AJENOS
    message = "Solo puedes modificar tus propias reseñas."

    def has_object_permission(self, request, view, obj):
        return obj.usuario_id == request.user.id


class ResenaViewSet(ViewSetBorradoLogico):
    queryset = Resena.activos.select_related("usuario", "sitio", "evento")
    serializer_class = ResenaSerializer
    filterset_fields = ["sitio", "evento", "puntuacion"]
    ordering_fields = ["creado_en", "puntuacion"]

    def get_permissions(self):
        if self.action in ACCIONES_PUBLICAS:
            return [AllowAny()]
        if self.action in ACCIONES_MODERACION:
            return [SoloAdministrador()]
        if self.action == "create":
            # SIN SESION RESPONDE 401 Y EL FRONTEND LLEVA AL LOGIN (CP12)
            return [IsAuthenticated()]
        if self.action in ("update", "partial_update", "destroy"):
            return [EsDuenoDeLaResena()]
        return super().get_permissions()

    def get_queryset(self):
        consulta = super().get_queryset()
        usuario = self.request.user
        if self.request.query_params.get("mias") == "true" and usuario.is_authenticated:
            return consulta.filter(usuario=usuario)
        if es_administrador(usuario) and self.request.query_params.get("incluir_ocultas") == "true":
            return consulta
        # LAS OCULTAS NO SE MUESTRAN AL PUBLICO
        return consulta.filter(oculta=False)

    def perform_create(self, serializer):
        serializer.save(usuario=self.request.user)

    def _resena_para_moderar(self, pk):
        return get_object_or_404(Resena.activos, pk=pk)

    @action(detail=True, methods=["post"])
    def ocultar(self, request, pk=None):
        resena = self._resena_para_moderar(pk)
        resena.ocultar()
        return Response(self.get_serializer(resena).data)

    @action(detail=True, methods=["post"])
    def mostrar(self, request, pk=None):
        resena = self._resena_para_moderar(pk)
        resena.mostrar()
        return Response(self.get_serializer(resena).data)

    @action(detail=False, methods=["get"])
    def promedio(self, request):
        sitio = request.query_params.get("sitio")
        evento = request.query_params.get("evento")
        if bool(sitio) == bool(evento):
            raise serializers.ValidationError({"sitio": "Indica ?sitio=ID o ?evento=ID."})
        if sitio:
            return Response({"sitio": int(sitio), **Resena.promedio(sitio=sitio)})
        return Response({"evento": int(evento), **Resena.promedio(evento=evento)})
