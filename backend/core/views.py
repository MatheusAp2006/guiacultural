"""
Vista base con borrado lógico (requisito 2.2).

Los seis CRUD del proyecto heredan de ViewSetBorradoLogico. Así el borrado
lógico se implementa una sola vez y funciona igual en todos los módulos.

Uso:

    from core.views import ViewSetBorradoLogico
    from core.permissions import AdminEscribeTodosLeen

    class CategoriaViewSet(ViewSetBorradoLogico):
        queryset = Categoria.activos.all()     # <- .activos, no .objects
        serializer_class = CategoriaSerializer
        permission_classes = [AdminEscribeTodosLeen]

Responsable: Matheus Aponte.
"""
from django.shortcuts import get_object_or_404
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from core.permissions import SoloAdministrador

# Acciones que gestionan registros desactivados: solo para administradores.
ACCIONES_SOLO_ADMINISTRADOR = ("reactivar", "inactivos")


class ViewSetBorradoLogico(viewsets.ModelViewSet):
    """
    CRUD completo donde DELETE desactiva el registro en lugar de borrarlo.

    El queryset de la vista debe usar el manager `activos`, para que los
    registros desactivados no aparezcan en listados ni en el detalle.
    """

    def get_permissions(self):
        """
        DRF llama a este método antes de ejecutar cualquier acción.

        Las acciones sobre registros desactivados exigen administrador
        SIEMPRE, sin importar los permisos que defina la vista hija ni cómo
        se conecte la vista a las URLs. Se definió aquí, y no en el
        decorador @action, porque el decorador solo se aplica cuando la vista
        se registra con un router, y la seguridad no puede depender de eso.
        """
        if self.action in ACCIONES_SOLO_ADMINISTRADOR:
            return [SoloAdministrador()]
        return super().get_permissions()

    def perform_destroy(self, instancia):
        # ModelViewSet llama a perform_destroy dentro de DELETE. Por defecto
        # ejecuta instancia.delete(), que borra la fila. Lo reemplazamos.
        # La respuesta sigue siendo 204 No Content, el estándar para DELETE.
        instancia.desactivar()

    def _modelo(self):
        """El modelo de la vista, obtenido de su queryset."""
        return self.get_queryset().model

    @action(detail=True, methods=["post"])
    def reactivar(self, request, pk=None):
        """
        POST /recurso/{id}/reactivar/  - solo administradores

        Usa `objects` y no `activos`: el registro que se quiere reactivar
        está inactivo, así que `activos` no lo encontraría.
        """
        registro = get_object_or_404(self._modelo().objects, pk=pk)
        registro.reactivar()
        return Response(self.get_serializer(registro).data)

    @action(detail=False, methods=["get"])
    def inactivos(self, request):
        """
        GET /recurso/inactivos/  - solo administradores

        Lista los registros desactivados. Demuestra que el borrado lógico
        conserva los datos (caso de prueba CP07).
        """
        consulta = self._modelo().objects.filter(activo=False)
        pagina = self.paginate_queryset(consulta)
        serializador = self.get_serializer(pagina, many=True)
        return self.get_paginated_response(serializador.data)