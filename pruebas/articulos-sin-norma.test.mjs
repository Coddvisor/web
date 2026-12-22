// Un artículo de puro consejo (cómo recibir a quien empieza, qué poner en el cartel) no se comparó con
// ninguna norma: la página no puede decir «Verificada contra la norma». Lo dice solo el artículo que
// trae la fecha `verificada`, y esa fecha va siempre con sus `fuentes`: ni fuentes sin fecha, ni fecha
// sin fuentes (LEEME, «Artículos del blog sin calculadora»).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const SITIO = new URL('../', import.meta.url);
const leer = (ruta) => readFileSync(new URL(ruta, SITIO), 'utf8');
const articulos = readdirSync(new URL('src/articulos/', SITIO)).filter((n) => n.endsWith('.md')).map((n) => {
  const encabezado = leer('src/articulos/' + n).split('\n---\n')[0];
  return {
    nombre: n.replace(/\.md$/, ''),
    verificada: /^verificada:/m.test(encabezado),
    fuentes: /^fuentes:/m.test(encabezado),
  };
});

test('la plantilla pinta «Verificada contra la norma» solo si el artículo trae esa fecha', () => {
  const plantilla = leer('src/pages/blog/[slug].astro');
  assert.match(plantilla, /\{a\.verificada && \(\s*<div class="verificada">/);
});

test('la fecha de verificación y las fuentes van juntas', () => {
  assert.deepEqual(articulos.filter((a) => a.verificada !== a.fuentes).map((a) => a.nombre), []);
});

const pagina = (nombre) => new URL(`dist/blog/${nombre}/index.html`, SITIO);
const sinDist = !articulos.every((a) => existsSync(pagina(a.nombre))) && 'sin dist/: corra npm run build';

test('en la página armada, la frase sale en los verificados y no en los demás', { skip: sinDist }, () => {
  for (const a of articulos) {
    const html = readFileSync(pagina(a.nombre), 'utf8');
    assert.equal(/Verificada contra la norma el/.test(html), a.verificada, a.nombre);
  }
});
