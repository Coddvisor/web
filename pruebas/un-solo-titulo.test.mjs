// Cada artículo tiene un solo título: el que pone la página (src/pages/blog/[slug].astro) con el
// `titulo` de su encabezado, como h1. Si el texto del artículo repite el título con «# …», la página
// sale con dos h1 iguales, uno debajo del otro: la persona lee el título dos veces y Google no sabe
// cuál es el principal. Hasta el 13-dic-2026 siete artículos lo repetían.
// Esta prueba falla si un artículo tiene en su texto (fuera del encabezado y de los bloques de código)
// una línea que empieza con «# ». Los subtítulos van con «## ».

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const CARPETA = new URL('../src/articulos/', import.meta.url);

/** Las líneas «# …» del texto de un artículo, sin contar su encabezado ni sus bloques de código. */
export function titulosRepetidos(texto) {
  const cuerpo = texto.replace(/^---\n[\s\S]*?\n---\n/, '');
  let enCodigo = false;
  const salida = [];
  for (const linea of cuerpo.split('\n')) {
    if (/^\s*(```|~~~)/.test(linea)) enCodigo = !enCodigo;
    else if (!enCodigo && linea.startsWith('# ')) salida.push(linea);
  }
  return salida;
}

test('ejemplo: atrapa el título repetido, no el encabezado, los subtítulos ni el código', () => {
  assert.deepEqual(titulosRepetidos('---\ntitulo: "A"\n# nota del encabezado\n---\n# A\n\nTexto.\n'), ['# A']);
  assert.deepEqual(titulosRepetidos('---\ntitulo: "A"\n---\nTexto.\n\n## Un subtítulo\n'), []);
  assert.deepEqual(titulosRepetidos('---\ntitulo: "A"\n---\n```\n# un comentario de código\n```\n'), []);
});

test('ningún artículo repite su título con «# » en el texto', () => {
  const malos = readdirSync(CARPETA).filter((n) => n.endsWith('.md'))
    .flatMap((n) => titulosRepetidos(readFileSync(new URL(n, CARPETA), 'utf8')).map((l) => `${n}: ${l}`));
  assert.deepEqual(malos, []);
});
