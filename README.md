# GuíaCultural — Rutas y Puntos de Interés

Aplicación web que reúne sitios culturales, eventos y rutas temáticas de la ciudad,
para que residentes y turistas planeen sus visitas, califiquen experiencias y guarden
sus lugares favoritos.

Proyecto final de la asignatura **Pruebas de Software**.

## Equipo

| Integrante | Responsabilidad | Historias de usuario |
|---|---|---|
| Matheus Aponte | Líder técnico: repositorio, configuración, núcleo, autenticación e integración | HU13 |
| Isaac Mosquera Morales | Backend: categorías, sitios y eventos | HU01 – HU07 |
| Ian Di Filippo Espeleta | Backend: rutas, reseñas y favoritos | HU08 – HU12 |
| Diego Alejandro Gonzalez Vela | Frontend e integración con la API | Consumo de todas |

## Tecnologías

- **Backend:** Python 3.12 o superior, Django 5.2, Django REST Framework, SimpleJWT
- **Base de datos:** PostgreSQL 16 en Docker
- **Frontend:** React, Vite, Tailwind CSS
- **Pruebas:** Django APITestCase, Postman, Cypress, K6, SonarQube

---

## Instalación del backend

Los comandos son para **PowerShell** en Windows. Necesitas Git, Python 3.12 o
superior y Docker Desktop.

### 1. Clonar y entrar a tu rama

```powershell
git clone https://github.com/MatheusAp2006/guiacultural.git
cd guiacultural
git switch develop
git pull
git switch TU_NOMBRE
git merge develop
```

Trabaja siempre en tu rama. Nunca directamente en `develop` ni en `main`.

### 2. Crear el archivo `.env`

En la raíz del repositorio:

```powershell
Copy-Item .env.example .env
```

Genera una clave secreta y pégala en `.env`, en `SECRET_KEY`:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(50))"
```

> Usa este comando y no otro generador: las claves con el símbolo `$` causan
> errores en Docker Compose.

**`.env` nunca se sube a GitHub.** Ya está en `.gitignore`.

### 3. Revisar el puerto de PostgreSQL

Si tienes PostgreSQL instalado en Windows, el puerto 5432 está ocupado y Django se
conectará a esa instalación en lugar de a Docker. Comprueba si un puerto está libre:

```powershell
Get-NetTCPConnection -LocalPort 5432 -State Listen -ErrorAction SilentlyContinue
```

Si no muestra nada, está libre. Si aparece algo, prueba con 5434, 5435... y pon el
puerto libre en tu `.env`:

```ini
DB_PORT=5434
```

Docker y Django leen ese mismo valor, así que no hay que cambiar nada más.

### 4. Levantar PostgreSQL

Con Docker Desktop abierto, desde la raíz:

```powershell
docker compose up -d
docker compose ps
```

El contenedor `guiacultural_db` debe aparecer en `Up (healthy)`.

### 5. Entorno virtual y dependencias

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements/dev.txt
```

Si PowerShell bloquea la activación, ejecuta una sola vez:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

**El entorno se desactiva al cerrar la terminal.** Si aparece
`No module named django`, vuelve a activarlo.

### 6. Migraciones y administrador

```powershell
python manage.py migrate
python manage.py createsuperuser
```

El superusuario queda automáticamente con rol **ADMIN**.

### 7. Comprobar que todo funciona

```powershell
python manage.py test
```

Deben pasar todas las pruebas. Si fallan en una instalación nueva, el problema
suele ser el entorno: revisa el `.env`, el puerto y que el contenedor esté `healthy`.

### 8. Levantar el servidor

```powershell
python manage.py runserver
```

- API: http://127.0.0.1:8000/api/
- Admin de Django: http://127.0.0.1:8000/admin/

### Cada vez que vuelvas a trabajar

1. Abre Docker Desktop.
2. Abre la carpeta `guiacultural` en VS Code.
3. En la terminal:

```powershell
git switch TU_NOMBRE
docker compose ps
cd backend
.\venv\Scripts\Activate.ps1
python manage.py check
```

---

## Endpoints disponibles

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/api/auth/registro/` | Público | Crea una cuenta de visitante |
| POST | `/api/auth/login/` | Público | Devuelve `access`, `refresh` y los datos del usuario |
| POST | `/api/auth/refresh/` | Público | Renueva el `access` con el `refresh` |
| GET, PATCH | `/api/auth/yo/` | Con sesión | Ver y editar el perfil propio |
| GET | `/api/auth/usuarios/` | Administrador | Listado paginado de usuarios |

Las peticiones con sesión llevan el encabezado `Authorization: Bearer <access>`.
El token `access` incluye el `rol` del usuario (`ADMIN` o `VISITANTE`).

### Formato de los errores

Todos los errores de la API tienen la misma forma:

```json
{
  "exito": false,
  "codigo": 400,
  "mensaje": "Los datos enviados no son válidos.",
  "errores": { "email": ["Ya existe una cuenta con ese correo."] }
}
```

Un `401` significa que no hay sesión o que el token venció. Cuando el token es
inválido, `errores.code` vale `"token_not_valid"`.

### Formato de los listados

```json
{
  "conteo": 57,
  "paginas": 3,
  "pagina_actual": 1,
  "siguiente": "http://127.0.0.1:8000/api/...?page=2",
  "anterior": null,
  "resultados": []
}
```

Parámetros: `?page=2`, `?page_size=50` (máximo 100), `?search=texto`,
`?ordering=campo`.

---

## Estructura del backend

```
backend/
├── config/          configuración: settings.py y urls.py   (Matheus)
├── core/            base compartida por todos los módulos  (Matheus)
│   ├── models.py        ModeloBase: campo activo y borrado lógico
│   ├── views.py         ViewSetBorradoLogico: DELETE desactiva
│   ├── permissions.py   permisos por rol
│   ├── validators.py    validaciones con expresiones regulares
│   ├── exceptions.py    formato uniforme de errores
│   └── pagination.py    formato uniforme de listados
├── apps/
│   └── usuarios/        registro, login JWT, perfil, roles  (Matheus)
└── requirements/
```

Cada integrante crea sus apps dentro de `apps/`.

---

## Cómo construir un módulo

### 1. Crear la app

```powershell
mkdir apps\NOMBRE
python manage.py startapp NOMBRE apps\NOMBRE
```

En `apps/NOMBRE/apps.py`:

```python
name = "apps.NOMBRE"
label = "NOMBRE"
```

### 2. Usar el núcleo, no reescribirlo

```python
# models.py
from core.models import ModeloBase

class Categoria(ModeloBase):        # ya trae activo, creado_en, actualizado_en
    ...
    class Meta(ModeloBase.Meta):
        db_table = "categoria"      # igual al modelo relacional del artefacto
```

```python
# views.py
from core.views import ViewSetBorradoLogico
from core.permissions import AdminEscribeTodosLeen

class CategoriaViewSet(ViewSetBorradoLogico):
    queryset = Categoria.activos.all()       # .activos, NO .objects
    serializer_class = CategoriaSerializer
    permission_classes = [AdminEscribeTodosLeen]
```

```python
# urls.py
from rest_framework.routers import DefaultRouter
router = DefaultRouter()
router.register("", CategoriaViewSet, basename="categoria")
urlpatterns = router.urls
```

| Necesito | Uso |
|---|---|
| Borrado lógico | Heredar de `ModeloBase` y `ViewSetBorradoLogico` |
| Admin escribe, todos consultan | `AdminEscribeTodosLeen` |
| Cada usuario edita solo lo suyo | `EsPropietarioOAdmin` |
| Solo administradores | `SoloAdministrador` |
| Validar coordenadas | `VALIDADORES_LATITUD`, `VALIDADORES_LONGITUD` |
| Validar URL | `validar_url` |
| Validar nombres | `validar_nombre` |

Si necesitas algo que no está en `core`, pídelo por Pull Request en lugar de
crearlo dentro de tu app.

### 3. Registrar la app (va en el Pull Request)

`config/settings.py` y `config/urls.py` son compartidos. Agrega tu línea, sin
modificar las demás:

```python
# config/settings.py, en APPS_PROPIAS
"apps.NOMBRE",

# config/urls.py, en urlpatterns
path("api/NOMBRE/", include("apps.NOMBRE.urls")),
```

### 4. Migraciones: siempre con el nombre de tu app

```powershell
python manage.py makemigrations NOMBRE
python manage.py migrate
```

**Nunca ejecutes `makemigrations` sin el nombre de la app.** Generaría migraciones
de los módulos de otros compañeros y rompería el historial del equipo. Las
migraciones de tu app sí se suben al repositorio.

### 5. Pruebas

Cada módulo incluye sus pruebas en `apps/NOMBRE/tests.py`, una por cada criterio
de aceptación de sus historias de usuario. Antes de abrir un Pull Request:

```powershell
python manage.py test
```

**Un Pull Request sin pruebas, o con pruebas fallando, no se aprueba.**

---

## Cobertura y calidad del código (SonarQube)

### Cobertura de pruebas

Desde `backend/`, con el entorno virtual activo y la base de datos encendida:

```powershell
coverage run manage.py test   # ejecuta las pruebas midiendo qué líneas se usan
coverage report               # tabla por archivo en la terminal
coverage xml                  # genera coverage.xml para SonarQube
```

La configuración está en `backend/.coveragerc` (excluye migraciones y archivos de pruebas).

### Análisis con SonarQube

1. Levantar SonarQube (solo hace falta para el análisis, consume unos 2 GB de RAM):

   ```powershell
   docker compose --profile calidad up -d sonarqube
   ```

   Interfaz: http://localhost:9000. El primer ingreso es `admin` / `admin`.

2. Generar un token en SonarQube (My Account → Security → Project Analysis Token).
   **El token no se sube al repositorio.**

3. Desde `backend/`, después de generar `coverage.xml`:

   ```powershell
   $env:SONAR_TOKEN = "tu_token"
   docker run --rm -e SONAR_HOST_URL="http://host.docker.internal:9000" -e SONAR_TOKEN=$env:SONAR_TOKEN -v "${PWD}:/usr/src" sonarsource/sonar-scanner-cli
   ```

La configuración del análisis está en `backend/sonar-project.properties`. Se ejecuta desde
`backend/` porque las rutas del `coverage.xml` son relativas a esa carpeta.

Para apagar SonarQube: `docker compose --profile calidad stop sonarqube`.

### Último resultado (11/12/2026)

Quality Gate aprobado: 0 problemas de seguridad, confiabilidad y mantenibilidad (nota A),
95 % de cobertura y 0 % de duplicación.

## Flujo de trabajo con Git

```
main      versión entregable; solo recibe cambios desde develop
develop   integración; recibe Pull Requests de las ramas del equipo
├── matheus
├── isaac
├── ian
└── diego
```

1. Antes de empezar: `git switch develop`, `git pull`, `git switch TU_NOMBRE`,
   `git merge develop`.
2. Commits pequeños, cada uno con un avance verificado.
3. Mensajes con prefijo: `feat:` funcionalidad, `fix:` corrección, `test:` pruebas,
   `docs:` documentación, `chore:` mantenimiento. Ejemplo:
   `feat(categorias): CRUD de categorías con borrado lógico (HU01)`.
4. `git push` a tu rama.
5. Pull Request de tu rama hacia `develop`. Necesita una aprobación.

**Nunca uses `git push --force`**: puede borrar el trabajo de tus compañeros.