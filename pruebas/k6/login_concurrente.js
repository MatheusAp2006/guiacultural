import { check, sleep } from 'k6';
import http from 'k6/http';
import { conToken, consultar } from './lib/api.js';
import { API, CLAVE, UMBRALES } from './lib/config.js';

// CARGA: VARIOS VISITANTES INICIANDO SESION AL TIEMPO (HU13)
export const options = {
  stages: [
    { duration: '15s', target: 10 },
    { duration: '30s', target: 10 },
    { duration: '15s', target: 0 },
  ],
  thresholds: UMBRALES,
};

const USUARIOS = 10;

export default function () {
  // CADA USUARIO VIRTUAL USA UNA CUENTA DISTINTA: visitante_k6_1 ... visitante_k6_10
  const usuario = `visitante_k6_${((__VU - 1) % USUARIOS) + 1}`;
  const res = http.post(`${API}/auth/login/`, JSON.stringify({ username: usuario, password: CLAVE }), {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'login' },
  });
  check(res, {
    'login 200': (r) => r.status === 200,
    'login trae access y refresh': (r) => Boolean(r.json('access')) && Boolean(r.json('refresh')),
  });

  // EL TOKEN RECIEN EMITIDO DEBE SERVIR PARA VER EL PERFIL
  const perfil = consultar('/auth/yo/', 'perfil', conToken(res.json('access')));
  check(perfil, { 'perfil es del usuario': (r) => r.json('username') === usuario });
  sleep(1);
}
