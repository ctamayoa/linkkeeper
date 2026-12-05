// Pruebas del backend: carga Code.gs en Node con los servicios de Google simulados.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const CODIGO = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8');
const TOKEN = 'token-de-prueba-0123456789abcdef';

function hojaFalsa() {
  const datos = [];
  // Igual que Sheets: el apóstrofo inicial no forma parte del valor guardado.
  const guardar = (v) => (typeof v === 'string' && v[0] === "'" ? v.slice(1) : v);
  return {
    datos,
    crudos: [],
    getLastRow: () => datos.length,
    setFrozenRows() {},
    appendRow(fila) { this.crudos.push(fila); datos.push(fila.map(guardar)); },
    deleteRow(n) { datos.splice(n - 1, 1); },
    getRange(f, c, nf, nc) {
      const hoja = this;
      return {
        getValues: () => datos.slice(f - 1, f - 1 + nf).map((r) => r.slice(c - 1, c - 1 + nc)),
        setValues(v) {
          v.forEach((r, i) => { hoja.crudos.push(r); datos[f - 1 + i] = r.map(guardar); });
        },
      };
    },
  };
}

function respuesta(codigo, cuerpo = '', cabeceras = {}) {
  return {
    getResponseCode: () => codigo,
    getContentText: () => (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)),
    getHeaders: () => cabeceras,
  };
}

const iaOk = (extra = {}) => respuesta(200, {
  content: [{ type: 'text', text: JSON.stringify({
    titulo: 'Agentes con Claude', resumen: 'Enseña a crear agentes. Sirve para automatizar.',
    categoria: 'Prompts', etiquetas: ['IA', 'claude', 'agentes'], ...extra,
  }) }],
});

const oembedOk = (titulo) => respuesta(200, { title: titulo, author_name: 'creador' });

function entorno(red = () => respuesta(404)) {
  const hojas = {};
  const pedidos = [];
  let n = 0;
  const ctx = {
    console: { log() {}, warn() {}, error() {} },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({
        getSheetByName: (x) => hojas[x] || null,
        insertSheet: (x) => (hojas[x] = hojaFalsa()),
      }),
      flush() {},
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => ({ APP_TOKEN: TOKEN, ANTHROPIC_API_KEY: 'clave-falsa' }[k]),
      }),
    },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Utilities: { getUuid: () => `${String(++n).padStart(8, '0')}-aaaa-bbbb`, sleep() {} },
    UrlFetchApp: {
      fetch(url, opciones) { pedidos.push({ url, opciones }); return red(url, opciones); },
    },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (t) => ({ setMimeType: () => t }),
    },
  };
  vm.createContext(ctx);
  vm.runInContext(CODIGO, ctx);
  ctx.setup();
  const post = (cuerpo) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ token: TOKEN, ...cuerpo }) } }));
  return { ctx, hojas, pedidos, post };
}

const redNormal = (titulo = 'Cómo crear agentes con Claude paso a paso #ia') => (url) => {
  if (url.startsWith('https://www.tiktok.com/oembed')) return oembedOk(titulo);
  if (url.startsWith('https://api.anthropic.com')) return iaOk();
  return respuesta(404);
};

const VIDEO = 'https://www.tiktok.com/@creador/video/123';

test('token incorrecto o ausente: rechaza todo', () => {
  const { post, hojas } = entorno(redNormal());
  for (const token of ['otro', undefined, TOKEN.slice(0, -1) + 'x']) {
    assert.deepEqual(post({ action: 'add', url: VIDEO, token }), { ok: false, error: 'unauthorized' });
  }
  assert.equal(hojas.Links.datos.length, 1);
});

test('add: fila completa con título, resumen y categoría', () => {
  const { post } = entorno(redNormal());
  const r = post({ action: 'add', url: `Mira esto ${VIDEO}?is_from_webapp=1&utm_source=x` });
  assert.equal(r.ok, true);
  assert.equal(r.row.url, VIDEO);
  assert.equal(r.row.titulo, 'Agentes con Claude');
  assert.equal(r.row.categoria, 'Prompts');
  assert.equal(r.row.etiquetas, 'ia, claude, agentes');
  assert.equal(r.row.autor, 'creador');
  assert.equal(r.row.info_pobre, false);
  assert.equal(post({ action: 'list' }).rows.length, 1);
});

test('link corto se resuelve y el duplicado no crea otra fila', () => {
  const base = redNormal();
  const { post } = entorno((url) => (url.startsWith('https://vm.tiktok.com')
    ? respuesta(301, '', { Location: `${VIDEO}?_t=abc` })
    : base(url)));
  assert.equal(post({ action: 'add', url: 'https://vm.tiktok.com/ZM123/' }).row.url, VIDEO);
  const otra = post({ action: 'add', url: VIDEO });
  assert.equal(otra.duplicate, true);
  assert.equal(post({ action: 'list' }).rows.length, 1);
});

test('link corto no sigue redirecciones fuera de TikTok', () => {
  const { post, pedidos } = entorno((url) => (url.startsWith('https://vm.tiktok.com')
    ? respuesta(302, '', { Location: 'http://169.254.169.254/latest' })
    : respuesta(404)));
  assert.equal(post({ action: 'add', url: 'https://vm.tiktok.com/ZM1' }).ok, true);
  assert.ok(!pedidos.some((p) => p.url.includes('169.254')));
});

test('direcciones internas o raras se rechazan sin pedir nada', () => {
  const { post, pedidos } = entorno();
  for (const url of ['http://localhost/x', 'http://127.0.0.1/', 'http://10.0.0.1/a', 'https://user@tiktok.com/x',
    'https://servidor.internal/a', 'https://tiktok.com:8080/x', 'no es un link', 'ftp://tiktok.com/a']) {
    assert.deepEqual(post({ action: 'add', url }), { ok: false, error: 'invalid_url' }, url);
  }
  assert.equal(pedidos.length, 0);
});

test('un dominio parecido no cuenta como TikTok', () => {
  const { ctx } = entorno();
  assert.equal(ctx.plataformaDe_('eviltiktok.com'), 'otra');
  assert.equal(ctx.plataformaDe_('tiktok.com.malo.com'), 'otra');
});

test('Reel bloqueado: se guarda como Sin procesar y no llama a la IA', () => {
  const { post, pedidos } = entorno(() => respuesta(429));
  const r = post({ action: 'add', url: 'https://instagram.com/reels/AbC_1/?igsh=xyz' });
  assert.equal(r.ok, true);
  assert.equal(r.row.url, 'https://www.instagram.com/reel/AbC_1');
  assert.equal(r.row.titulo, 'Sin procesar');
  assert.equal(r.row.info_pobre, true);
  assert.ok(!pedidos.some((p) => p.url.includes('anthropic')));
});

test('Instagram con metaetiquetas: extrae autor y texto', () => {
  const html = '<meta property="og:title" content="Ana on Instagram: &quot;x&quot;">' +
    '<meta property="og:description" content="10 likes, 2 comments - ana.dev on May 1, 2026: &quot;Tres prompts para ordenar tu semana&quot;.">';
  const { post, pedidos } = entorno((url) => (url.includes('anthropic') ? iaOk() : respuesta(200, html)));
  const r = post({ action: 'add', url: 'https://www.instagram.com/p/XYZ/' });
  assert.equal(r.row.autor, 'Ana');
  assert.equal(r.row.info_pobre, false);
  const enviado = JSON.parse(JSON.parse(pedidos.at(-1).opciones.payload).messages[0].content);
  assert.equal(enviado.video.descripcion, 'Tres prompts para ordenar tu semana');
});

test('descripción solo con hashtags marca info_pobre', () => {
  const { post } = entorno(redNormal('#ia #claude 🔥🔥🔥 #parati'));
  assert.equal(post({ action: 'add', url: VIDEO }).row.info_pobre, true);
});

test('JSON roto: reintenta una vez y guarda Sin procesar', () => {
  const { post, pedidos } = entorno((url) => (url.includes('anthropic')
    ? respuesta(200, { content: [{ type: 'text', text: 'no soy json' }] })
    : oembedOk('Un texto suficientemente largo para resumir')));
  const r = post({ action: 'add', url: VIDEO });
  assert.equal(r.row.titulo, 'Sin procesar');
  assert.equal(pedidos.filter((p) => p.url.includes('anthropic')).length, 2);
});

test('si todo falla después de reservar, el link no se pierde', () => {
  const { post } = entorno((url) => {
    if (url.includes('anthropic')) throw new Error('sin red');
    throw new Error('sin red');
  });
  const r = post({ action: 'add', url: VIDEO });
  assert.equal(r.ok, true);
  assert.equal(post({ action: 'list' }).rows[0].url, VIDEO);
});

test('categoría inventada por la IA pasa a Otros', () => {
  const { post } = entorno((url) => (url.includes('anthropic')
    ? iaOk({ categoria: 'Inventada', etiquetas: ['a', 'b', 'c', 'd', 'e', 'f'] })
    : oembedOk('Un texto suficientemente largo para resumir')));
  const r = post({ action: 'add', url: VIDEO });
  assert.equal(r.row.categoria, 'Otros');
  assert.equal(r.row.etiquetas.split(', ').length, 5);
});

test('texto que parece fórmula se escribe como texto', () => {
  const { post, hojas } = entorno((url) => (url.includes('anthropic')
    ? iaOk({ titulo: '=IMPORTXML("http://malo.com","//a")' })
    : oembedOk('Un texto suficientemente largo para resumir')));
  post({ action: 'add', url: VIDEO });
  // La primera escritura son los encabezados fijos de setup().
  for (const fila of hojas.Links.crudos.slice(1)) {
    for (const v of fila) assert.ok(typeof v !== 'string' || v === '' || v[0] === "'");
  }
});

test('sin oEmbed, el autor de TikTok sale del link', () => {
  const html = '<meta property="og:description" content="Un texto suficientemente largo para resumir">';
  const { post } = entorno((url) => {
    if (url.includes('anthropic')) return iaOk();
    return url.includes('oembed') ? respuesta(400) : respuesta(200, html);
  });
  assert.equal(post({ action: 'add', url: VIDEO }).row.autor, 'creador');
});

test('update y delete', () => {
  const { post } = entorno(redNormal());
  const { id } = post({ action: 'add', url: VIDEO }).row;
  const u = post({ action: 'update', id, estado: 'probado', notas: '=1+1', url: 'https://otro.com', info_pobre: true });
  assert.equal(u.row.estado, 'probado');
  assert.equal(u.row.notas, '=1+1');
  assert.equal(u.row.url, VIDEO);
  assert.equal(u.row.info_pobre, false);
  assert.equal(post({ action: 'update', id, estado: 'raro' }).error, 'bad_request');
  assert.equal(post({ action: 'update', id, categoria: 'No existe' }).error, 'bad_request');
  assert.equal(post({ action: 'update', id: 'nada', estado: 'probado' }).error, 'not_found');
  assert.equal(post({ action: 'delete', id: 'nada' }).error, 'not_found');
  assert.equal(post({ action: 'delete' }).error, 'bad_request');
  assert.equal(post({ action: 'delete', id }).ok, true);
  assert.equal(post({ action: 'list' }).rows.length, 0);
});

test('reprocess: resume una fila Sin procesar sin pisar lo puesto a mano', () => {
  let conRed = false;
  const base = redNormal();
  const { post, pedidos } = entorno((url) => (conRed ? base(url) : respuesta(500)));
  const { id } = post({ action: 'add', url: VIDEO }).row;
  const sinSuerte = post({ action: 'reprocess', id });
  assert.equal(sinSuerte.resumido, false);
  assert.equal(sinSuerte.row.titulo, 'Sin procesar');

  post({ action: 'update', id, estado: 'probado', notas: 'mía', etiquetas: 'propia' });
  conRed = true;
  const r = post({ action: 'reprocess', id });
  assert.equal(r.resumido, true);
  assert.equal(r.row.titulo, 'Agentes con Claude');
  assert.equal(r.row.categoria, 'Prompts');
  assert.equal(r.row.etiquetas, 'propia');
  assert.equal(r.row.notas, 'mía');
  assert.equal(r.row.estado, 'probado');
  assert.equal(r.row.info_pobre, false);
  assert.equal(post({ action: 'list' }).rows.length, 1);

  // Ya resumida: no vuelve a gastar en la IA.
  const antes = pedidos.length;
  assert.equal(post({ action: 'reprocess', id }).resumido, false);
  assert.equal(pedidos.length, antes);
});

test('reprocess con nota: resume lo escrito sin pedir la página', () => {
  let iaCaida = true;
  const { post, pedidos } = entorno((url) => {
    if (url.startsWith('https://api.anthropic.com')) return iaCaida ? respuesta(500) : iaOk();
    return respuesta(500);
  });
  const { id } = post({ action: 'add', url: 'https://www.facebook.com/share/r/abc' }).row;
  const nota = '=HYPERLINK("x") Enseña a crear agentes con Claude para automatizar tareas';

  // La IA falla: la nota no se pierde.
  const falla = post({ action: 'reprocess', id, nota });
  assert.equal(falla.resumido, false);
  assert.equal(falla.row.notas, nota);
  assert.equal(falla.row.titulo, 'Sin procesar');

  iaCaida = false;
  const paginas = pedidos.filter((p) => !p.url.startsWith('https://api.anthropic.com')).length;
  const r = post({ action: 'reprocess', id, nota });
  assert.equal(r.resumido, true);
  assert.equal(r.row.titulo, 'Agentes con Claude');
  assert.equal(r.row.info_pobre, false);
  // No se volvió a pedir la página: solo se llamó a la IA, con la nota como dato.
  assert.equal(pedidos.filter((p) => !p.url.startsWith('https://api.anthropic.com')).length, paginas);
  const ultimo = JSON.parse(pedidos[pedidos.length - 1].opciones.payload);
  assert.equal(JSON.parse(ultimo.messages[0].content).video.descripcion, nota);

  assert.equal(post({ action: 'reprocess', id, nota: 5 }).error, 'bad_request');
});

test('reprocess con nota: resume aunque tenga título propio y lo conserva', () => {
  const { post } = entorno((url) => (url.startsWith('https://api.anthropic.com') ? iaOk() : respuesta(500)));
  const { id } = post({ action: 'add', url: 'https://www.instagram.com/reel/abc' }).row;
  post({ action: 'update', id, titulo: 'Skill anima fotos' });
  // Sin nota no se toca una fila con título propio.
  assert.equal(post({ action: 'reprocess', id }).resumido, false);
  const r = post({ action: 'reprocess', id, nota: 'Anima tu foto con un video de 5 segundos con este skill' });
  assert.equal(r.resumido, true);
  assert.equal(r.row.titulo, 'Skill anima fotos');
  assert.equal(r.row.resumen, 'Enseña a crear agentes. Sirve para automatizar.');
});

test('reprocess: id desconocido o link manipulado en la hoja', () => {
  const { post, pedidos, hojas } = entorno(() => respuesta(500));
  assert.equal(post({ action: 'reprocess' }).error, 'bad_request');
  assert.equal(post({ action: 'reprocess', id: 'nada' }).error, 'not_found');
  const { id } = post({ action: 'add', url: VIDEO }).row;
  hojas.Links.datos[1][2] = 'http://169.254.169.254/latest';
  const antes = pedidos.length;
  assert.equal(post({ action: 'reprocess', id }).error, 'invalid_url');
  assert.equal(pedidos.length, antes);
});

test('diagnosticar: no llama a la IA ni cambia la hoja', () => {
  const { ctx, post, pedidos, hojas } = entorno((url) => {
    if (url.includes('facebook.com')) return respuesta(400, '<title>Error</title>');
    return respuesta(500);
  });
  post({ action: 'add', url: 'https://www.facebook.com/share/r/abc' });
  const antes = JSON.stringify(hojas.Links.datos);
  const n = pedidos.length;
  ctx.diagnosticar();
  assert.ok(pedidos.length > n);
  assert.ok(pedidos.slice(n).every((p) => !p.url.startsWith('https://api.anthropic.com')));
  assert.equal(JSON.stringify(hojas.Links.datos), antes);
});

test('config devuelve las categorías y los errores no filtran detalles', () => {
  const { ctx, post, hojas } = entorno();
  assert.equal(post({ action: 'config' }).categorias.length, 6);
  assert.deepEqual(JSON.parse(ctx.doPost({ postData: { contents: '{roto' } })), { ok: false, error: 'bad_request' });
  delete hojas.Links;
  assert.deepEqual(post({ action: 'list' }), { ok: false, error: 'server_error' });
});
