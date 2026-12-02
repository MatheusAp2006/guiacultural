"""
Pruebas unitarias de reseñas (HU10, HU11).

Criterios de aceptación cubiertos:
  HU10  requiere sesión (CP12)
        puntuación entera de 1 a 5 (CP10) y comentario de máximo 500 caracteres
        se asocia a un sitio o a un evento, solo a uno
        el promedio se actualiza
  HU11  un visitante solo modifica sus propias reseñas
        eliminar u ocultar es borrado lógico y deja de contar en el promedio

Responsable: Ian Di Filippo.
"""
from datetime import date, time, timedelta

from django.db import IntegrityError, transaction
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.categorias.models import Categoria
from apps.eventos.models import EventoCultural
from apps.resenas.models import Resena
from apps.sitios.models import SitioCultural
from apps.usuarios.models import Rol, Usuario

CLAVE = "Cultura2026!"


class ResenasTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = Usuario.objects.create_user("admin_resenas", "admin@resenas.co", CLAVE, rol=Rol.ADMINISTRADOR)
        cls.ana = Usuario.objects.create_user("ana_resenas", "ana@resenas.co", CLAVE)
        cls.luis = Usuario.objects.create_user("luis_resenas", "luis@resenas.co", CLAVE)
        arte = Categoria.objects.create(nombre="Arte")
        cls.sitio = SitioCultural.objects.create(
            categoria=arte, nombre="Museo de Antioquia", descripcion="Museo",
            direccion="Cl. 52 #52-43", latitud="6.252400", longitud="-75.568700",
            hora_apertura=time(9), hora_cierre=time(17),
        )
        cls.evento = EventoCultural.objects.create(
            sitio=cls.sitio, categoria=arte, nombre="Concierto andino", tipo="Concierto",
            descripcion="Música andina", fecha=date.today() + timedelta(days=5), hora=time(18),
        )

    def setUp(self):
        self.url = reverse("resena-list")

    def resenar(self, usuario=None, **datos):
        if usuario:
            self.client.force_authenticate(usuario)
        return self.client.post(self.url, datos, format="json")

    def promedio_sitio(self):
        respuesta = self.client.get(reverse("resena-promedio"), {"sitio": self.sitio.id})
        return respuesta.data["promedio"]

    # --- HU10 ----------------------------------------------------------------

    def test_cp12_resenar_sin_sesion_responde_401(self):
        respuesta = self.resenar(sitio=self.sitio.id, puntuacion=5)

        self.assertEqual(respuesta.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(Resena.objects.exists())

    def test_visitante_resena_un_sitio(self):
        respuesta = self.resenar(self.ana, sitio=self.sitio.id, puntuacion=4, comentario="Muy recomendado")

        self.assertEqual(respuesta.status_code, status.HTTP_201_CREATED)
        self.assertEqual(respuesta.data["usuario"], "ana_resenas")
        self.assertEqual(respuesta.data["sitio_nombre"], "Museo de Antioquia")

    def test_visitante_resena_un_evento(self):
        respuesta = self.resenar(self.ana, evento=self.evento.id, puntuacion=5)

        self.assertEqual(respuesta.status_code, status.HTTP_201_CREATED)

    def test_cp10_puntuacion_fuera_de_rango_se_rechaza(self):
        for puntuacion in (0, 6):
            respuesta = self.resenar(self.ana, sitio=self.sitio.id, puntuacion=puntuacion)

            self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
            self.assertIn("puntuacion", respuesta.data["errores"])
        self.assertFalse(Resena.objects.exists())

    def test_comentario_de_mas_de_500_caracteres_se_rechaza(self):
        respuesta = self.resenar(self.ana, sitio=self.sitio.id, puntuacion=3, comentario="x" * 501)

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("comentario", respuesta.data["errores"])

    def test_sitio_y_evento_a_la_vez_se_rechaza(self):
        respuesta = self.resenar(self.ana, sitio=self.sitio.id, evento=self.evento.id, puntuacion=3)

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)

    def test_sin_sitio_ni_evento_se_rechaza(self):
        respuesta = self.resenar(self.ana, puntuacion=3)

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)

    def test_base_de_datos_impide_sitio_y_evento_a_la_vez(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            Resena.objects.create(usuario=self.ana, sitio=self.sitio, evento=self.evento, puntuacion=3)

    def test_sitio_inactivo_no_se_puede_resenar(self):
        self.sitio.desactivar()

        respuesta = self.resenar(self.ana, sitio=self.sitio.id, puntuacion=3)

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)

    def test_promedio_se_actualiza(self):
        self.resenar(self.ana, sitio=self.sitio.id, puntuacion=5)
        self.resenar(self.luis, sitio=self.sitio.id, puntuacion=2)
        self.client.force_authenticate(None)

        respuesta = self.client.get(reverse("resena-promedio"), {"sitio": self.sitio.id})

        self.assertEqual(respuesta.data["promedio"], 3.5)
        self.assertEqual(respuesta.data["total"], 2)

    # --- HU11 ----------------------------------------------------------------

    def test_dueno_edita_su_resena(self):
        resena = Resena.objects.create(usuario=self.ana, sitio=self.sitio, puntuacion=3)
        self.client.force_authenticate(self.ana)

        respuesta = self.client.patch(reverse("resena-detail", args=[resena.id]), {"puntuacion": 5}, format="json")

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(respuesta.data["puntuacion"], 5)

    def test_visitante_no_edita_resenas_ajenas(self):
        resena = Resena.objects.create(usuario=self.ana, sitio=self.sitio, puntuacion=3)
        self.client.force_authenticate(self.luis)

        respuesta = self.client.patch(reverse("resena-detail", args=[resena.id]), {"puntuacion": 1}, format="json")

        self.assertEqual(respuesta.status_code, status.HTTP_403_FORBIDDEN)
        resena.refresh_from_db()
        self.assertEqual(resena.puntuacion, 3)

    def test_eliminar_es_logico_y_deja_de_contar_en_el_promedio(self):
        mala = Resena.objects.create(usuario=self.ana, sitio=self.sitio, puntuacion=1)
        Resena.objects.create(usuario=self.luis, sitio=self.sitio, puntuacion=5)
        self.client.force_authenticate(self.ana)

        respuesta = self.client.delete(reverse("resena-detail", args=[mala.id]))

        self.assertEqual(respuesta.status_code, status.HTTP_204_NO_CONTENT)
        self.assertTrue(Resena.objects.filter(pk=mala.pk, activo=False).exists())
        self.assertEqual(self.promedio_sitio(), 5.0)

    def test_admin_oculta_una_resena_y_deja_de_contar(self):
        resena = Resena.objects.create(usuario=self.ana, sitio=self.sitio, puntuacion=1, comentario="Inapropiado")
        self.client.force_authenticate(self.admin)

        respuesta = self.client.post(reverse("resena-ocultar", args=[resena.id]))

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.client.force_authenticate(None)
        listado = self.client.get(self.url, {"sitio": self.sitio.id})
        self.assertEqual(listado.data["conteo"], 0)
        self.assertIsNone(self.promedio_sitio())

    def test_visitante_no_puede_ocultar(self):
        resena = Resena.objects.create(usuario=self.ana, sitio=self.sitio, puntuacion=1)
        self.client.force_authenticate(self.luis)

        respuesta = self.client.post(reverse("resena-ocultar", args=[resena.id]))

        self.assertEqual(respuesta.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_vuelve_a_mostrar_una_resena(self):
        resena = Resena.objects.create(usuario=self.ana, sitio=self.sitio, puntuacion=4, oculta=True)
        self.client.force_authenticate(self.admin)

        self.client.post(reverse("resena-mostrar", args=[resena.id]))

        self.assertEqual(self.promedio_sitio(), 4.0)
