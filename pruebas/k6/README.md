# Pruebas de desempeño con K6

Responsable: Ian Di Filippo.

| Script | Qué simula | Carga |
|---|---|---|
| `consulta_rutas_resenas.js` | Visitantes sin sesión que consultan rutas, el detalle de una ruta, las reseñas de un sitio y su promedio (HU09, HU10) | 0 → 20 → 50 → 0 usuarios en 80 s |
| `favoritos_visitante.js` | Visitantes con sesión que ven sus favoritos y sus reseñas, guardan un sitio y lo quitan (HU12) | 0 → 10 → 30 → 0 usuarios en 60 s |
| `login_concurrente.js` | Varios visitantes iniciando sesión al mismo tiempo, cada uno con su propia cuenta, y usando el token recién emitido para ver su perfil (HU13) | 0 → 10 → 10 → 0 usuarios en 60 s |
| `consulta_catalogo.js` | Visitantes sin sesión que consultan categorías, sitios (también filtrados por categoría), el detalle de un sitio, la agenda y el detalle de un evento (HU03, HU06) | 0 → 20 → 50 → 0 usuarios en 80 s |

Los cuatro scripts comparten `lib/`: la configuración, los umbrales y las funciones para
iniciar sesión y consultar. Umbrales de aceptación (`lib/config.js`): el 95 % de las
respuestas en menos de 800 ms, menos de 1 % de errores y más de 98 % de checks correctos.

## Cómo correrlas

1. Instalar K6: https://grafana.com/docs/k6/latest/set-up/install-k6/
2. Con la base de datos y el backend encendidos, cargar los datos mínimos desde `backend/`:

   ```powershell
   python manage.py shell < ../pruebas/k6/preparar_datos.py
   python manage.py runserver
   ```

   Crea la categoría Historia, 4 sitios, 2 eventos, la ruta «Centro histórico» y los
   visitantes `visitante_k6` y `visitante_k6_1` a `visitante_k6_10`, todos con la clave
   `Cultura2026!`. Se puede ejecutar varias veces: no duplica nada.

3. En otra terminal, desde la raíz del repositorio:

   ```powershell
   k6 run pruebas/k6/consulta_rutas_resenas.js
   k6 run pruebas/k6/favoritos_visitante.js
   k6 run pruebas/k6/login_concurrente.js
   k6 run pruebas/k6/consulta_catalogo.js
   ```

   Para otra dirección de la API: `k6 run -e API_URL=http://127.0.0.1:8001/api ...`

## Resultados (13/12/2026, servidor de desarrollo de Django y PostgreSQL 16)

| Escenario | Peticiones | Peticiones/s | Promedio | Mediana | p95 | Máximo | Errores | Checks |
|---|---|---|---|---|---|---|---|---|
| Consulta de rutas y reseñas, hasta 50 usuarios | 4.305 | 53,2 | 246,3 ms | 159,8 ms | 675,4 ms | 1.403,1 ms | 0 % | 100 % |
| Favoritos con sesión, hasta 30 usuarios | 2.701 | 44,2 | 79,5 ms | 67,8 ms | 167,7 ms | 515,7 ms | 0 % | 100 % |
| Login concurrente, 10 usuarios | 656 | 10,7 | 207,3 ms | 180,9 ms | 587,5 ms | 823,3 ms | 0 % | 100 % |
| Consulta de categorías, sitios y eventos, hasta 50 usuarios | 4.875 | 60,4 | 274,0 ms | 211,8 ms | 700,9 ms | 1.224,4 ms | 0 % | 100 % |

Los cuatro escenarios cumplen los umbrales. Los resúmenes completos están en `resultados/`.

Observaciones:

- El inicio de sesión es la petición más costosa, porque el hash de la contraseña es lento
  a propósito para dificultar ataques de fuerza bruta. Por eso `favoritos_visitante.js` inicia
  sesión una sola vez por usuario virtual y reutiliza el token, igual que el frontend, y
  `login_concurrente.js` mide ese costo por separado.
- La primera corrida (02/12/2026) dio un p95 de 124,9 ms en la consulta de rutas y reseñas.
  En esta corrida subió a 675,4 ms porque ahora la base de datos tiene más rutas, categorías
  y sitios (los de las pruebas de Postman y de los demás módulos) y el servidor de desarrollo
  atiende con un solo proceso. Sigue dentro del umbral de 800 ms.
- Son pruebas sobre el servidor de desarrollo (`runserver`). En producción se usaría un
  servidor con varios procesos (por ejemplo gunicorn), que reparte la carga entre núcleos.
