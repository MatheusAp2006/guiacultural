"""
Pruebas unitarias de eventos culturales (HU05, HU06, HU07).

Criterios cubiertos:
  HU05  creación, edición y borrado lógico de eventos asociados a sitio y categoría
  HU06  consulta pública de eventos activos y detalle
  HU07  filtrado por fecha, tipo, sitio y categoría

Responsable: Isaac Mosquera.
"""
from datetime import date, time

from django.urls import reverse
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

        cls.concierto = EventoCultural.objects.create(
            sitio=cls.auditorio,
            categoria=cls.musica,
            nombre="Concierto Filarmónica de Bogotá",
            tipo="Concierto",
            descripcion="Temporada sinfónica",
            fecha=date(2026, 12, 15),
            hora=time(19, 0),
        )

    def setUp(self):
        self.url = reverse("evento-list")
        self.client.force_authenticate(self.admin)

    def test_crear_evento_cultural(self):
        datos = {
            "sitio": self.auditorio.id,
            "categoria": self.teatro.id,
            "nombre": "Obra de Teatro Clásico",
            "tipo": "Obra teatral",
            "descripcion": "Función especial de fin de año",
            "fecha": "2026-12-20",
            "hora": "20:00:00",
        }
        respuesta = self.client.post(self.url, datos, format="json")
        self.assertEqual(respuesta.status_code, status.HTTP_201_CREATED)
        self.assertEqual(respuesta.data["sitio_nombre"], "Auditorio León de Greiff")

    def test_visitante_no_puede_crear_evento(self):
        self.client.force_authenticate(self.visitante)
        datos = {
            "sitio": self.auditorio.id,
            "categoria": self.musica.id,
            "nombre": "Recital no autorizado",
            "tipo": "Recital",
            "descripcion": "Intento sin permisos",
            "fecha": "2026-12-22",
            "hora": "18:00:00",
        }
        respuesta = self.client.post(self.url, datos, format="json")
        self.assertEqual(respuesta.status_code, status.HTTP_403_FORBIDDEN)

    def test_editar_evento_como_admin(self):
        detail_url = reverse("evento-detail", args=[self.concierto.id])
        respuesta = self.client.patch(
            detail_url, {"tipo": "Concierto Sinfónico"}, format="json"
        )
        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(respuesta.data["tipo"], "Concierto Sinfónico")

    def test_hu06_consulta_publica_solo_eventos_activos(self):
        oculto = EventoCultural.objects.create(
            sitio=self.auditorio,
            categoria=self.musica,
            nombre="Evento Cancelado",
            tipo="Concierto",
            descripcion="No debe verse",
            fecha=date(2026, 12, 18),
            hora=time(17, 0),
        )
        oculto.desactivar()
        self.client.force_authenticate(None)

        respuesta = self.client.get(self.url)
        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        ids = [e["id"] for e in respuesta.data["resultados"]]
        self.assertEqual(ids, [self.concierto.id])

    def test_hu07_filtrar_eventos_por_fecha_y_tipo(self):
        EventoCultural.objects.create(
            sitio=self.auditorio,
            categoria=self.teatro,
            nombre="Festival de Danza",
            tipo="Danza",
            descripcion="Muestra folclórica",
            fecha=date(2026, 12, 25),
            hora=time(16, 0),
        )
        self.client.force_authenticate(None)

        respuesta = self.client.get(
            self.url, {"fecha": "2026-12-15", "tipo": "Concierto"}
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