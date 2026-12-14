"""
Pruebas unitarias de favoritos (HU12).

Criterios de aceptación cubiertos:
  HU12  requiere sesión
        no se guarda dos veces el mismo sitio (CP11)
        quitar es borrado lógico y volver a guardar reactiva el registro
        la lista muestra solo sitios activos y solo los del usuario

Responsable: Ian Di Filippo.
"""
from datetime import time

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.categorias.models import Categoria
from apps.favoritos.models import Favorito
from apps.sitios.models import SitioCultural
from apps.usuarios.models import Usuario

CLAVE = "Cultura2026!"


class FavoritosTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.ana = Usuario.objects.create_user("ana_favoritos", "ana@favoritos.co", CLAVE)
        cls.luis = Usuario.objects.create_user("luis_favoritos", "luis@favoritos.co", CLAVE)
        historia = Categoria.objects.create(nombre="Historia")
        cls.sitio = SitioCultural.objects.create(
            categoria=historia, nombre="Pueblito Paisa", descripcion="Réplica de un pueblo antioqueño",
            direccion="Cerro Nutibara", latitud="6.236300", longitud="-75.579700",
            hora_apertura=time(7), hora_cierre=time(22),
        )

    def setUp(self):
        self.url = reverse("favorito-list")
        self.client.force_authenticate(self.ana)

    def guardar(self):
        return self.client.post(self.url, {"sitio": self.sitio.id}, format="json")

    def test_guardar_sitio_en_favoritos(self):
        respuesta = self.guardar()

        self.assertEqual(respuesta.status_code, status.HTTP_201_CREATED)
        listado = self.client.get(self.url)
        self.assertEqual(listado.data["resultados"][0]["sitio_detalle"]["nombre"], "Pueblito Paisa")

    def test_cp11_mismo_sitio_dos_veces_no_se_duplica(self):
        self.guardar()

        respuesta = self.guardar()

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("sitio", respuesta.data["errores"])
        self.assertEqual(Favorito.objects.count(), 1)

    def test_quitar_es_borrado_logico(self):
        favorito_id = self.guardar().data["id"]

        respuesta = self.client.delete(reverse("favorito-detail", args=[favorito_id]))

        self.assertEqual(respuesta.status_code, status.HTTP_204_NO_CONTENT)
        self.assertTrue(Favorito.objects.filter(pk=favorito_id, activo=False).exists())
        self.assertEqual(self.client.get(self.url).data["conteo"], 0)

    def test_volver_a_guardar_reactiva_el_mismo_registro(self):
        favorito_id = self.guardar().data["id"]
        self.client.delete(reverse("favorito-detail", args=[favorito_id]))

        respuesta = self.guardar()

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(respuesta.data["id"], favorito_id)
        self.assertEqual(Favorito.objects.count(), 1)

    def test_lista_solo_sitios_activos(self):
        self.guardar()
        self.sitio.desactivar()

        self.assertEqual(self.client.get(self.url).data["conteo"], 0)

    def test_cada_usuario_ve_solo_sus_favoritos(self):
        self.guardar()
        self.client.force_authenticate(self.luis)

        self.assertEqual(self.client.get(self.url).data["conteo"], 0)

    def test_no_se_puede_quitar_favorito_ajeno(self):
        favorito_id = self.guardar().data["id"]
        self.client.force_authenticate(self.luis)

        respuesta = self.client.delete(reverse("favorito-detail", args=[favorito_id]))

        self.assertEqual(respuesta.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Favorito.objects.get(pk=favorito_id).activo)

    def test_sin_sesion_responde_401(self):
        self.client.force_authenticate(None)

        self.assertEqual(self.guardar().status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get(self.url).status_code, status.HTTP_401_UNAUTHORIZED)
