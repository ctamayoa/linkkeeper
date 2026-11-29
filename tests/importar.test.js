// Pruebas del importador del chat de WhatsApp (datos inventados).
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../app.js');

function almacenFalso() {
  const datos = {};
  return { datos, getItem: (k) => datos[k] ?? null, setItem: (k, v) => { datos[k] = String(v); } };
}

const videos = (n) => Array.from({ length: n }, (_, i) => `https://vm.tiktok.com/Z${i}/`);

test('del chat solo salen links de TikTok e Instagram, sin repetidos', () => {
  const chat = [
    '1/2/26, 10:00 - Ana: mira https://vm.tiktok.com/ZMabc/ está bueno',
    '1/2/26, 10:01 - Ana: https://www.instagram.com/reel/C1_/?igsh=xyz.',
    '1/2/26, 10:02 - Ana: (https://instagram.com/reel/C1_)',
    '1/2/26, 10:03 - Ana: ‎https://www.tiktok.com/@a.b/video/123‎',
    '1/2/26, 10:04 - Ana: https://tiktok.com.malo.example/x https://nottiktok.com/y',
    '1/2/26, 10:05 - Ana: https://www.youtube.com/watch?v=1 https://www.tiktok.com/',
  ].join('\r\n');
  assert.deepEqual(app.linksDelChat(chat), [
    'https://vm.tiktok.com/ZMabc/',
    'https://www.instagram.com/reel/C1_/?igsh=xyz',
    'https://www.tiktok.com/@a.b/video/123',
  ]);
});

test('se saltan los que ya están en la hoja y no se guarda el chat', () => {
  const a = almacenFalso();
  const links = app.linksDelChat('secreto https://www.instagram.com/reel/A/?igsh=1 https://vm.tiktok.com/B/');
  const r = app.prepararImportacion(a, links, [{ url: 'https://www.instagram.com/reel/A' }]);
  assert.deepEqual(r, { encontrados: 2, yaGuardados: 1, faltan: 1 });
  assert.ok(!JSON.stringify(a.datos).includes('secreto'));
});

test('50 links con un corte a la mitad: continúa sin repetir ninguno', async () => {
  const a = almacenFalso();
  app.encolar(a, 'https://vm.tiktok.com/aparte/');
  app.prepararImportacion(a, videos(50), []);
  const enviados = [];
  let conRed = true;
  const enviar = async (u) => {
    if (!conRed) throw new Error('sin_conexion');
    enviados.push(u);
    if (enviados.length === 20) conRed = false;
    return { row: { titulo: 'x' }, duplicate: false };
  };
  assert.equal(await app.importar(a, enviar, () => {}), 'sin_conexion');
  assert.equal(app.leerImportacion(a).pendientes, 30);
  conRed = true;
  assert.equal(await app.importar(a, enviar, () => {}), '');
  assert.equal(enviados.length, 50);
  assert.equal(new Set(enviados).size, 50);
  assert.equal(app.leerImportacion(a).nuevos, 50);
  assert.equal(app.leerImportacion(a).pendientes, 0);
  // La cola normal no se toca.
  assert.deepEqual(app.leerCola(a), ['https://vm.tiktok.com/aparte/']);
});

test('cuenta repetidos, sin resumen y no válidos', async () => {
  const a = almacenFalso();
  app.prepararImportacion(a, videos(3), []);
  const respuestas = [
    { duplicate: true, row: { titulo: 'x' } },
    { duplicate: false, row: { titulo: 'Sin procesar' } },
  ];
  await app.importar(a, async () => {
    const r = respuestas.shift();
    if (!r) throw new Error('invalid_url');
    return r;
  }, () => {});
  assert.equal(app.textoAvance(app.leerImportacion(a)),
    '3 de 3 · nuevos: 1 · repetidos: 1 · sin resumen: 1 · no válidos: 1');
});
