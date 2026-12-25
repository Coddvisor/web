// Ningún enlace del sitio lleva a una página que no existe. Recorre las páginas armadas en dist/ y
// comprueba que cada href y src propio apunte a un archivo que el armado dejó. Así, un artículo que
// enlaza una herramienta o una guía que todavía no se publicó detiene la solicitud antes de unirse.
// Se mira lo propio: rutas relativas, «/…» y coddvisor.com con www o sin él, también la imagen de las
// etiquetas <meta> y los url() de las hojas de estilo. Lo de otros sitios no.
// Las mayúsculas cuentan: el disco de una Mac no las distingue y Cloudflare sí.
// /api/… lo atienden las funciones de functions/api/, no un archivo de dist/.
// No ve los enlaces que un programa escribe en el navegador, ni las partes «#…» de una dirección.
// Lee lo que dejó `npm run build`: sin dist/, no corre.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITIO = 'https://www.coddvisor.com';
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const FUNCIONES = fileURLToPath(new URL('../functions/', import.meta.url));
const sinDist = !existsSync(join(DIST, 'index.html')) && 'sin dist/: corra npm run build';

/** Las direcciones que una página pide o enlaza. No cuentan los comentarios ni los programas. */
export function enlaces(html) {
  const limpio = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<(script|style)\b[^>]*>)[\s\S]*?<\/\2\s*>/gi, '$1');
  const etiquetas = [...limpio.matchAll(/<[a-z](?:[^<>"']|"[^"]*"|'[^']*')*>/gi)].map((m) => m[0]);
  return etiquetas.flatMap((etiqueta) => {
    const pedidos = [...etiqueta.matchAll(/\s(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map((m) => m[1] ?? m[2]);
    const meta = /^<meta\b/i.test(etiqueta) && /\scontent\s*=\s*"(https?:\/\/[^"]*)"/i.exec(etiqueta);
    return meta ? [...pedidos, meta[1]] : pedidos;
  });
}

/** Lo que pide una hoja de estilos con url(). No cuentan los comentarios ni lo escrito dentro (data:). */
export const enlacesDeEstilo = (css) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^"')\s]+))\s*\)/gi)]
    .map((m) => m[1] ?? m[2] ?? m[3])
    .filter((u) => !/^(data:|#)/i.test(u));

/** La ruta propia a la que lleva un enlace visto desde `pagina` («/blog/x/»), o null si sale del sitio. */
export function rutaPropia(enlace, pagina) {
  const url = new URL(enlace.replaceAll('&amp;', '&'), SITIO + pagina);
  return /^(www\.)?coddvisor\.com$/.test(url.hostname) ? decodeURIComponent(url.pathname) : null;
}

// Los nombres tal como están escritos en el disco: así las mayúsculas cuentan en cualquier computadora.
const archivos = (raiz) => new Set(!existsSync(raiz) ? [] : readdirSync(raiz, { recursive: true })
  .map((a) => '/' + a.split(sep).join('/')));
const publicados = archivos(DIST);
const funciones = archivos(FUNCIONES);
const existe = (ruta) =>
  ruta.startsWith('/api/')
    ? funciones.has(ruta.replace(/\/$/, '') + '.js')
    : [ruta, ruta.replace(/\/?$/, '/index.html'), ruta.replace(/\/$/, '') + '.html']
      .some((r) => publicados.has(r) && /\.[a-z0-9]+$/i.test(r));

test('ejemplo: así se leen los enlaces de una página', () => {
  const html = '<!-- <a href="/no/"> --><a class="x" href="/a/">A</a><img src=\'b.png\'>'
    + '<script src="/s.js">const t = \'<a href="/tampoco/">\';</script><div data-href="/ni-esta/"></div>';
  assert.deepEqual(enlaces(html), ['/a/', 'b.png', '/s.js']);
  assert.equal(rutaPropia('b.png', '/blog/x/'), '/blog/x/b.png');
  assert.equal(rutaPropia(`${SITIO}/a/?c=1&amp;d=2#e`, '/'), '/a/');
  assert.equal(rutaPropia('https://www.gob.pe/1', '/'), null);
  assert.equal(rutaPropia('mailto:a@b.pe', '/'), null);
  assert.equal(rutaPropia('http://coddvisor.com/a/', '/'), '/a/');
  assert.deepEqual(enlaces('<a title="a > b" href="/a/"><meta content="https://www.coddvisor.com/v.png?v=1"><meta content="width=1">'),
    ['/a/', 'https://www.coddvisor.com/v.png?v=1']);
  assert.deepEqual(enlacesDeEstilo('/* url(/no) */ a{src:url("/f.woff2")} b{x:url(data:a)} c{y:url(z.png)}'), ['/f.woff2', 'z.png']);
});

test('cada enlace propio de cada página y de cada hoja de estilos lleva a algo que existe', { skip: sinDist }, () => {
  const rotos = [];
  let mirados = 0;
  for (const archivo of publicados) {
    const leer = archivo.endsWith('.html') ? enlaces : archivo.endsWith('.css') ? enlacesDeEstilo : null;
    if (!leer) continue;
    const pagina = archivo.replace(/index\.html$/, '');
    for (const enlace of leer(readFileSync(join(DIST, archivo), 'utf8'))) {
      const ruta = rutaPropia(enlace, pagina);
      if (ruta === null) continue;
      mirados++;
      if (!existe(ruta)) rotos.push(`${pagina} enlaza ${enlace}`);
    }
  }
  assert.ok(mirados > 500, `solo se miraron ${mirados} enlaces: la prueba no está leyendo`);
  assert.deepEqual(rotos, [], `enlaces a páginas que no existen:\n${rotos.join('\n')}`);
});
