// Las herramientas gratis con la calma de la guía de marca v6 (secciones 4, 5, 7, 8 y 11):
// - un solo bloque fuerte por página, el cierre cobalto: el resultado (.igv-res) y la cuenta de la
//   guía (.escena) van en claro, con colores que se leen (texto 4,5 a 1, gráficos 3 a 1);
// - las letras crecen por escalones (@media), nunca con el ancho de la ventana (vw);
// - un solo botón ámbar por página (el del cierre); lo demás es secundario;
// - las casillas tienen un tamaño que se toca con el dedo.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const HOJA = 'public/herramientas/herramienta.css';
const PAGINAS = readdirSync(new URL('../src/pages/herramientas/', import.meta.url))
  .filter((f) => f.endsWith('.astro')).map((f) => `src/pages/herramientas/${f}`);

/** Cada hoja: herramienta.css y el <style> de cada página de herramientas. */
const HOJAS = [
  { donde: HOJA, css: sinComentarios(leer(HOJA)) },
  ...PAGINAS.flatMap((p) => [...leer(p).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
    .map((m) => ({ donde: p, css: sinComentarios(m[1]) }))),
];

/** Las reglas de una hoja como { selector, cuerpo }, también las que están dentro de @media. */
function reglas(css) {
  const salida = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1].trim().replace(/^@media[^{]*$/, '').trim();
    salida.push({ selector, cuerpo: m[2] });
  }
  return salida;
}

// Los dibujos de marca pueden llevar el cobalto de fondo: el gato y el teléfono.
const DIBUJOS = /escena-gato|\.tel\b/;

test('ninguna caja de las herramientas lleva el cobalto de fondo (el cierre es el único bloque fuerte)', () => {
  const malas = HOJAS.flatMap(({ donde, css }) => reglas(css)
    .filter(({ selector, cuerpo }) => /background(-color)?\s*:[^;]*var\(--cobalto\)/.test(cuerpo) && !DIBUJOS.test(selector))
    .map(({ selector }) => `${donde}: ${selector}`));
  assert.deepEqual(malas, [], 'pase estas cajas al claro (--seccion-alterna, --superficie o --tarjeta)');
});

test('el resultado y la cuenta de la guía no usan los colores pensados para el cobalto', () => {
  const css = sinComentarios(leer(HOJA));
  const oscuros = ['--cobalto-2', '--linea-oscura', '--borde-oscuro', '--texto-claro-2', '--linea-clara', '--celeste-claro'];
  const malas = reglas(css)
    .filter(({ selector }) => /igv-res|escena|ecu-|comp-mini|costo-cal|barra-rep|leyenda-rep/.test(selector))
    .flatMap(({ selector, cuerpo }) => oscuros.filter((v) => cuerpo.includes(`var(${v})`)).map((v) => `${selector}: ${v}`));
  assert.deepEqual(malas, []);
});

test('ninguna letra de las herramientas crece con el ancho de la ventana (vw)', () => {
  const malas = HOJAS.flatMap(({ donde, css }) => reglas(css).flatMap(({ selector, cuerpo }) =>
    [...cuerpo.matchAll(/(?:^|;)\s*(font(?:-size)?)\s*:([^;]*)/g)]
      .filter((d) => /\d\s*vw\b|[^a-z-]vw\b/.test(d[2]))
      .map((d) => `${donde}: ${selector} { ${d[1]}:${d[2].trim()} }`)));
  assert.deepEqual(malas, [], 'use --letra-* y escalones con @media (48rem, 64rem)');
});

/** Botones ámbar en un HTML: class="btn" o que empieza por "btn ", sin btn-2 ni el llamado del menú. */
function ambar(html) {
  return [...html.matchAll(/class="([^"]*)"/g)].map((m) => m[1].trim().split(/\s+/))
    .filter((c) => c[0] === 'btn' && !c.includes('btn-2') && !c.includes('menu-llamado') && !c.includes('saltar'));
}

test('cada página de herramientas, en su fuente, deja el ámbar al cierre', () => {
  for (const p of PAGINAS) {
    const fuente = leer(p);
    const propios = ambar(fuente).length + (/<CierreFuerte\b/.test(fuente) ? 1 : 0);
    assert.ok(propios <= 1, `${p}: ${propios} botones ámbar; el principal es uno solo`);
  }
});

const DIST = new URL('../dist/herramientas/', import.meta.url);
test('cada página de herramientas armada tiene como mucho un botón ámbar', { skip: !existsSync(DIST) && 'sin dist/: corra npm run build' }, () => {
  const carpetas = readdirSync(DIST, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  assert.ok(carpetas.length > 0, 'dist/herramientas no tiene páginas');
  for (const c of carpetas) {
    const ruta = new URL(`${c}/index.html`, DIST);
    if (!existsSync(ruta)) continue;
    const n = ambar(readFileSync(ruta, 'utf8')).length;
    assert.ok(n <= 1, `dist/herramientas/${c}: ${n} botones ámbar`);
  }
});

test('cada casilla de las herramientas tiene tamaño para el dedo (20 px o más) y el color de marca', () => {
  // Las clases cuyo input tiene ancho y alto de 20 px o más y accent-color, en herramienta.css.
  const css = sinComentarios(leer(HOJA));
  const cubiertas = new Set();
  for (const { selector, cuerpo } of reglas(css)) {
    const ancho = /(?:^|;)\s*width\s*:\s*(\d+)px/.exec(cuerpo);
    const alto = /(?:^|;)\s*height\s*:\s*(\d+)px/.exec(cuerpo);
    if (!ancho || !alto || Number(ancho[1]) < 20 || Number(alto[1]) < 20 || !/accent-color\s*:\s*var\(--/.test(cuerpo)) continue;
    for (const s of selector.split(',')) {
      const m = /\.([a-z0-9-]+)\s+input(\[type="?checkbox"?\])?\s*$/.exec(s.trim());
      if (m) cubiertas.add(m[1]);
    }
  }
  const faltan = [];
  for (const p of PAGINAS) {
    for (const m of leer(p).matchAll(/<label class="([^"]+)"[^>]*>\s*<input type="checkbox"/g)) {
      const clases = m[1].split(/\s+/);
      if (!clases.some((c) => cubiertas.has(c))) faltan.push(`${p}: label.${clases.join('.')}`);
    }
    const sueltas = [...leer(p).matchAll(/<input type="checkbox"/g)].length;
    const conLabel = [...leer(p).matchAll(/<label class="[^"]+"[^>]*>\s*<input type="checkbox"/g)].length;
    assert.equal(sueltas, conLabel, `${p}: una casilla sin su <label class="…"> alrededor`);
  }
  assert.deepEqual(faltan, []);
});

// Los colores que el resultado y la cuenta usan ahora, medidos sobre su fondo claro (y en oscuro).
const COLORES = sinComentarios(leer('public/colores.css'));
function bloque(selector) {
  const abre = COLORES.indexOf('{', COLORES.indexOf(selector));
  return Object.fromEntries([...COLORES.slice(abre + 1, COLORES.indexOf('}', abre)).matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}
const CLARO = bloque(':root');
const OSCURO = { ...CLARO, ...bloque('[data-tema="oscuro"]') };
const hex = (t, n) => { const v = t[n]; const r = /^var\((--[a-z0-9-]+)\)$/.exec(v); return r ? hex(t, r[1]) : v; };
function contraste(a, b) {
  const luz = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test('el resultado y la cuenta en claro: texto 4,5 a 1 y gráficos 3 a 1, en los dos temas', () => {
  const fondos = ['--superficie', '--tarjeta'];
  const textos = ['--tinta', '--texto-2', '--texto-3', '--resalte', '--grafico-hoy', '--correcto'];
  const graficos = ['--resalte', '--grafico', '--grafico-hoy', '--texto-3'];
  // El rótulo dentro de cada tramo de la barra va en --tarjeta sobre el color del tramo.
  const tramos = ['--resalte', '--grafico-hoy', '--texto-3'];
  const faltan = [];
  for (const [nombre, t] of [['claro', CLARO], ['oscuro', OSCURO]]) {
    for (const f of fondos) {
      for (const x of textos) { const r = contraste(hex(t, x), hex(t, f)); if (r < 4.5) faltan.push(`${nombre}: ${x} sobre ${f} ${r.toFixed(2)}`); }
      for (const g of graficos) { const r = contraste(hex(t, g), hex(t, f)); if (r < 3) faltan.push(`${nombre}: gráfico ${g} sobre ${f} ${r.toFixed(2)}`); }
    }
    for (const g of tramos) { const r = contraste(hex(t, '--tarjeta'), hex(t, g)); if (r < 4.5) faltan.push(`${nombre}: --tarjeta sobre el tramo ${g} ${r.toFixed(2)}`); }
    const r = contraste(hex(t, '--aviso'), hex(t, '--aviso-fondo'));
    if (r < 4.5) faltan.push(`${nombre}: --aviso sobre --aviso-fondo ${r.toFixed(2)}`);
  }
  assert.deepEqual(faltan, []);
});

test('el resultado y la cuenta usan esos papeles del claro', () => {
  const css = sinComentarios(leer(HOJA));
  const cuerpo = (sel) => reglas(css).filter((r) => r.selector === sel).map((r) => r.cuerpo).join(';');
  assert.match(cuerpo('.igv-res'), /background:var\(--(seccion-alterna|superficie)\)/);
  assert.match(cuerpo('.igv-res'), /border:1px solid var\(--borde\)/);
  assert.match(cuerpo('.escena'), /background:var\(--(seccion-alterna|superficie)\)/);
  assert.match(cuerpo('.escena'), /border:1px solid var\(--borde\)/);
  assert.match(cuerpo('.ecu-l .ok'), /color:var\(--correcto\)/);
  assert.match(cuerpo('.comp-mini p.dni'), /background:var\(--aviso-fondo\)/);
  assert.match(cuerpo('.comp-mini p.dni'), /color:var\(--aviso\)/);
  assert.match(leer('src/pages/herramientas/igv.astro'), /<p class="dni"[^>]*><i aria-hidden="true">▲<\/i>/);
});

test('las barras de la balanza del cierre usan colores de gráfico, que llegan a 3 a 1 en los dos temas', () => {
  const css = sinComentarios(leer(HOJA));
  const fondoDe = (sel) => /background:var\((--[a-z0-9-]+)\)/.exec(reglas(css).filter((r) => r.selector === sel).map((r) => r.cuerpo).join(';'))?.[1];
  const faltan = [];
  for (const sel of ['.pista--deb .pista span', '.pista--hay .pista span']) {
    const color = fondoDe(sel);
    if (!color) { faltan.push(`${sel}: sin fondo por variable`); continue; }
    for (const [nombre, t] of [['claro', CLARO], ['oscuro', OSCURO]]) {
      if (!/^#[0-9A-Fa-f]{6}$/.test(hex(t, color) ?? '')) { faltan.push(`${nombre}: ${sel} usa ${color}, que no es un color con tema en colores.css`); continue; }
      const r = contraste(hex(t, color), hex(t, '--superficie'));
      if (r < 3) faltan.push(`${nombre}: ${sel} (${color}) sobre --superficie ${r.toFixed(2)}`);
    }
  }
  assert.deepEqual(faltan, []);
});
