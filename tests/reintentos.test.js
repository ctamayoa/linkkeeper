// Pruebas del reintento automático de links "Sin procesar" (datos inventados).
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../app.js');

function almacenFalso() {
  const datos = {};
  return { datos, getItem: (k) => datos[k] ?? null, setItem: (k, v) => { datos[k] = String(v); } };
}

const fila = (id, plataforma, fecha, titulo = 'Sin procesar') => ({ id, plataforma, fecha, titulo });
const MIN = 60 * 1000;

test('elige solo Instagram y TikTok sin procesar, los más nuevos primero', () => {
  const filas = [
    fila('a', 'instagram', '2026-12-01'),
    fila('b', 'otra', '2026-12-05'),
    fila('c', 'tiktok', '2026-12-04'),
    fila('d', 'instagram', '2026-12-03', 'Ya resumido'),
  ];
  assert.deepEqual(app.elegirReintentos(filas, almacenFalso(), 0), ['c', 'a']);
});

test('respeta la espera, el máximo por link y el máximo por vez', () => {
  const almacen = almacenFalso();
  const filas = Array.from({ length: 8 }, (_, i) => fila(`f${i}`, 'instagram', `2026-12-0${i + 1}`));
  const primera = app.elegirReintentos(filas, almacen, 0);
  assert.equal(primera.length, 5);
  primera.forEach((id) => app.anotarReintento(almacen, id, 0));

  // A los 5 minutos solo salen los que nunca se intentaron.
  assert.deepEqual(app.elegirReintentos(filas, almacen, 5 * MIN).sort(), ['f0', 'f1', 'f2']);

  // Tras 6 intentos, un link no se vuelve a intentar.
  for (let i = 1; i <= 6; i++) app.anotarReintento(almacen, 'f0', i * 20 * MIN);
  assert.ok(!app.elegirReintentos(filas, almacen, 999 * MIN).includes('f0'));
});

test('olvida los links ya resumidos y tolera un registro dañado', () => {
  const almacen = almacenFalso();
  app.anotarReintento(almacen, 'x', 0);
  app.elegirReintentos([fila('y', 'instagram', '2026-12-01')], almacen, 0);
  assert.deepEqual(Object.keys(JSON.parse(almacen.datos['linkkeeper.reintentos'])), []);

  almacen.setItem('linkkeeper.reintentos', '{roto');
  assert.deepEqual(app.elegirReintentos([fila('y', 'instagram', '2026-12-01')], almacen, 0), ['y']);
});
