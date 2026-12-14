"""
Pruebas unitarias de rutas culturales (HU08, HU09).

Criterios de aceptación cubiertos:
  HU08  nombre, categoría y mínimo dos sitios activos (CP09)
        un sitio no se repite en la misma ruta
        el orden es consecutivo
        se puede editar y desactivar (borrado lógico)
  HU09  solo rutas activas, con sus sitios activos en orden (CP08)

Responsable: Ian Di Filippo.
"""
from datetime import time

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.categorias.models import Categoria
from apps.rutas.models import RutaCultural, RutaSitio
from apps.sitios.models import SitioCultural
from apps.usuarios.models import Rol, Usuario

CLAVE = "Cultura2026!"


def crear_sitio(categoria, nombre):
    return SitioCultural.objects.create(
        categoria=categoria,
        nombre=nombre,
        descripcion=f"Descripción de {nombre}",
        direccion="Cl. 52 #52-43",
        latitud="6.252400",
        longitud="-75.568700",
        hora_apertura=time(9),
        hora_cierre=time(17),
        costo_entrada=10000,
    )


class RutasTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = Usuario.objects.create_user("admin_rutas", "admin@rutas.co", CLAVE, rol=Rol.ADMINISTRADOR)
        cls.visitante = Usuario.objects.create_user("visitante_rutas", "visita@rutas.co", CLAVE)
        cls.historia = Categoria.objects.create(nombre="Historia")
        cls.museo = crear_sitio(cls.historia, "Museo de Antioquia")
        cls.plaza = crear_sitio(cls.historia, "Plaza Botero")
        cls.palacio = crear_sitio(cls.historia, "Palacio de la Cultura")

    def setUp(self):
        self.url = reverse("ruta-list")
        self.client.force_authenticate(self.admin)

    def datos(self, sitios, **cambios):
        datos = {"nombre": "Centro histórico", "categoria": self.historia.id, "sitios": sitios}
        datos.update(cambios)
        return datos

    def crear(self, sitios, **cambios):
        return self.client.post(self.url, self.datos(sitios, **cambios), format="json")

    # --- HU08 ----------------------------------------------------------------

    def test_crear_ruta_con_dos_sitios_en_orden(self):
        respuesta = self.crear([{"sitio": self.plaza.id, "orden": 2}, {"sitio": self.museo.id, "orden": 1}])

        self.assertEqual(respuesta.status_code, status.HTTP_201_CREATED)
        nombres = [p["nombre"] for p in respuesta.data["paradas"]]
        self.assertEqual(nombres, ["Museo de Antioquia", "Plaza Botero"])

    def test_cp09_ruta_con_un_solo_sitio_se_rechaza(self):
        respuesta = self.crear([{"sitio": self.museo.id, "orden": 1}])

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("mínimo dos sitios", str(respuesta.data["errores"]["sitios"]))
        self.assertFalse(RutaCultural.objects.exists())

    def test_sitio_repetido_se_rechaza(self):
        respuesta = self.crear([{"sitio": self.museo.id, "orden": 1}, {"sitio": self.museo.id, "orden": 2}])

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("repetirse", str(respuesta.data["errores"]["sitios"]))

    def test_orden_no_consecutivo_se_rechaza(self):
        respuesta = self.crear([{"sitio": self.museo.id, "orden": 1}, {"sitio": self.plaza.id, "orden": 3}])

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("consecutivo", str(respuesta.data["errores"]["sitios"]))

    def test_sitio_inactivo_no_cuenta(self):
        self.plaza.desactivar()

        respuesta = self.crear([{"sitio": self.museo.id, "orden": 1}, {"sitio": self.plaza.id, "orden": 2}])

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)

    def test_nombre_y_categoria_son_obligatorios(self):
        sitios = [{"sitio": self.museo.id, "orden": 1}, {"sitio": self.plaza.id, "orden": 2}]

        respuesta = self.client.post(self.url, {"sitios": sitios}, format="json")

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("nombre", respuesta.data["errores"])
        self.assertIn("categoria", respuesta.data["errores"])

    def test_visitante_no_puede_crear_rutas(self):
        self.client.force_authenticate(self.visitante)

        respuesta = self.crear([{"sitio": self.museo.id, "orden": 1}, {"sitio": self.plaza.id, "orden": 2}])

        self.assertEqual(respuesta.status_code, status.HTTP_403_FORBIDDEN)

    def test_editar_reordena_sin_borrar_paradas(self):
        ruta = self.crear([{"sitio": self.museo.id, "orden": 1}, {"sitio": self.plaza.id, "orden": 2}]).data
        url = reverse("ruta-detail", args=[ruta["id"]])

        respuesta = self.client.patch(
            url, {"sitios": [{"sitio": self.palacio.id, "orden": 1}, {"sitio": self.museo.id, "orden": 2}]}, format="json"
        )

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual([p["nombre"] for p in respuesta.data["paradas"]], ["Palacio de la Cultura", "Museo de Antioquia"])
        # LA PARADA QUE SALIO SIGUE EN LA BASE DE DATOS, INACTIVA
        self.assertTrue(RutaSitio.objects.filter(sitio=self.plaza, activo=False).exists())

    def test_desactivar_ruta_es_borrado_logico(self):
        ruta = self.crear([{"sitio": self.museo.id, "orden": 1}, {"sitio": self.plaza.id, "orden": 2}]).data

        respuesta = self.client.delete(reverse("ruta-detail", args=[ruta["id"]]))

        self.assertEqual(respuesta.status_code, status.HTTP_204_NO_CONTENT)
        self.assertTrue(RutaCultural.objects.filter(pk=ruta["id"], activo=False).exists())

    # --- HU09 ----------------------------------------------------------------

    def test_visitante_sin_sesion_consulta_rutas_activas(self):
        activa = self.crear([{"sitio": self.museo.id, "orden": 1}, {"sitio": self.plaza.id, "orden": 2}]).data
        inactiva = self.crear(
            [{"sitio": self.museo.id, "orden": 1}, {"sitio": self.plaza.id, "orden": 2}], nombre="Ruta vieja"
        ).data
        RutaCultural.objects.get(pk=inactiva["id"]).desactivar()
        self.client.force_authenticate(None)

        respuesta = self.client.get(self.url)

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual([r["id"] for r in respuesta.data["resultados"]], [activa["id"]])

    def test_detalle_muestra_sitios_en_orden_con_horario_y_costo(self):
        ruta = self.crear([{"sitio": self.palacio.id, "orden": 2}, {"sitio": self.museo.id, "orden": 1}]).data
        self.client.force_authenticate(None)

        respuesta = self.client.get(reverse("ruta-detail", args=[ruta["id"]]))

        primera = respuesta.data["paradas"][0]
        self.assertEqual([p["orden"] for p in respuesta.data["paradas"]], [1, 2])
        self.assertEqual(primera["nombre"], "Museo de Antioquia")
        for campo in ("direccion", "hora_apertura", "hora_cierre", "costo_entrada"):
            self.assertIn(campo, primera)
        self.assertEqual(respuesta.data["costo_total"], "20000.00")

    def test_cp08_sitio_desactivado_sale_de_la_ruta(self):
        ruta = self.crear(
            [
                {"sitio": self.museo.id, "orden": 1},
                {"sitio": self.plaza.id, "orden": 2},
                {"sitio": self.palacio.id, "orden": 3},
            ]
        ).data
        self.plaza.desactivar()

        respuesta = self.client.get(reverse("ruta-detail", args=[ruta["id"]]))

        self.assertEqual(
            [p["nombre"] for p in respuesta.data["paradas"]], ["Museo de Antioquia", "Palacio de la Cultura"]
        )
