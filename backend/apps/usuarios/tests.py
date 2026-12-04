"""
Pruebas unitarias de usuarios y autenticación (HU13).

Usan self.client, que envía peticiones reales a las URLs de la API: pasan
por las rutas, los permisos, los serializers y el manejador de errores, igual
que una petición del frontend.

Cubren el requisito 5.1 y los criterios de aceptación de HU13:
  - El correo y el usuario son únicos.
  - Solo el administrador accede a la gestión.
  - Un visitante sin sesión recibe 401 (el frontend lo lleva al login).

"""
import jwt
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.usuarios.models import Rol, Usuario

CLAVE_VALIDA = "Cultura2026!"

DATOS_REGISTRO = {
    "username": "ana.gomez",
    "email": "ana@correo.com",
    "first_name": "Ana",
    "last_name": "Gómez",
    "password": CLAVE_VALIDA,
    "password2": CLAVE_VALIDA,
}


class RegistroTests(APITestCase):
    """POST /api/auth/registro/"""

    def setUp(self):
        self.url = reverse("usuarios:registro")

    def test_registro_valido_crea_un_visitante(self):
        """HU13: el registro público crea la cuenta con rol VISITANTE."""
        respuesta = self.client.post(self.url, DATOS_REGISTRO, format="json")

        self.assertEqual(respuesta.status_code, status.HTTP_201_CREATED)
        self.assertEqual(respuesta.data["rol"], Rol.VISITANTE)
        self.assertTrue(Usuario.objects.filter(username="ana.gomez").exists())

    def test_la_contrasena_se_guarda_hasheada_y_no_se_devuelve(self):
        """La contraseña nunca se guarda en texto plano ni aparece en la respuesta."""
        respuesta = self.client.post(self.url, DATOS_REGISTRO, format="json")

        usuario = Usuario.objects.get(username="ana.gomez")
        self.assertNotEqual(usuario.password, CLAVE_VALIDA)
        self.assertTrue(usuario.check_password(CLAVE_VALIDA))
        self.assertNotIn("password", respuesta.data)

    def test_no_se_puede_registrar_como_administrador(self):
        """
        Seguridad: enviar rol=ADMIN en el registro no da privilegios.
        Si esta prueba fallara, cualquiera podría gestionar el catálogo.
        """
        datos = {**DATOS_REGISTRO, "rol": Rol.ADMINISTRADOR}

        self.client.post(self.url, datos, format="json")

        usuario = Usuario.objects.get(username="ana.gomez")
        self.assertEqual(usuario.rol, Rol.VISITANTE)
        self.assertFalse(usuario.es_administrador)

    def test_correo_repetido_se_rechaza(self):
        """HU13: el correo es único."""
        self.client.post(self.url, DATOS_REGISTRO, format="json")
        datos = {**DATOS_REGISTRO, "username": "otra.ana"}

        respuesta = self.client.post(self.url, datos, format="json")

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", respuesta.data["errores"])
        self.assertEqual(Usuario.objects.count(), 1)

    def test_usuario_repetido_se_rechaza(self):
        """HU13: el nombre de usuario es único."""
        self.client.post(self.url, DATOS_REGISTRO, format="json")
        datos = {**DATOS_REGISTRO, "email": "otra@correo.com"}

        respuesta = self.client.post(self.url, datos, format="json")

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", respuesta.data["errores"])

    def test_contrasena_debil_se_rechaza(self):
        """Los validadores de contraseña de Django se aplican al registro."""
        datos = {**DATOS_REGISTRO, "password": "123456", "password2": "123456"}

        respuesta = self.client.post(self.url, datos, format="json")

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", respuesta.data["errores"])

    def test_contrasenas_distintas_se_rechazan(self):
        """password y password2 deben coincidir."""
        datos = {**DATOS_REGISTRO, "password2": "OtraClave2026!"}

        respuesta = self.client.post(self.url, datos, format="json")

        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password2", respuesta.data["errores"])

    def test_los_errores_tienen_el_formato_uniforme(self):
        """Todo error de la API trae exito, codigo, mensaje y errores."""
        respuesta = self.client.post(self.url, {}, format="json")

        self.assertEqual(
            set(respuesta.data.keys()), {"exito", "codigo", "mensaje", "errores"}
        )
        self.assertFalse(respuesta.data["exito"])
        self.assertEqual(respuesta.data["codigo"], 400)


class LoginTests(APITestCase):
    """POST /api/auth/login/"""

    @classmethod
    def setUpTestData(cls):
        cls.visitante = Usuario.objects.create_user(
            username="visitante", email="visitante@correo.com",
            password=CLAVE_VALIDA, rol=Rol.VISITANTE,
        )

    def setUp(self):
        self.url = reverse("usuarios:login")

    def test_login_valido_devuelve_tokens_y_usuario(self):
        """Requisito 2.2: el login entrega access, refresh y los datos del usuario."""
        respuesta = self.client.post(
            self.url, {"username": "visitante", "password": CLAVE_VALIDA}, format="json"
        )

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertIn("access", respuesta.data)
        self.assertIn("refresh", respuesta.data)
        self.assertEqual(respuesta.data["usuario"]["username"], "visitante")

    def test_el_token_lleva_el_rol(self):
        """El frontend lee el rol del token para decidir qué menú mostrar."""
        respuesta = self.client.post(
            self.url, {"username": "visitante", "password": CLAVE_VALIDA}, format="json"
        )

        contenido = jwt.decode(respuesta.data["access"], options={"verify_signature": False})
        self.assertEqual(contenido["rol"], Rol.VISITANTE)
        self.assertEqual(contenido["username"], "visitante")

    def test_contrasena_incorrecta_devuelve_401(self):
        respuesta = self.client.post(
            self.url, {"username": "visitante", "password": "incorrecta"}, format="json"
        )

        self.assertEqual(respuesta.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertNotIn("access", respuesta.data)

    def test_usuario_desactivado_no_puede_iniciar_sesion(self):
        """
        Borrado lógico del usuario: is_active=False impide el acceso, pero la
        cuenta sigue existiendo en la base de datos.
        """
        self.visitante.is_active = False
        self.visitante.save(update_fields=["is_active"])

        respuesta = self.client.post(
            self.url, {"username": "visitante", "password": CLAVE_VALIDA}, format="json"
        )

        self.assertEqual(respuesta.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertTrue(Usuario.objects.filter(username="visitante").exists())


class PerfilYPermisosTests(APITestCase):
    """GET/PATCH /api/auth/yo/  y  GET /api/auth/usuarios/"""

    @classmethod
    def setUpTestData(cls):
        cls.admin = Usuario.objects.create_user(
            username="admin", email="admin@correo.com",
            password=CLAVE_VALIDA, rol=Rol.ADMINISTRADOR,
        )
        cls.visitante = Usuario.objects.create_user(
            username="visitante", email="visitante@correo.com",
            password=CLAVE_VALIDA, rol=Rol.VISITANTE,
        )

    def setUp(self):
        self.url_perfil = reverse("usuarios:perfil")
        self.url_lista = reverse("usuarios:lista-usuarios")

    def test_perfil_sin_sesion_devuelve_401(self):
        """
        HU13 / CP12: un visitante sin sesión recibe 401. La redirección al
        login la hace el frontend al recibir este código.
        """
        respuesta = self.client.get(self.url_perfil)

        self.assertEqual(respuesta.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_perfil_con_sesion_devuelve_el_usuario_del_token(self):
        self.client.force_authenticate(user=self.visitante)

        respuesta = self.client.get(self.url_perfil)

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(respuesta.data["username"], "visitante")

    def test_el_visitante_no_puede_cambiarse_el_rol(self):
        """Seguridad: el rol es de solo lectura en el perfil."""
        self.client.force_authenticate(user=self.visitante)

        self.client.patch(
            self.url_perfil, {"first_name": "Ana", "rol": Rol.ADMINISTRADOR}, format="json"
        )

        self.visitante.refresh_from_db()
        self.assertEqual(self.visitante.first_name, "Ana")
        self.assertEqual(self.visitante.rol, Rol.VISITANTE)

    def test_el_visitante_no_ve_el_listado_de_usuarios(self):
        """HU13: solo el administrador accede a la gestión."""
        self.client.force_authenticate(user=self.visitante)

        respuesta = self.client.get(self.url_lista)

        self.assertEqual(respuesta.status_code, status.HTTP_403_FORBIDDEN)

    def test_el_administrador_ve_el_listado_paginado(self):
        """El listado tiene el formato de paginación que usarán todos los módulos."""
        self.client.force_authenticate(user=self.admin)

        respuesta = self.client.get(self.url_lista)

        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(respuesta.data["conteo"], 2)
        self.assertIn("resultados", respuesta.data)

    def test_superusuario_queda_como_administrador(self):
        """createsuperuser produce una cuenta con rol ADMIN."""
        superusuario = Usuario.objects.create_superuser(
            username="root", email="root@correo.com", password=CLAVE_VALIDA
        )

        self.assertEqual(superusuario.rol, Rol.ADMINISTRADOR)
        self.assertTrue(superusuario.es_administrador)