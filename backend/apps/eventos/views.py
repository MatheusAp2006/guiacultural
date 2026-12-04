"""
Eventos culturales (HU05, HU06, HU07).

    GET     /api/eventos/                 público        eventos activos
    GET     /api/eventos/{id}/            público        detalle de evento
    POST    /api/eventos/                 administrador  crear
    PATCH   /api/eventos/{id}/            administrador  editar
    DELETE  /api/eventos/{id}/            administrador  desactivar (borrado lógico)
    POST    /api/eventos/{id}/reactivar/  administrador
    GET     /api/eventos/inactivos/       administrador

Responsable: Isaac Mosquera.
"""
from apps.eventos.models import EventoCultural
from apps.eventos.serializers import EventoCulturalSerializer
from core.permissions import AdminEscribeTodosLeen
from core.views import ViewSetBorradoLogico


class EventoCulturalViewSet(ViewSetBorradoLogico):
    queryset = EventoCultural.activos.select_related("sitio", "categoria").order_by(
        "fecha", "hora"
    )
    serializer_class = EventoCulturalSerializer
    permission_classes = [AdminEscribeTodosLeen]
    filterset_fields = ["categoria", "sitio", "fecha", "tipo"]
    search_fields = ["nombre", "descripcion", "tipo"]
    ordering_fields = ["fecha", "hora", "nombre", "creado_en"]