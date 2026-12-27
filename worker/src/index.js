const ORIGEN = 'https://danilocloud.me';
const MAX_BYTES = 512;
const EVENTOS = { visita: '👀 Visita', cv: '📄 Descarga del CV' };
const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios/i;
const HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

export function leerAviso(texto) {
  try {
    const { evento, origen } = JSON.parse(texto);
    if (!Object.hasOwn(EVENTOS, evento)) return null;
    const valido = typeof origen === 'string' && origen.length <= 100 && HOST.test(origen);
    return { evento, origen: valido ? origen : null };
  } catch {
    return null;
  }
}

export function redactar({ origen }, { city, country } = {}, fecha = new Date()) {
  const lugar = [city, country].filter(Boolean).join(', ') || 'ubicación desconocida';
  const hora = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false
  }).format(fecha);
  return [lugar, hora, origen && `desde ${origen}`].filter(Boolean).join(' · ');
}

async function notificar(titulo, mensaje, env) {
  try {
    const respuesta = await fetch('https://ntfy.sh/', {
      method: 'POST',
      headers: env.NTFY_TOKEN ? { Authorization: `Bearer ${env.NTFY_TOKEN}` } : {},
      body: JSON.stringify({ topic: env.NTFY_TOPIC, title: titulo, message: mensaje })
    });
    if (!respuesta.ok) console.error(`ntfy respondió ${respuesta.status}`);
  } catch {
    console.error('ntfy no respondió');
  }
}

const vacia = (status) => new Response(null, { status });

export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname !== '/') return vacia(404);
    if (request.method !== 'POST') return vacia(405);
    if (request.headers.get('Origin') !== ORIGEN) return vacia(403);
    if (BOTS.test(request.headers.get('User-Agent') || 'bot')) return vacia(204);

    const bytes = Number(request.headers.get('Content-Length'));
    if (!bytes || bytes > MAX_BYTES) return vacia(413);

    // The IP is only a counter key for one minute; it is never logged, stored or sent.
    const visitante = await env.LIMITE_VISITANTE.limit({ key: request.headers.get('CF-Connecting-IP') || 'sin-ip' });
    if (!visitante.success) return vacia(429);

    const aviso = leerAviso(await request.text());
    if (!aviso) return vacia(400);

    const total = await env.LIMITE_TOTAL.limit({ key: 'total' });
    if (!total.success) return vacia(429);

    ctx.waitUntil(notificar(EVENTOS[aviso.evento], redactar(aviso, request.cf), env));
    return vacia(204);
  }
};
