"""
Pruebas unitarias de sitios culturales (HU02, HU03, HU04).

Criterios cubiertos:
  HU02  registro y edición de sitios, latitud/longitud (CP01, CP02), URL (CP03),
        rechazo de categoría inactiva
  HU03  consulta pública de sitios activos y detalle con promedio de reseñas
  HU04  búsqueda por nombre/dirección y filtro por categoría
  CP07  borrado lógico conserva el registro en inactivos

Responsable: Isaac Mosquera.
"""
from datetime import time

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.categorias.models import Categoria
from apps.resenas.models import Resena
from apps.sitios.models import SitioCultural
from apps.usuarios.models import Rol, Usuario

CLAVE = "Cultura2026!"


class SitiosTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = Usuario.objects.create_user(
            "admin_sitios", "admin@sitios.co", CLAVE, rol=Rol.ADMINISTRADOR
        )
        cls.visitante = Usuario.objects.create_user(
            "visitante_sitios", "visita@sitios.co", CLAVE
        )
        cls.museos = Categoria.objects.create(nombre="Museos")
        cls.bibliotecas = Categoria.objects.create(nombre="Bibliotecas")

        cls.museo_oro = SitioCultural.objects.create(
            categoria=cls.museos,
            nombre="Museo del Oro",
            descripcion="Colección de orfebrería prehispánica",
            direccion="Cra. 6 #15-88",
            latitud="4.601875",
            longitud="-74.071968",
            url_web="https://www.banrepcultural.org",
            hora_apertura=time(9, 0),
            hora_cierre=time(17, 0),
            costo_entrada=5000,
        )

    def setUp(self):
        self.url = reverse("sitio-list")
        self.client.force_authenticate(self.admin)

    def datos_validos(self, **cambios):
        datos = {
            "categoria": self.bibliotecas.id,
            "nombre": "Biblioteca Virgilio Barco",
            "descripcion": "Biblioteca pública diseñada por Rogelio Salmona",
            "direccion": "Av. Cra. 60 #57-60",
            "latitud": "4.656241",
            "longitud": "-74.088570",
            "url_web": "https://www.biblored.gov.co",
            "hora_apertura": "08:00:00",
            "hora_cierre": "18:00:00",
            "costo_entrada": "0.00",
        }
        datos.update(cambios)
        return datos

    def test_crear_sitio_cultural_valido(self):
        respuesta = self.client.post(self.url, self.datos_validos(), format="json")
        self.assertEqual(respuesta.status_code, status.HTTP_201_CREATED)
        self.assertEqual(respuesta.data["categoria_nombre"], "Bibliotecas")

    def test_crear_sitio_con_categoria_inactiva_se_rechaza(self):
        self.bibliotecas.desactivar()
        respuesta = self.client.post(self.url, self.datos_validos(), format="json")
        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("categoria", respuesta.data["errores"])

    def test_cp01_latitud_fuera_de_rango_se_rechaza(self):
        respuesta = self.client.post(
            self.url, self.datos_validos(latitud="95.123456"), format="json"
        )
        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("latitud", respuesta.data["errores"])

    def test_cp02_longitud_formato_invalido_se_rechaza(self):
        respuesta = self.client.post(
            self.url, self.datos_validos(longitud="-74.1234567"), format="json"
        )
        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("longitud", respuesta.data["errores"])

    def test_cp03_url_sin_esquema_http_se_rechaza(self):
        respuesta = self.client.post(
            self.url, self.datos_validos(url_web="www.biblored.gov.co"), format="json"
        )
        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("url_web", respuesta.data["errores"])

    def test_hora_cierre_anterior_a_apertura_se_rechaza(self):
        respuesta = self.client.post(
            self.url,
            self.datos_validos(hora_apertura="18:00:00", hora_cierre="08:00:00"),
            format="json",
        )
        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("hora_cierre", respuesta.data["errores"])

    def test_visitante_no_puede_crear_ni_editar_sitios(self):
        self.client.force_authenticate(self.visitante)
        resp_post = self.client.post(self.url, self.datos_validos(), format="json")
        self.assertEqual(resp_post.status_code, status.HTTP_403_FORBIDDEN)

        resp_patch = self.client.patch(
            reverse("sitio-detail", args=[self.museo_oro.id]),
            {"nombre": "Nombre hackeado"},
            format="json",
        )
        self.assertEqual(resp_patch.status_code, status.HTTP_403_FORBIDDEN)

    def test_hu03_detalle_sitio_incluye_calificacion_de_resenas(self):
        Resena.objects.create(
            usuario=self.visitante,
            sitio=self.museo_oro,
            puntuacion=5,
            comentario="Excelente museo",
        )
        self.client.force_authenticate(None)

        respuesta = self.client.get(reverse("sitio-detail", args=[self.museo_oro.id]))
        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertIn("calificacion", respuesta.data)
        self.assertEqual(respuesta.data["calificacion"]["total"], 1)
        self.assertEqual(float(respuesta.data["calificacion"]["promedio"]), 5.0)

    def test_hu03_y_hu04_consulta_publica_y_filtro_categoria(self):
        SitioCultural.objects.create(**{
            **self.datos_validos(),
            "categoria": self.bibliotecas,
        })
        self.client.force_authenticate(None)

        respuesta = self.client.get(self.url, {"categoria": self.museos.id})
        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        resultados = respuesta.data["resultados"]
        self.assertEqual(len(resultados), 1)
        self.assertEqual(resultados[0]["nombre"], "Museo del Oro")

    def test_cp07_borrado_logico_oculta_sitio_y_lo_lista_en_inactivos(self):
        self.client.delete(reverse("sitio-detail", args=[self.museo_oro.id]))

        self.client.force_authenticate(None)
        resp_publica = self.client.get(self.url)
        self.assertEqual(resp_publica.data["resultados"], [])

        self.client.force_authenticate(self.admin)
        resp_inactivos = self.client.get(reverse("sitio-inactivos"))
        self.assertEqual(resp_inactivos.status_code, status.HTTP_200_OK)
        self.assertEqual(resp_inactivos.data["resultados"][0]["id"], self.museo_oro.id)