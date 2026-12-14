"""
Rutas culturales (HU08, HU09).

    GET     /api/rutas/                 público        rutas activas
    GET     /api/rutas/{id}/            público        ruta con sus sitios en orden
    POST    /api/rutas/                 administrador  crear
    PATCH   /api/rutas/{id}/            administrador  editar
    DELETE  /api/rutas/{id}/            administrador  desactivar (borrado lógico)
    POST    /api/rutas/{id}/reactivar/  administrador
    GET     /api/rutas/inactivos/       administrador

Responsable: Ian Di Filippo.
"""
from apps.rutas.models import RutaCultural
from apps.rutas.serializers import RutaSerializer
from core.permissions import AdminEscribeTodosLeen
from core.views import ViewSetBorradoLogico


class RutaViewSet(ViewSetBorradoLogico):
    queryset = RutaCultural.activos.select_related("categoria").order_by("nombre")
    serializer_class = RutaSerializer
    permission_classes = [AdminEscribeTodosLeen]
    filterset_fields = ["categoria"]
    search_fields = ["nombre", "descripcion"]
    ordering_fields = ["nombre", "creado_en"]
