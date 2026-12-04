# Pruebas de desempeño con K6 (rutas, reseñas y favoritos)

Responsable: Ian Di Filippo.

| Script | Qué simula | Carga |
|---|---|---|
| `consulta_rutas_resenas.js` | Visitantes sin sesión que consultan rutas, el detalle de una ruta, las reseñas de un sitio y su promedio (HU09, HU10) | 0 → 20 → 50 → 0 usuarios en 80 s |
| `favoritos_visitante.js` | Visitantes con sesión que ven sus favoritos y sus reseñas, guardan un sitio y lo quitan (HU12) | 0 → 10 → 30 → 0 usuarios en 60 s |

Umbrales de aceptación (`lib/config.js`): el 95 % de las respuestas en menos de 800 ms,
menos de 1 % de errores y más de 98 % de checks correctos.

## Cómo correrlas

1. Instalar K6: https://grafana.com/docs/k6/latest/set-up/install-k6/
2. Con la base de datos y el backend encendidos, cargar los datos mínimos desde `backend/`:

   ```powershell
   python manage.py shell < ../pruebas/k6/preparar_datos.py
   python manage.py runserver
   ```

   Crea la categoría Historia, 4 sitios, la ruta «Centro histórico» y el usuario
   `visitante_k6` / `Cultura2026!`.

3. En otra terminal, desde la raíz del repositorio:

   ```powershell
   k6 run pruebas/k6/consulta_rutas_resenas.js
   k6 run pruebas/k6/favoritos_visitante.js
   ```

   Para otra dirección de la API: `k6 run -e API_URL=http://127.0.0.1:8001/api ...`

## Resultados (02/12/2026, servidor de desarrollo de Django y PostgreSQL 16)

| Escenario | Peticiones | Peticiones/s | Promedio | Mediana | p95 | Máximo | Errores | Checks |
|---|---|---|---|---|---|---|---|---|
| Consulta de rutas y reseñas, hasta 50 usuarios | 6.773 | 83,8 | 62,9 ms | 56,6 ms | 124,9 ms | 280,4 ms | 0 % | 100 % |
| Favoritos con sesión, hasta 30 usuarios | 2.889 | 48,1 | 49,3 ms | 55,0 ms | 75,6 ms | 247,3 ms | 0 % | 100 % |

Los dos escenarios cumplen los umbrales. El inicio de sesión es la petición más lenta
(p95 de 231 ms) porque el hash de la contraseña es costoso a propósito; por eso cada
usuario virtual inicia sesión una sola vez y reutiliza su token, igual que el frontend.
Los resúmenes completos están en `resultados/`.
