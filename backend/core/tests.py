"""
Pruebas unitarias del núcleo: borrado lógico y validadores.

Cubren el requisito 2.2 (borrado lógico, validaciones con regex) y suman al
requisito 5.1 (mínimo 12 pruebas unitarias de backend).

Usan un modelo temporal que hereda de ModeloBase. Su tabla se crea al
empezar estas pruebas y se elimina al terminar, en la base de datos de
pruebas. La base de datos de desarrollo no se toca.

"""
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import connection, models
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.test import APIRequestFactory, APITestCase, force_authenticate

from apps.usuarios.models import Rol, Usuario
from core.models import ModeloBase
from core.validators import VALIDADORES_LATITUD, validar_nombre, validar_url
from core.views import ViewSetBorradoLogico


# ---------------------------------------------------------------------------
# Modelo, serializer y vista temporales, solo para estas pruebas
# ---------------------------------------------------------------------------
class ModeloPrueba(ModeloBase):
    nombre = models.CharField(max_length=50)

    class Meta(ModeloBase.Meta):
        app_label = "core"
        db_table = "prueba_borrado_logico"


class ModeloPruebaSerializer(serializers.ModelSerializer):
    class Meta:
        model = ModeloPrueba
        fields = ("id", "nombre", "activo")


class ModeloPruebaViewSet(ViewSetBorradoLogico):
    queryset = ModeloPrueba.activos.all()
    serializer_class = ModeloPruebaSerializer
    # Permisos abiertos para probar solo el borrado lógico. Las acciones
    # reactivar e inactivos conservan su propio permiso SoloAdministrador.
    permission_classes = [AllowAny]


# ---------------------------------------------------------------------------
# Pruebas del modelo base
# ---------------------------------------------------------------------------
class BorradoLogicoTests(APITestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        # Crea la tabla temporal en la base de datos de pruebas.
        with connection.schema_editor() as editor:
            editor.create_model(ModeloPrueba)

    @classmethod
    def tearDownClass(cls):
        with connection.schema_editor() as editor:
            editor.delete_model(ModeloPrueba)
        super().tearDownClass()

    @classmethod
    def setUpTestData(cls):
        cls.admin = Usuario.objects.create_user(
            username="admin_prueba", email="admin@prueba.com",
            password="ClaveSegura2026!", rol=Rol.ADMINISTRADOR,
        )
        cls.visitante = Usuario.objects.create_user(
            username="visitante_prueba", email="visitante@prueba.com",
            password="ClaveSegura2026!", rol=Rol.VISITANTE,
        )

    def setUp(self):
        self.fabrica = APIRequestFactory()

    # --- Modelo ------------------------------------------------------------

    def test_registro_nuevo_nace_activo(self):
        """Todo registro empieza con activo=True."""
        registro = ModeloPrueba.objects.create(nombre="Arte")

        self.assertTrue(registro.activo)

    def test_desactivar_no_elimina_la_fila(self):
        """Requisito 2.2: desactivar marca activo=False y la fila sigue existiendo."""
        registro = ModeloPrueba.objects.create(nombre="Arte")

        registro.desactivar()

        registro.refresh_from_db()
        self.assertFalse(registro.activo)
        self.assertTrue(ModeloPrueba.objects.filter(pk=registro.pk).exists())

    def test_manager_activos_esconde_los_desactivados(self):
        """Un registro desactivado no aparece en Modelo.activos."""
        activo = ModeloPrueba.objects.create(nombre="Historia")
        inactivo = ModeloPrueba.objects.create(nombre="Arte")
        inactivo.desactivar()

        ids = list(ModeloPrueba.activos.values_list("pk", flat=True))

        self.assertIn(activo.pk, ids)
        self.assertNotIn(inactivo.pk, ids)

    def test_reactivar_vuelve_a_mostrar_el_registro(self):
        """HU12: un registro desactivado puede reactivarse."""
        registro = ModeloPrueba.objects.create(nombre="Arte")
        registro.desactivar()

        registro.reactivar()

        self.assertEqual(ModeloPrueba.activos.count(), 1)

    # --- Vista base --------------------------------------------------------

    def test_delete_desactiva_y_conserva_el_registro(self):
        """
        CP07: DELETE responde 204, el registro queda con activo=False y
        sigue en la base de datos.
        """
        registro = ModeloPrueba.objects.create(nombre="Arte")
        peticion = self.fabrica.delete(f"/prueba/{registro.pk}/")
        vista = ModeloPruebaViewSet.as_view({"delete": "destroy"})

        respuesta = vista(peticion, pk=registro.pk)

        self.assertEqual(respuesta.status_code, status.HTTP_204_NO_CONTENT)
        registro.refresh_from_db()
        self.assertFalse(registro.activo)

    def test_listado_no_muestra_desactivados(self):
        """CP07: un registro desactivado no aparece en el listado de la API."""
        ModeloPrueba.objects.create(nombre="Historia")
        ModeloPrueba.objects.create(nombre="Arte").desactivar()
        vista = ModeloPruebaViewSet.as_view({"get": "list"})

        respuesta = vista(self.fabrica.get("/prueba/"))

        nombres = [r["nombre"] for r in respuesta.data["resultados"]]
        self.assertEqual(nombres, ["Historia"])

    def test_admin_puede_reactivar(self):
        """El administrador reactiva un registro desactivado."""
        registro = ModeloPrueba.objects.create(nombre="Arte")
        registro.desactivar()
        peticion = self.fabrica.post(f"/prueba/{registro.pk}/reactivar/")
        force_authenticate(peticion, user=self.admin)
        vista = ModeloPruebaViewSet.as_view({"post": "reactivar"})

        respuesta = vista(peticion, pk=registro.pk)

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertTrue(respuesta.data["activo"])

    def test_visitante_no_puede_reactivar(self):
        """HU13: solo el administrador reactiva registros."""
        registro = ModeloPrueba.objects.create(nombre="Arte")
        registro.desactivar()
        peticion = self.fabrica.post(f"/prueba/{registro.pk}/reactivar/")
        force_authenticate(peticion, user=self.visitante)
        vista = ModeloPruebaViewSet.as_view({"post": "reactivar"})

        respuesta = vista(peticion, pk=registro.pk)

        self.assertEqual(respuesta.status_code, status.HTTP_403_FORBIDDEN)
        registro.refresh_from_db()
        self.assertFalse(registro.activo)


# ---------------------------------------------------------------------------
# Pruebas de los validadores
# ---------------------------------------------------------------------------
class ValidadoresTests(APITestCase):
    def test_nombre_acepta_tildes_y_enie(self):
        """
        Los nombres de sitios en español llevan tildes y ñ. Esta prueba se
        ejecuta desde el archivo, sin pasar por PowerShell, así que confirma
        lo que la prueba manual no pudo comprobar.
        """
        validar_nombre("Gastronomía Niña")  # no debe lanzar error

    def test_url_sin_protocolo_se_rechaza(self):
        """CP03: 'www sitio-cultural' no es una URL válida."""
        with self.assertRaises(ValidationError):
            validar_url("www sitio-cultural")

    def test_latitud_fuera_de_rango_se_rechaza(self):
        """CP02: una latitud de 95.123 está fuera del rango -90 a 90."""
        with self.assertRaises(ValidationError):
            for validador in VALIDADORES_LATITUD:
                validador(Decimal("95.123"))