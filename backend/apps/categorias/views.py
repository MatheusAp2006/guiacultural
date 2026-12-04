"""
Categorías culturales (HU01).

    GET     /api/categorias/                 público        categorías activas
    GET     /api/categorias/{id}/            público        detalle de categoría
    POST    /api/categorias/                 administrador  crear
    PATCH   /api/categorias/{id}/            administrador  editar
    DELETE  /api/categorias/{id}/            administrador  desactivar (borrado lógico)
    POST    /api/categorias/{id}/reactivar/  administrador
    GET     /api/categorias/inactivos/       administrador

Responsable: Isaac Mosquera.
"""
from apps.categorias.models import Categoria
from apps.categorias.serializers import CategoriaSerializer
from core.permissions import AdminEscribeTodosLeen
from core.views import ViewSetBorradoLogico


class CategoriaViewSet(ViewSetBorradoLogico):
    queryset = Categoria.activos.all().order_by("nombre")
    serializer_class = CategoriaSerializer
    permission_classes = [AdminEscribeTodosLeen]
    search_fields = ["nombre", "descripcion"]
    ordering_fields = ["nombre", "creado_en"]