import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import worker, { leerAviso, redactar } from '../src/index.js';

const fetchReal = globalThis.fetch;
let enviados;
beforeEach(() => {
  enviados = [];
  globalThis.fetch = async (url, opciones) => { enviados.push({ url, cabeceras: opciones.headers, ...JSON.parse(opciones.body) }); return new Response('{}'); };
});
afterEach(() => { globalThis.fetch = fetchReal; });

async function enviar({ secretos = {}, cuerpo = '{"evento":"visita","origen":"www.linkedin.com"}', method = 'POST', ruta = '/', cabeceras = {}, visitante = true, total = true } = {}) {
  const request = new Request(`https://stats.danilocloud.me${ruta}`, {
    method,
    headers: { Origin: 'https://danilocloud.me', 'User-Agent': 'Mozilla/5.0 Firefox/140', 'Content-Length': String(cuerpo.length), 'CF-Connecting-IP': '203.0.113.7', ...cabeceras },
    body: method === 'POST' ? cuerpo : undefined
  });
  Object.defineProperty(request, 'cf', { value: { city: 'Medellín', country: 'CO' } });
  const pendientes = [];
  const env = {
    NTFY_TOPIC: 'tema-falso', ...secretos,
    LIMITE_VISITANTE: { limit: async () => ({ success: visitante }) },
    LIMITE_TOTAL: { limit: async () => ({ success: total }) }
  };
  const { status } = await worker.fetch(request, env, { waitUntil: (p) => pendientes.push(p) });
  await Promise.all(pendientes);
  return status;
}

test('una visita válida avisa con ciudad y origen, sin la IP', async () => {
  assert.equal(await enviar(), 204);
  assert.equal(enviados.length, 1);
  assert.equal(enviados[0].topic, 'tema-falso');
  assert.equal(enviados[0].title, '👀 Visita');
  assert.match(enviados[0].message, /^Medellín, CO · .+ · desde www\.linkedin\.com$/);
  assert.doesNotMatch(JSON.stringify(enviados), /203\.0\.113\.7/);
});

test('la descarga del CV tiene su propio aviso', async () => {
  await enviar({ cuerpo: '{"evento":"cv"}' });
  assert.equal(enviados[0].title, '📄 Descarga del CV');
});

for (const [caso, opciones, estado] of [
  ['otro origen', { cabeceras: { Origin: 'https://ejemplo.com' } }, 403],
  ['GET', { method: 'GET' }, 405],
  ['otra ruta', { ruta: '/x' }, 404],
  ['un bot', { cabeceras: { 'User-Agent': 'Googlebot/2.1' } }, 204],
  ['un cuerpo grande', { cuerpo: 'x'.repeat(600) }, 413],
  ['un evento desconocido', { cuerpo: '{"evento":"toString"}' }, 400],
  ['JSON inválido', { cuerpo: '{' }, 400],
  ['el límite por visitante', { visitante: false }, 429],
  ['el límite total', { total: false }, 429]
]) {
  test(`no avisa con ${caso}`, async () => {
    assert.equal(await enviar(opciones), estado);
    assert.equal(enviados.length, 0);
  });
}

test('descarta un origen que no es un dominio', () => {
  assert.equal(leerAviso('{"evento":"visita","origen":"hola, paga aquí"}').origen, null);
});

test('usa la hora de Bogotá y tolera una ubicación ausente', () => {
  const texto = redactar({ origen: null }, undefined, new Date('2026-12-27T15:42:00Z'));
  assert.match(texto, /ubicación desconocida · .*10:42/);
});

test('usa el token solo si existe', async () => {
  await enviar();
  await enviar({ secretos: { NTFY_TOKEN: 'tk_falso' } });
  assert.equal(enviados[0].cabeceras.Authorization, undefined);
  assert.equal(enviados[1].cabeceras.Authorization, 'Bearer tk_falso');
});

test('un fallo de ntfy no rompe la respuesta', async () => {
  globalThis.fetch = async () => { throw new Error('red'); };
  assert.equal(await enviar(), 204);
});
