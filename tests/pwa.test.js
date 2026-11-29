// Pruebas de instalación, Compartir y la cola de links sin enviar.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = require('../app.js');

const raiz = (archivo) => path.join(__dirname, '..', archivo);

function almacenFalso() {
  const datos = {};
  return { getItem: (k) => datos[k] ?? null, setItem: (k, v) => { datos[k] = String(v); } };
}

test('el link compartido se toma de text, url o title', () => {
  assert.equal(app.linkCompartido('?text=Mira+https%3A%2F%2Fvm.tiktok.com%2FZM1%2F'), 'https://vm.tiktok.com/ZM1/');
  assert.equal(app.linkCompartido('?url=https%3A%2F%2Fwww.instagram.com%2Freel%2FA'), 'https://www.instagram.com/reel/A');
  assert.equal(app.linkCompartido('?title=https%3A%2F%2Fa.com%2Fx'), 'https://a.com/x');
  assert.equal(app.linkCompartido('?source=pwa'), '');
});

test('la cola no repite links y tolera datos dañados', () => {
  const a = almacenFalso();
  app.encolar(a, 'u1');
  app.encolar(a, 'u1');
  assert.deepEqual(app.leerCola(a), ['u1']);
  a.setItem('linkkeeper.cola', '{roto');
  assert.deepEqual(app.leerCola(a), []);
});

test('sin conexión no se pierde ningún link', async () => {
  const a = almacenFalso();
  ['u1', 'u2'].forEach((u) => app.encolar(a, u));
  const error = await app.vaciarCola(a, async () => { throw new Error('sin_conexion'); }, () => {});
  assert.equal(error, 'sin_conexion');
  assert.deepEqual(app.leerCola(a), ['u1', 'u2']);
});

test('con conexión envía en orden, incluye los que llegan a mitad y descarta los inválidos', async () => {
  const a = almacenFalso();
  ['u1', 'malo'].forEach((u) => app.encolar(a, u));
  const enviados = [];
  const error = await app.vaciarCola(a, async (u) => {
    enviados.push(u);
    if (u === 'u1') app.encolar(a, 'u3');
    if (u === 'malo') throw new Error('invalid_url');
    return { row: {} };
  }, () => {});
  assert.equal(error, '');
  assert.deepEqual(enviados, ['u1', 'malo', 'u3']);
  assert.deepEqual(app.leerCola(a), []);
});

test('token incorrecto: el link se conserva', async () => {
  const a = almacenFalso();
  app.encolar(a, 'u1');
  await app.vaciarCola(a, async () => { throw new Error('unauthorized'); }, () => {});
  assert.deepEqual(app.leerCola(a), ['u1']);
});

test('el manifest permite instalar y compartir, con rutas relativas', () => {
  const m = JSON.parse(fs.readFileSync(raiz('manifest.json'), 'utf8'));
  assert.equal(m.display, 'standalone');
  assert.equal(m.share_target.method, 'GET');
  assert.equal(m.share_target.action, './');
  assert.ok(m.start_url.startsWith('./'));
  for (const icono of m.icons) {
    // Ancho y alto van en los bytes 16 a 23 de un PNG.
    const png = fs.readFileSync(raiz(icono.src));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icono.sizes);
  }
});

test('todo lo que guarda el service worker existe', () => {
  const sw = fs.readFileSync(raiz('sw.js'), 'utf8');
  const lista = sw.match(/const ARCHIVOS = \[([\s\S]*?)\];/)[1].match(/'[^']+'/g).map((s) => s.slice(1, -1));
  assert.ok(lista.length >= 7);
  for (const archivo of lista) assert.ok(fs.existsSync(raiz(archivo)), archivo);
});
