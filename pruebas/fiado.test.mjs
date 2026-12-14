// El fiado: la guía «Cómo llevar el fiado de su negocio» (src/articulos/fiado.md) y su hoja para
// imprimir (/herramientas/hoja-de-fiado/).
//
// Lo que se cuida:
// - la hoja trae sus columnas, con las mismas palabras del cuaderno del fiado de «Cómo anotar las
//   ventas» (Fecha, Fió, Pagó, Debe), más lo que se llevó y la firma. Una hoja es de un solo cliente:
//   lo que debe solo se puede sumar persona por persona;
// - las columnas viven en un solo lugar (la lista de la página), no escritas a mano en la tabla;
// - la guía lleva a la hoja, y la hoja a la guía;
// - lo que se lee en la guía sobre cobrar respeta el Código de Protección y Defensa del Consumidor,
//   arts. 61 y 62: no hay lista de deudores a la vista, ni avisos a terceros.
// Lo armado (dist/) se lee si existe; npm run verificar arma el sitio antes de probar.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const PAGINA = 'src/pages/herramientas/hoja-de-fiado.astro';
const GUIA = 'src/articulos/fiado.md';
const HOJA = '/herramientas/hoja-de-fiado/';
const COLUMNAS = ['Fecha', 'Qué se llevó', 'Fió', 'Pagó', 'Debe', 'Firma'];

/** Los encabezados de columna (<th scope="col">) de la tabla de la hoja, en su orden. */
export const columnas = (html) => {
  const tabla = /<table\b[^>]*class="[^"]*\bhf-tabla\b[^"]*"[^>]*>([\s\S]*?)<\/table>/.exec(html)?.[1] ?? '';
  return [...tabla.matchAll(/<th\b[^>]*scope="col"[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
};

test('ejemplo: así se leen las columnas de la hoja', () => {
  const html = '<table class="hf-tabla"><thead><tr><th scope="col">Fecha</th><th scope="col"><span>Fió</span></th></tr></thead><tbody><tr><th scope="row">x</th></tr></tbody></table>';
  assert.deepEqual(columnas(html), ['Fecha', 'Fió']);
  assert.deepEqual(columnas('<table class="otra"><th scope="col">A</th></table>'), []);
});

test('la hoja de fiado existe y sus columnas salen de una sola lista', () => {
  assert.ok(existsSync(new URL(`../${PAGINA}`, import.meta.url)), `falta ${PAGINA}`);
  const fuente = leer(PAGINA);
  for (const c of COLUMNAS) assert.match(fuente, new RegExp(`titulo: '${c}'`), `la lista de columnas no trae «${c}»`);
  // Un solo <th en toda la página: el de columnas.map(...). Cualquier encabezado escrito a mano,
  // con o sin clase, sería un segundo <th.
  assert.equal((fuente.match(/<th\b/g) ?? []).length, 1, 'las columnas se pintan desde la lista, no a mano');
  assert.match(fuente, /columnas\.map\(\([^)]*\) => <th\b/, 'el único <th sale de columnas.map(...)');
  // La hoja es de un cliente: su nombre va arriba, una vez, junto al tope.
  assert.match(fuente, /data-campo="cliente"/);
  assert.match(fuente, /data-campo="tope"/);
});

const ARMADA = new URL('../dist/herramientas/hoja-de-fiado/index.html', import.meta.url);
test('la hoja armada tiene sus columnas, en orden', { skip: !existsSync(ARMADA) && 'sin dist/: corra npm run build' }, () => {
  assert.deepEqual(columnas(readFileSync(ARMADA, 'utf8')), COLUMNAS);
});

test('la guía del fiado enlaza a la hoja, y la hoja a la guía', () => {
  assert.ok(existsSync(new URL(`../${GUIA}`, import.meta.url)), `falta ${GUIA}`);
  assert.match(leer(GUIA), new RegExp(`\\]\\(${HOJA}\\)`), 'la guía lleva a la hoja');
  assert.match(leer(PAGINA), /href="\/blog\/fiado\/"/, 'la hoja lleva a la guía');
});

test('la guía del fiado tiene su encabezado completo, en Caja, cobros y reclamos, subtema Cobros', () => {
  const encabezado = /^---\n([\s\S]*?)\n---\n/.exec(leer(GUIA))?.[1] ?? '';
  for (const campo of ['titulo', 'resumen', 'categoria', 'subtema', 'lectura', 'publicada', 'verificada', 'cierre', 'enlaces', 'fuentes']) {
    assert.match(encabezado, new RegExp(`^${campo}:`, 'm'), `le falta «${campo}»`);
  }
  assert.match(encabezado, /^categoria: "Caja, cobros y reclamos"$/m);
  assert.match(encabezado, /^subtema: "Cobros"$/m);
});

test('la guía del fiado lleva a sus vecinas y cita la norma del cobro', () => {
  const guia = leer(GUIA);
  for (const destino of ['/herramientas/cierre-de-caja/', '/blog/anotar-ventas/', '/blog/lista-clientes/']) {
    assert.ok(guia.includes(`](${destino}`), `no enlaza a ${destino}`);
  }
  assert.match(guia, /Código de Protección y Defensa del Consumidor \(Ley 29571\), arts?\. .*62/);
});

test('el recordatorio antes del pago cae en un día hábil, como pide el horario de cobro', () => {
  // La guía pide no cobrar sábados, domingos ni feriados (Ley 29571, art. 62, inc. b), también por
  // mensaje. Si el pago es un lunes, «un día antes» cae en domingo: el recordatorio va el último
  // día hábil antes de la fecha, y el mensaje nombra el día en vez de decir «mañana».
  const guia = leer(GUIA);
  assert.doesNotMatch(guia, /un día antes/i, '«un día antes» puede caer en domingo o feriado');
  assert.match(guia, /último día hábil antes/);
  assert.doesNotMatch(guia, /recordarle que mañana/, 'el mensaje no puede dar por hecho que el pago es al día siguiente');
});

test('las guías que hablan del fiado dan el mismo consejo: una hoja por cliente', () => {
  // fiado.md pide una hoja por cliente, no una lista con todos mezclados. Otra guía que diga «una
  // lista de lo que le deben» le daría a la persona el consejo contrario.
  for (const ruta of ['src/articulos/ventas-cliente.md', 'src/articulos/anotar-ventas.md']) {
    const texto = leer(ruta);
    assert.doesNotMatch(texto, /lista de lo que le deben/, `${ruta} aconseja una lista con todos mezclados`);
  }
  assert.ok(leer('src/articulos/ventas-cliente.md').includes(`](${HOJA})`), 'ventas-cliente.md no lleva a la hoja de fiado');
});
