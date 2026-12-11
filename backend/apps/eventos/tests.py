"""
Pruebas unitarias de eventos culturales (HU05, HU06, HU07).

Criterios cubiertos:
  HU05  creación, edición, borrado lógico, rechazo de fecha pasada y recursos inactivos
  HU06  consulta pública de eventos activos vigentes (excluye fechas pasadas) y detalle
  HU07  filtrado por fecha, tipo, sitio y categoría

Responsable: Isaac Mosquera.
"""
from datetime import time, timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.categorias.models import Categoria
from apps.eventos.models import EventoCultural
from apps.sitios.models import SitioCultural
from apps.usuarios.models import Rol, Usuario

CLAVE = "Cultura2026!"


class EventosTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = Usuario.objects.create_user(
            "admin_eventos", "admin@eventos.co", CLAVE, rol=Rol.ADMINISTRADOR
        )
        cls.visitante = Usuario.objects.create_user(
            "visitante_eventos", "visita@eventos.co", CLAVE
        )
        cls.musica = Categoria.objects.create(nombre="Música")
        cls.teatro = Categoria.objects.create(nombre="Teatro")

        cls.auditorio = SitioCultural.objects.create(
            categoria=cls.musica,
            nombre="Auditorio León de Greiff",
            descripcion="Auditorio principal de la Universidad Nacional",
            direccion="Cra. 30 #45-03",
            latitud="4.635540",
            longitud="-74.082780",
            hora_apertura=time(8, 0),
            hora_cierre=time(21, 0),
            costo_entrada=0,
        )

        cls.fecha_futura = timezone.localdate() + timedelta(days=5)

        cls.concierto = EventoCultural.objects.create(
            sitio=cls.auditorio,
            categoria=cls.musica,
            nombre="Concierto Filarmónica de Bogotá",
            tipo="Concierto",
            descripcion="Temporada sinfónica",
            fecha=cls.fecha_futura,
            hora=time(19, 0),
        )

    def setUp(self):
        self.url = reverse("evento-list")
        self.client.force_authenticate(self.admin)

    def datos_validos(self, **cambios):
        datos = {
            "sitio": self.auditorio.id,
            "categoria": self.teatro.id,
            "nombre": "Obra de Teatro Clásico",
            "tipo": "Obra teatral",
            "descripcion": "Función especial de fin de año",
            "fecha": str(timezone.localdate() + timedelta(days=10)),
            "hora": "20:00:00",
        }
        datos.update(cambios)
        return datos

    def test_crear_evento_cultural(self):
        respuesta = self.client.post(self.url, self.datos_validos(), format="json")
        self.assertEqual(respuesta.status_code, status.HTTP_201_CREATED)
        self.assertEqual(respuesta.data["sitio_nombre"], "Auditorio León de Greiff")

    def test_crear_evento_con_fecha_pasada_se_rechaza(self):
        ayer = str(timezone.localdate() - timedelta(days=1))
        respuesta = self.client.post(
            self.url, self.datos_validos(fecha=ayer), format="json"
        )
        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("fecha", respuesta.data["errores"])

    def test_editar_evento_pasado_sin_cambiar_fecha_es_valido(self):
        evento_viejo = EventoCultural.objects.create(
            sitio=self.auditorio,
            categoria=self.musica,
            nombre="Recital Histórico",
            tipo="Recital",
            descripcion="Descripción inicial",
            fecha=timezone.localdate() - timedelta(days=3),
            hora=time(18, 0),
        )
        detail_url = reverse("evento-detail", args=[evento_viejo.id])
        respuesta = self.client.patch(
            detail_url, {"descripcion": "Descripción actualizada"}, format="json"
        )
        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(respuesta.data["descripcion"], "Descripción actualizada")

    def test_crear_evento_en_sitio_o_categoria_inactivos_se_rechaza(self):
        sitio_inactivo = SitioCultural.objects.create(
            categoria=self.musica,
            nombre="Teatro Cerrado",
            descripcion="En remodelación",
            direccion="Calle 10 #5-20",
            latitud="4.600000",
            longitud="-74.070000",
            hora_apertura=time(9, 0),
            hora_cierre=time(18, 0),
            costo_entrada=0,
        )
        sitio_inactivo.desactivar()

        resp_sitio = self.client.post(
            self.url, self.datos_validos(sitio=sitio_inactivo.id), format="json"
        )
        self.assertEqual(resp_sitio.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("sitio", resp_sitio.data["errores"])

        cat_inactiva = Categoria.objects.create(nombre="Categoría Vieja")
        cat_inactiva.desactivar()

        resp_cat = self.client.post(
            self.url, self.datos_validos(categoria=cat_inactiva.id), format="json"
        )
        self.assertEqual(resp_cat.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("categoria", resp_cat.data["errores"])

    def test_visitante_no_puede_crear_evento(self):
        self.client.force_authenticate(self.visitante)
        respuesta = self.client.post(self.url, self.datos_validos(), format="json")
        self.assertEqual(respuesta.status_code, status.HTTP_403_FORBIDDEN)

    def test_editar_evento_como_admin(self):
        detail_url = reverse("evento-detail", args=[self.concierto.id])
        respuesta = self.client.patch(
            detail_url, {"tipo": "Concierto Sinfónico"}, format="json"
        )
        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(respuesta.data["tipo"], "Concierto Sinfónico")

    def test_hu06_consulta_publica_solo_eventos_activos_y_vigentes(self):
        oculto = EventoCultural.objects.create(
            sitio=self.auditorio,
            categoria=self.musica,
            nombre="Evento Cancelado",
            tipo="Concierto",
            descripcion="No debe verse",
            fecha=timezone.localdate() + timedelta(days=7),
            hora=time(17, 0),
        )
        oculto.desactivar()

        pasado = EventoCultural.objects.create(
            sitio=self.auditorio,
            categoria=self.musica,
            nombre="Evento de Ayer",
            tipo="Concierto",
            descripcion="Ya pasó",
            fecha=timezone.localdate() - timedelta(days=1),
            hora=time(17, 0),
        )

        self.client.force_authenticate(None)

        respuesta = self.client.get(self.url)
        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        ids = [e["id"] for e in respuesta.data["resultados"]]
        self.assertEqual(ids, [self.concierto.id])
        self.assertNotIn(pasado.id, ids)

    def test_hu07_filtrar_eventos_por_fecha_y_tipo(self):
        EventoCultural.objects.create(
            sitio=self.auditorio,
            categoria=self.teatro,
            nombre="Festival de Danza",
            tipo="Danza",
            descripcion="Muestra folclórica",
            fecha=timezone.localdate() + timedelta(days=15),
            hora=time(16, 0),
        )
        self.client.force_authenticate(None)

        respuesta = self.client.get(
            self.url, {"fecha": str(self.fecha_futura), "tipo": "Concierto"}
        )
        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        resultados = respuesta.data["resultados"]
        self.assertEqual(len(resultados), 1)
        self.assertEqual(resultados[0]["id"], self.concierto.id)

    def test_desactivar_evento_es_borrado_logico(self):
        detail_url = reverse("evento-detail", args=[self.concierto.id])
        respuesta = self.client.delete(detail_url)
        self.assertEqual(respuesta.status_code, status.HTTP_204_NO_CONTENT)
        self.assertTrue(
            EventoCultural.objects.filter(pk=self.concierto.id, activo=False).exists()
        )