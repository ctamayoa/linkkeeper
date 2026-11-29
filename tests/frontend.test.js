// Pruebas de la lógica de la interfaz que no necesita navegador.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = require('../app.js');

const fila = (extra) => ({
  titulo: '', resumen: '', etiquetas: '', autor: '', categoria: 'Otros',
  plataforma: 'tiktok', estado: 'pendiente', fecha: '2026-01-01T00:00:00Z', ...extra,
});

test('buscar ignora tildes y mayúsculas y mira título, resumen, etiquetas y autor', () => {
  const filas = [fila({ titulo: 'Automatización con Claude', autor: 'ana' })];
  const buscar = (texto) => app.filtrar(filas, { texto }).length;
  assert.equal(buscar('AUTOMATIZACION'), 1);
  assert.equal(buscar('claude ana'), 1);
  assert.equal(buscar('claude pedro'), 0);
});

test('los filtros se combinan y lo más nuevo va primero', () => {
  const filas = [
    fila({ titulo: 'viejo' }),
    fila({ titulo: 'nuevo', fecha: '2026-05-01T00:00:00Z' }),
    fila({ titulo: 'ig', plataforma: 'instagram' }),
    fila({ titulo: 'hecho', estado: 'probado' }),
  ];
  const r = app.filtrar(filas, { estado: 'pendiente', plataforma: 'tiktok' });
  assert.deepEqual(r.map((f) => f.titulo), ['nuevo', 'viejo']);
});

test('la dirección del backend solo puede ser de Apps Script', () => {
  assert.ok(app.urlBackendValida('https://script.google.com/macros/s/AKfy_c-1/exec'));
  assert.ok(app.urlBackendValida('https://script.google.com/a/macros/empresa.com/s/AKfy/exec'));
  for (const mala of ['http://script.google.com/macros/s/A/exec', 'https://malo.com/macros/s/A/exec',
    'https://script.google.com.malo.com/macros/s/A/exec', 'https://script.google.com/macros/s/A/dev', '']) {
    assert.equal(app.urlBackendValida(mala), false, mala);
  }
});

test('solo se abren links http y se extrae el link de un texto compartido', () => {
  assert.equal(app.linkSeguro('javascript:alert(1)'), '');
  assert.equal(app.linkSeguro('data:text/html,x'), '');
  assert.equal(app.extraerLink('Mira https://vm.tiktok.com/ZM1/ ya'), 'https://vm.tiktok.com/ZM1/');
  assert.equal(app.extraerLink('sin link'), '');
});

test('un error desconocido no se muestra crudo', () => {
  assert.equal(app.mensajeDeError('TypeError: x'), app.mensajeDeError('server_error'));
});

test('la interfaz no inserta HTML', () => {
  const codigo = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  assert.doesNotMatch(codigo, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/);
});
