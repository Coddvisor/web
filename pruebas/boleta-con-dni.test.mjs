// «Boleta con DNI desde 2027: qué cambia en su negocio» (src/articulos/boleta-con-dni.md).
//
// El artículo explica al dueño del negocio el aporte por consumo de la Ley 32123 y su reglamento
// (D.S. 189-2025-EF). Las cifras que circulan en los medios no coinciden entre sí, así que todo
// monto, tope, tipo de boleta, fecha y quién paga sale del texto oficial, citado con su artículo.
// Esta prueba cuida lo que una persona no ve al leer:
// - que el encabezado tenga la forma que lee el sistema (guias-del-sitio.mjs de Coddvisor/coddvisor)
//   y la que piden fuentes.test.mjs: cada fuente un par «norma» y «enlace» a una sede oficial;
// - que cite los artículos de donde sale cada regla que escribe;
// - que el tope de 8 UIT no se escriba en soles: la UIT de 2027 todavía no sale, y un monto en
//   soles con la UIT de 2026 sería falso para las boletas de 2027 (D.S. 189-2025-EF, art. 75.3 a);
// - que el artículo y «¿Boleta o factura?» se enlacen entre sí, y que lleve a la calculadora del IGV.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFrontmatter } from '@astrojs/internal-helpers/frontmatter';

const leer = (archivo) => readFileSync(new URL(`../src/articulos/${archivo}`, import.meta.url), 'utf8');
const texto = leer('boleta-con-dni.md');
const { frontmatter: encabezado, content: cuerpo } = parseFrontmatter(texto);
const lineas = /^---\n([\s\S]*?)\n---\n/.exec(texto)?.[1].split('\n') ?? [];

// Las sedes oficiales donde se lee una norma peruana.
const OFICIAL = /^https:\/\/([a-z0-9-]+\.)*(gob\.pe|elperuano\.pe)\//;

test('el encabezado tiene la forma que lee el sistema: una línea, entre comillas dobles', () => {
  for (const clave of ['titulo', 'resumen', 'categoria', 'subtema', 'verificada', 'publicada', 'cierre']) {
    const linea = lineas.find((l) => l.startsWith(`${clave}:`));
    assert.ok(linea, `falta «${clave}»`);
    assert.match(linea, new RegExp(`^${clave}: ".+"$`), `«${clave}» va entre comillas dobles, en una línea`);
  }
  assert.equal(encabezado.categoria, 'SUNAT y comprobantes');
  assert.equal(encabezado.subtema, 'Boletas y facturas');
  assert.match(String(encabezado.verificada), /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(Number.isInteger(encabezado.lectura) && encabezado.lectura > 0, '«lectura» son minutos enteros');
});

test('el título lleva la búsqueda del dueño: boleta con DNI y su negocio', () => {
  assert.match(encabezado.titulo, /boleta con DNI/i);
  assert.match(encabezado.titulo, /negocio/i);
});

test('cada fuente es un par «norma» y «enlace» a una sede oficial', () => {
  assert.ok(Array.isArray(encabezado.fuentes) && encabezado.fuentes.length >= 4);
  for (const fuente of encabezado.fuentes) {
    assert.deepEqual(Object.keys(fuente).sort(), ['enlace', 'norma'], JSON.stringify(fuente));
    assert.match(fuente.norma, /^[^:]+: .+/, `«${fuente.norma}»: primero de dónde sale, después lo que dice`);
    // Una ley, un decreto o un reglamento se cita con su artículo o su disposición; una guía de
    // SUNAT («SUNAT, Orientación...») no tiene artículos.
    if (/^(Ley|D\.S\.|Reglamento)/.test(fuente.norma)) {
      assert.match(fuente.norma.split(':')[0], /arts?\. \d|Disposición/, `«${fuente.norma}»: falta el artículo`);
    }
    assert.match(fuente.enlace, OFICIAL, `${fuente.enlace} no es una sede oficial`);
  }
});

test('cita los artículos de donde sale cada regla que escribe', () => {
  const normas = encabezado.fuentes.map((f) => f.norma).join('\n');
  const debe = [
    [/Ley 32123, arts?\. 35/, 'Ley 32123, art. 35 (el 1 %, el tope, la boleta electrónica con DNI, quién paga)'],
    [/Ley 32123, arts?\. 36/, 'Ley 32123, art. 36 (qué boletas no cuentan)'],
    [/D\.S\. 189-2025-EF.*arts?\. 72/, 'D.S. 189-2025-EF, art. 72 (lo paga el Tesoro Público)'],
    [/D\.S\. 189-2025-EF.*arts?\. 75/, 'D.S. 189-2025-EF, art. 75 (la base, S/ 700, DNI, la UIT del año)'],
    [/D\.S\. 189-2025-EF.*arts?\. 77/, 'D.S. 189-2025-EF, art. 77 (lo que SUNAT tiene al 31 de enero)'],
    [/D\.S\. 189-2025-EF.*Primera Disposición Complementaria Transitoria/, 'D.S. 189-2025-EF, Primera Disposición Complementaria Transitoria (desde el 1 de enero de 2027)'],
  ];
  assert.deepEqual(debe.filter(([patron]) => !patron.test(normas)).map(([, que]) => que), []);
});

test('el tope va en UIT, nunca en soles: la UIT de 2027 todavía no sale', () => {
  assert.match(cuerpo, /8 UIT/);
  // Ningún monto en soles pegado a la UIT («8 UIT (S/ 44,000)», «S/ 440 al año»).
  assert.doesNotMatch(cuerpo, /UIT[^.\n]{0,20}S\/\s?[\d,]+/);
  assert.doesNotMatch(cuerpo, /S\/\s?(440|44,000|3,700)\b/);
});

test('lleva a la calculadora del IGV y a «¿Boleta o factura?», y esta lo enlaza de vuelta', () => {
  assert.ok((encabezado.enlaces || []).some((e) => e.href === '/herramientas/igv/'), 'falta el enlace a /herramientas/igv/ en «enlaces»');
  assert.match(cuerpo, /\]\(\/blog\/boleta-o-factura\/\)/);
  assert.match(cuerpo, /\]\(\/herramientas\/igv\/\)/);
  assert.match(leer('boleta-o-factura.md'), /\]\(\/blog\/boleta-con-dni\/\)/);
});

test('trae de 3 a 5 preguntas frecuentes', () => {
  const seccion = cuerpo.split(/^## Preguntas frecuentes\s*$/m)[1];
  assert.ok(seccion, 'falta la sección «Preguntas frecuentes»');
  const preguntas = seccion.split(/^## /m)[0].match(/^\*\*¿.+\?\*\*$/gm) || [];
  assert.ok(preguntas.length >= 3 && preguntas.length <= 5, `trae ${preguntas.length}`);
});
