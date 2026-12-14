export const API = __ENV.API_URL || 'http://127.0.0.1:8000/api';

export const USUARIO = __ENV.K6_USUARIO || 'visitante_k6';
export const CLAVE = __ENV.K6_CLAVE || 'Cultura2026!';

// UMBRALES DE ACEPTACION DEL PLAN DE PRUEBAS
export const UMBRALES = {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<800'],
  checks: ['rate>0.98'],
};
