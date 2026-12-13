import http from 'k6/http';
import { check } from 'k6';
import { API } from './config.js';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export function login(usuario, clave) {
  const res = http.post(`${API}/auth/login/`, JSON.stringify({ username: usuario, password: clave }), {
    headers: JSON_HEADERS,
    tags: { name: 'login' },
  });
  check(res, { 'login 200': (r) => r.status === 200 });
  return res.json('access');
}

export function conToken(token) {
  return { headers: { ...JSON_HEADERS, Authorization: `Bearer ${token}` } };
}

export function consultar(ruta, nombre, params = {}) {
  const res = http.get(`${API}${ruta}`, { ...params, tags: { name: nombre } });
  check(res, { [`${nombre} 200`]: (r) => r.status === 200 });
  return res;
}

// LOS IDS DE SITIOS SE SACAN DE LAS PARADAS DE LAS RUTAS
export function sitiosDeLasRutas() {
  const rutas = consultar('/rutas/', 'rutas').json('resultados');
  const ids = new Set();
  rutas.forEach((r) => r.paradas.forEach((p) => ids.add(p.sitio)));
  return { rutas: rutas.map((r) => r.id), sitios: [...ids] };
}

export const alAzar = (lista) => lista[Math.floor(Math.random() * lista.length)];

// IDS DE UN LISTADO (PAGINADO O NO)
export function idsDe(ruta, nombre) {
  const cuerpo = consultar(ruta, nombre).json();
  const lista = Array.isArray(cuerpo) ? cuerpo : cuerpo.resultados;
  return lista.map((x) => x.id);
}
