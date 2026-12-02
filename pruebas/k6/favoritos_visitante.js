import http from 'k6/http';
import { check, sleep } from 'k6';
import { alAzar, consultar, conToken, login, sitiosDeLasRutas } from './lib/api.js';
import { API, CLAVE, UMBRALES, USUARIO } from './lib/config.js';

// ESTRES: VISITANTES CON SESION QUE GUARDAN Y QUITAN FAVORITOS (HU12)
export const options = {
  stages: [
    { duration: '15s', target: 10 },
    { duration: '30s', target: 30 },
    { duration: '15s', target: 0 },
  ],
  thresholds: {
    ...UMBRALES,
    'http_req_duration{name:login}': ['p(95)<2000'],
  },
};

export function setup() {
  return sitiosDeLasRutas();
}

// CADA USUARIO VIRTUAL INICIA SESION UNA VEZ Y REUTILIZA EL TOKEN, COMO LA APP
let token = null;

export default function (datos) {
  if (!token) token = login(USUARIO, CLAVE);
  const params = conToken(token);

  consultar('/favoritos/', 'mis_favoritos', params);
  consultar('/resenas/?mias=true', 'mis_resenas', params);

  const guardar = http.post(`${API}/favoritos/`, JSON.stringify({ sitio: alAzar(datos.sitios) }), {
    ...params,
    tags: { name: 'guardar_favorito' },
    responseCallback: http.expectedStatuses(200, 201, 400),
  });
  // 400 ES VALIDO: OTRO USUARIO VIRTUAL YA LO GUARDO (REGLA DE NO DUPLICADOS)
  check(guardar, { 'guardar favorito 200/201/400': (r) => [200, 201, 400].includes(r.status) });

  if (guardar.status === 200 || guardar.status === 201) {
    const quitar = http.del(`${API}/favoritos/${guardar.json('id')}/`, null, {
      ...params,
      tags: { name: 'quitar_favorito' },
      responseCallback: http.expectedStatuses(204, 404),
    });
    check(quitar, { 'quitar favorito 204/404': (r) => [204, 404].includes(r.status) });
  }
  sleep(1);
}
