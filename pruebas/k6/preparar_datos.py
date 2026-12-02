# DATOS MINIMOS PARA LAS PRUEBAS K6. SE EJECUTA DESDE backend/:
#   python manage.py shell < ../pruebas/k6/preparar_datos.py
from datetime import time

from apps.categorias.models import Categoria
from apps.rutas.models import RutaCultural, RutaSitio
from apps.sitios.models import SitioCultural
from apps.usuarios.models import Usuario

SITIOS = [
    ("Museo de Antioquia", "Cl. 52 #52-43", "6.252400", "-75.568700", 18000),
    ("Plaza Botero", "Cra. 52 #52-23", "6.252200", "-75.568200", 0),
    ("Palacio de la Cultura", "Cra. 51 #52-03", "6.251900", "-75.569400", 0),
    ("Museo Casa de la Memoria", "Cl. 51 #36-66", "6.244200", "-75.558300", 0),
]

categoria, _ = Categoria.objects.get_or_create(nombre="Historia")
sitios = []
for nombre, direccion, latitud, longitud, costo in SITIOS:
    sitio, _ = SitioCultural.objects.get_or_create(
        nombre=nombre,
        defaults={
            "categoria": categoria, "descripcion": nombre, "direccion": direccion,
            "latitud": latitud, "longitud": longitud, "hora_apertura": time(9),
            "hora_cierre": time(18), "costo_entrada": costo,
        },
    )
    sitios.append(sitio)

ruta, creada = RutaCultural.objects.get_or_create(nombre="Centro histórico", defaults={"categoria": categoria})
if creada:
    for orden, sitio in enumerate(sitios[:3], start=1):
        RutaSitio.objects.create(ruta=ruta, sitio=sitio, orden=orden)

if not Usuario.objects.filter(username="visitante_k6").exists():
    Usuario.objects.create_user("visitante_k6", "visitante_k6@guiacultural.co", "Cultura2026!")

print(f"Listo: {len(sitios)} sitios, ruta '{ruta}' y usuario visitante_k6")
