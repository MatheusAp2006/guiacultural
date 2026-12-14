import { sleep } from 'k6';
import { alAzar, consultar, sitiosDeLasRutas } from './lib/api.js';
import { UMBRALES } from './lib/config.js';

// CARGA: VISITANTES SIN SESION CONSULTANDO RUTAS, RESENAS Y PROMEDIOS (HU09, HU10)
export const options = {
  stages: [
    { duration: '20s', target: 20 },
    { duration: '40s', target: 50 },
    { duration: '20s', target: 0 },
  ],
  thresholds: UMBRALES,
};

export function setup() {
  const datos = sitiosDeLasRutas();
  if (datos.rutas.length === 0) throw new Error('No hay rutas. Ejecuta preparar_datos.py primero.');
  return datos;
}

export default function (datos) {
  consultar('/rutas/', 'rutas');
  consultar(`/rutas/${alAzar(datos.rutas)}/`, 'detalle_ruta');

  const sitio = alAzar(datos.sitios);
  consultar(`/resenas/?sitio=${sitio}`, 'resenas_sitio');
  consultar(`/resenas/promedio/?sitio=${sitio}`, 'promedio_sitio');
  sleep(1);
}
