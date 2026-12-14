import { sleep } from 'k6';
import { alAzar, consultar, idsDe } from './lib/api.js';
import { UMBRALES } from './lib/config.js';

// CARGA: VISITANTES SIN SESION CONSULTANDO CATEGORIAS, SITIOS Y EVENTOS (HU03, HU06)
export const options = {
  stages: [
    { duration: '20s', target: 20 },
    { duration: '40s', target: 50 },
    { duration: '20s', target: 0 },
  ],
  thresholds: UMBRALES,
};

export function setup() {
  const datos = {
    categorias: idsDe('/categorias/', 'categorias'),
    sitios: idsDe('/sitios/', 'sitios'),
    eventos: idsDe('/eventos/', 'eventos'),
  };
  if (datos.sitios.length === 0) throw new Error('No hay sitios. Ejecuta preparar_datos.py primero.');
  return datos;
}

export default function (datos) {
  consultar('/categorias/', 'categorias');
  consultar('/sitios/', 'sitios');
  consultar(`/sitios/?categoria=${alAzar(datos.categorias)}`, 'sitios_por_categoria');
  consultar(`/sitios/${alAzar(datos.sitios)}/`, 'detalle_sitio');
  consultar('/eventos/', 'eventos');
  if (datos.eventos.length > 0) consultar(`/eventos/${alAzar(datos.eventos)}/`, 'detalle_evento');
  sleep(1);
}
