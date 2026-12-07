"""
Sitios culturales (HU02, HU03, HU04).

    GET     /api/sitios/                 público        sitios activos
    GET     /api/sitios/{id}/            público        detalle de sitio
    POST    /api/sitios/                 administrador  crear
    PATCH   /api/sitios/{id}/            administrador  editar
    DELETE  /api/sitios/{id}/            administrador  desactivar (borrado lógico)
    POST    /api/sitios/{id}/reactivar/  administrador
    GET     /api/sitios/inactivos/       administrador

Responsable: Isaac Mosquera.
"""
from apps.sitios.models import SitioCultural
from apps.sitios.serializers import SitioCulturalSerializer
from core.permissions import AdminEscribeTodosLeen
from core.views import ViewSetBorradoLogico


class SitioCulturalViewSet(ViewSetBorradoLogico):
    queryset = SitioCultural.activos.select_related("categoria").order_by("nombre")
    serializer_class = SitioCulturalSerializer
    permission_classes = [AdminEscribeTodosLeen]
    filterset_fields = ["categoria"]
    search_fields = ["nombre", "descripcion", "direccion"]
    ordering_fields = ["nombre", "costo_entrada", "creado_en"]