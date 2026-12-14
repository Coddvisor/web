// La guía de la campaña escolar (src/articulos/campana-escolar.md).
//
// Una guía de compras que manda a una página que no existe deja a la persona a media decisión. Y una
// que manda a una página con «noindex» (hoy, la herramienta de inventario por talla y color, que
// todavía no se publica para los buscadores) la lleva a algo que el sitio aún no ofrece al público.
// Por eso cada enlace interno de la guía, en el texto o en su encabezado, tiene que llevar a una
// página armada en dist/ que se deja guardar.
//
// Además, la fecha de inicio de clases de 2027 no estaba publicada cuando se escribió la guía: la
// prueba exige que la guía no la invente («empiezan el 15 de marzo de 2027»).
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

test('la guía no inventa la fecha de inicio de clases de 2027', () => {
  const { content } = parseFrontmatter(readFileSync(ARCHIVO, 'utf8'));
  const frases = content.split(/(?<=[.!?])\s+|\n/).filter((f) => /clases|año escolar/i.test(f));
  const inventadas = frases.filter((f) => /\b\d{1,2} de [a-záéíóú]+ de 2027\b/i.test(f) || /\b(lunes|martes|miércoles|jueves|viernes) \d{1,2} de [a-záéíóú]+\b(?! de 2026)/i.test(f));
  assert.deepEqual(inventadas, [], 'estas frases ponen fecha al inicio de clases de 2027, que no estaba publicada');
});
