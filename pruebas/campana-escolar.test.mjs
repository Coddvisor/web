// La guía de la campaña escolar (src/articulos/campana-escolar.md).
//
// Una guía de compras que manda a una página que no existe deja a la persona a media decisión. Y una
// que manda a una página con «noindex» (hoy, la herramienta de inventario por talla y color, que
// todavía no se publica para los buscadores) la lleva a algo que el sitio aún no ofrece al público.
// Por eso cada enlace interno de la guía, en el texto o en su encabezado, tiene que llevar a una
// página armada en dist/ que se deja guardar.
//
// Además, la guía solo puede poner a las clases las fechas que fija la norma del año escolar 2027
// (R.M. 751-2026-MINEDU): la prueba exige que no invente otra («empiezan el 15 de marzo de 2027»).
//
// Lee lo que dejó `npm run build`: sin dist/, la parte de los enlaces no corre (npm run verificar
// arma el sitio antes de probar, así que ahí siempre corre).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from '@astrojs/internal-helpers/frontmatter';

const ARCHIVO = new URL('../src/articulos/campana-escolar.md', import.meta.url);
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const sinDist = !existsSync(join(DIST, 'index.html')) && 'sin dist/: corra npm run build';

/** Los enlaces internos de un artículo: los del texto ([texto](/ruta/)) y los del encabezado. */
export function enlacesInternos(fuente) {
  const { frontmatter, content } = parseFrontmatter(fuente);
  const delTexto = [...content.matchAll(/\]\((\/[^)\s]*)\)/g)].map((m) => m[1]);
  const delEncabezado = (frontmatter.enlaces || []).map((e) => e.href).filter((h) => h.startsWith('/'));
  return [...new Set([...delTexto, ...delEncabezado])];
}

/** La página armada de una ruta interna, sin el ancla. */
const archivoDe = (ruta) => join(DIST, ruta.split('#')[0], 'index.html');

test('ejemplo: así se leen los enlaces internos', () => {
  const md = '---\ntitulo: "x"\nenlaces:\n  - texto: "a"\n    href: "/herramientas/a/"\n---\nVea [b](/blog/b/) y [c](https://otro.pe/c).';
  assert.deepEqual(enlacesInternos(md), ['/blog/b/', '/herramientas/a/']);
});

test('la guía existe y enlaza al menos tres páginas del sitio', () => {
  assert.ok(existsSync(ARCHIVO), 'falta src/articulos/campana-escolar.md');
  assert.ok(enlacesInternos(readFileSync(ARCHIVO, 'utf8')).length >= 3, 'se esperaban al menos tres enlaces internos');
});

test('cada enlace interno lleva a una página armada que se deja guardar', { skip: sinDist }, () => {
  const malos = [];
  for (const ruta of enlacesInternos(readFileSync(ARCHIVO, 'utf8'))) {
    const archivo = archivoDe(ruta);
    if (!existsSync(archivo)) { malos.push(`${ruta}: no hay página armada`); continue; }
    const robots = /<meta\s+name="robots"\s+content="([^"]*)"/.exec(readFileSync(archivo, 'utf8'))?.[1] ?? '';
    if (/\bnoindex\b/.test(robots)) malos.push(`${ruta}: la página pide «noindex»`);
  }
  assert.deepEqual(malos, []);
});

const MESES = '(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)';

// Las fechas de 2027 que están en la norma: R.M. 751-2026-MINEDU, anexo, num. 5.3.1. Primera semana
// sin clases desde el 1 de marzo, clases desde el 8, vacaciones del 26 de julio al 6 de agosto y
// último día el 17 de diciembre.
const DE_LA_NORMA_2027 = new Set(['1 de marzo', '8 de marzo', '26 de julio', '6 de agosto', '17 de diciembre']);

/**
 * Si una frase sobre las clases o el año escolar pone una fecha de 2027 que no está en la norma.
 * Una fecha «día de mes» sin año se lee como de 2027. La que dice otro año no se juzga aquí.
 */
export function fechaDeClasesInventada(frase) {
  if (!/clases|año escolar/i.test(frase)) return false;
  // «del 2 al 6 de agosto»: el primer día también se juzga, así que se le pone su mes.
  const completa = frase.replace(new RegExp(`\\b(\\d{1,2})( (?:al|y|o|y el|o el) )(\\d{1,2} de ${MESES})`, 'gi'), (_, dia, nexo, fecha, mes) => `${dia} de ${mes}${nexo}${fecha}`);
  // El inicio de clases tiene una sola fecha: el 1 de marzo está en la norma, pero es la semana sin clases.
  const inicio = completa.match(new RegExp(`(?:clases(?: de 2027)? (?:empiezan|comienzan|inician)|inicio de clases)\\D*?(\\d{1,2} de ${MESES})\\b(?! de (?!2027)\\d{4})`, 'i'));
  if (inicio && inicio[1].toLowerCase() !== '8 de marzo') return true;
  const fechas = completa.matchAll(new RegExp(`\\b(\\d{1,2} de ${MESES})\\b(?: de (\\d{4}))?`, 'gi'));
  return [...fechas].some(([, fecha, , año]) => (!año || año === '2027') && !DE_LA_NORMA_2027.has(fecha.toLowerCase()));
}

test('ejemplo: así se reconoce una fecha de clases inventada', () => {
  const inventadas = [
    'Las clases de 2027 empiezan el 15 de marzo.',
    'Las clases empiezan el 15 de marzo.',
    'Las clases empiezan el domingo 14 de marzo.',
    'Las clases empiezan el lunes 15 de marzo de 2027.',
    'Las clases empiezan el 16 de marzo.',
    'No hay clases del 26 de julio al 9 de agosto.',
    'No hay clases del 2 al 6 de agosto.',
    'No hay clases del 19 al 26 de julio.',
    'Las clases empiezan el 15 o el 8 de marzo.',
    'Las clases empiezan el 1 de marzo.',
    'Las clases empiezan el 17 de diciembre.',
  ];
  const publicadas = [
    'Las clases de 2026 empezaron el lunes 16 de marzo de 2026.',
    'Arme su plan de clases con la fecha de 2026 como referencia.',
    'Las clases empiezan el lunes 8 de marzo de 2027.',
    'No hay clases del 26 de julio al 6 de agosto.',
  ];
  assert.deepEqual(inventadas.filter((f) => !fechaDeClasesInventada(f)), []);
  assert.deepEqual(publicadas.filter(fechaDeClasesInventada), []);
});

test('la guía no inventa fechas de clases de 2027', () => {
  const { content } = parseFrontmatter(readFileSync(ARCHIVO, 'utf8'));
  const frases = content.split(/(?<=[.!?])\s+|\n/);
  assert.deepEqual(frases.filter(fechaDeClasesInventada), [], 'estas frases ponen a las clases de 2027 una fecha que no está en la norma');
});

test('la guía dice cuándo empiezan las clases de 2027 y cita la norma', () => {
  const { frontmatter, content } = parseFrontmatter(readFileSync(ARCHIVO, 'utf8'));
  assert.match(content, /lunes 8 de marzo de 2027/);
  assert.ok(frontmatter.fuentes.some((f) => f.norma.includes('R.M. 751-2026-MINEDU')), 'falta la norma del año escolar 2027 en fuentes');
});
