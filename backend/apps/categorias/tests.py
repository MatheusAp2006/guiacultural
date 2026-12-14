"""
Pruebas unitarias de categorías culturales (HU01).

Responsable: Isaac Mosquera.
"""
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.categorias.models import Categoria
from apps.usuarios.models import Rol, Usuario

CLAVE = "Cultura2026!"


class CategoriasTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = Usuario.objects.create_user(
            "admin_cat", "admin@cat.co", CLAVE, rol=Rol.ADMINISTRADOR
        )
        cls.visitante = Usuario.objects.create_user(
            "visitante_cat", "visita@cat.co", CLAVE
        )
        cls.museos = Categoria.objects.create(
            nombre="Museos", descripcion="Espacios expositivos"
        )

    def setUp(self):
        self.url = reverse("categoria-list")
        self.client.force_authenticate(self.admin)

    def test_crear_categoria_como_admin(self):
        respuesta = self.client.post(
            self.url,
            {"nombre": "Teatros", "descripcion": "Artes escénicas"},
            format="json",
        )
        self.assertEqual(respuesta.status_code, status.HTTP_201_CREATED)
        self.assertEqual(respuesta.data["nombre"], "Teatros")

    def test_nombre_categoria_corto_se_rechaza(self):
        respuesta = self.client.post(self.url, {"nombre": "Ab"}, format="json")
        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("nombre", respuesta.data["errores"])

    def test_visitante_no_puede_crear_categoria(self):
        self.client.force_authenticate(self.visitante)
        respuesta = self.client.post(
            self.url, {"nombre": "Parques"}, format="json"
        )
        self.assertEqual(respuesta.status_code, status.HTTP_403_FORBIDDEN)

    def test_consulta_publica_solo_lista_categorias_activas(self):
        inactiva = Categoria.objects.create(nombre="Galerías")
        inactiva.desactivar()
        self.client.force_authenticate(None)

        respuesta = self.client.get(self.url)
        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        ids = [c["id"] for c in respuesta.data["resultados"]]
        self.assertEqual(ids, [self.museos.id])

    def test_cp07_desactivar_y_reactivar_categoria(self):
        detail_url = reverse("categoria-detail", args=[self.museos.id])
        respuesta_del = self.client.delete(detail_url)
        self.assertEqual(respuesta_del.status_code, status.HTTP_204_NO_CONTENT)
        self.assertTrue(
            Categoria.objects.filter(pk=self.museos.id, activo=False).exists()
        )

        reactivar_url = reverse("categoria-reactivar", args=[self.museos.id])
        respuesta_act = self.client.post(reactivar_url)
        self.assertEqual(respuesta_act.status_code, status.HTTP_200_OK)
        self.assertTrue(
            Categoria.objects.filter(pk=self.museos.id, activo=True).exists()
        )