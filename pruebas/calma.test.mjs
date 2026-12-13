// La calma del sitio (LEEME.md, «La calma: lo que el sitio no usa»; guía de marca, versión 6;
// EX-17 de arquitectura/bases/04-experiencia.md en Coddvisor/coddvisor). Fondos planos, títulos
// de un solo color, nada que brille, nada que se mueva solo y un solo botón ámbar a la vista.
//
// Lee todo lo que pinta el sitio: las hojas de public/ (también las de las herramientas), los
// bloques <style> y los atributos style de src/, y los programas de public/. Cada revisión trae
// primero un ejemplo, para que se vea qué atrapa y qué deja pasar.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITIO = fileURLToPath(new URL('../', import.meta.url));
const archivos = (carpeta, extension) => readdirSync(path.join(SITIO, carpeta), { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && extension.test(e.name))
  .map((e) => path.join(e.parentPath, e.name));
const relativo = (archivo) => path.relative(SITIO, archivo).split(path.sep).join('/');
const leer = (archivo) => readFileSync(archivo, 'utf8');

/** El CSS de cada lugar: una hoja entera, o lo que hay dentro de <style> y de style="…" en una página. */
export function hojasDe(nombre, texto) {
  if (nombre.endsWith('.css')) return [{ donde: nombre, css: texto }];
  const bloques = [...texto.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => ({ donde: `${nombre} <style>`, css: m[1] ?? '' }));
  const enLinea = [...texto.matchAll(/\sstyle="([^"{}]*)"/g)].map((m) => ({ donde: `${nombre} style=""`, css: `[style]{${m[1] ?? ''}}` }));
  return [...bloques, ...enLinea];
}

/** Cada declaración con su selector y las reglas @ que la envuelven (por ejemplo, @media (…)). */
export function declaraciones(css) {
  const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const salida = [];
  const pila = [];
  let i = 0;
  let inicio = 0;
  while (i < sinComentarios.length) {
    const c = sinComentarios[i];
    if (c === '{') {
      pila.push(sinComentarios.slice(inicio, i).trim());
      inicio = i + 1;
    } else if (c === '}' || c === ';') {
      const trozo = sinComentarios.slice(inicio, i).trim();
      const dosPuntos = trozo.indexOf(':');
      if (trozo && dosPuntos > 0 && !trozo.startsWith('@')) {
        const selectores = pila.filter((p) => !p.startsWith('@'));
        salida.push({
          selector: selectores.at(-1) ?? '',
          envoltura: pila.filter((p) => p.startsWith('@')),
          propiedad: trozo.slice(0, dosPuntos).trim().toLowerCase(),
          valor: trozo.slice(dosPuntos + 1).trim(),
        });
      }
      if (c === '}') pila.pop();
      inicio = i + 1;
    }
    i++;
  }
  return salida;
}

const HOJAS = [
  ...archivos('public', /\.css$/).map((a) => ({ donde: relativo(a), css: leer(a) })),
  ...archivos('src', /\.astro$/).flatMap((a) => hojasDe(relativo(a), leer(a))),
];
const TODAS = HOJAS.flatMap(({ donde, css }) => declaraciones(css).map((d) => ({ ...d, donde })));
const PAGINAS = archivos('src', /\.(astro|md)$/).map((a) => ({ donde: relativo(a), texto: leer(a) }));
const PROGRAMAS = archivos('public', /\.js$/).map((a) => ({ donde: relativo(a), texto: leer(a) }));
const mostrar = (d) => `${d.donde}  ${d.selector} { ${d.propiedad}: ${d.valor.slice(0, 70)} }`;

// ---------- Lo que brilla ----------

export const brillos = (decls) => decls.filter((d) =>
  /^(-webkit-)?backdrop-filter$/.test(d.propiedad)
  || (/^(-webkit-)?filter$/.test(d.propiedad) && /blur\(/.test(d.valor))
  || /radial-gradient\(|conic-gradient\(/.test(d.valor)
  || d.propiedad === 'text-shadow' && d.valor !== 'none'
  || (/linear-gradient\(/.test(d.valor) && d.propiedad !== '--franja'));

export const sombrasDeMas = (decls) => decls.filter((d) =>
  d.propiedad === 'box-shadow'
  && !/^(none|inset\b[^,]*|var\(--sombra-menu\))$/.test(d.valor)
  && !/:focus-visible|:focus\b/.test(d.selector));

test('lo que revisa la calma atrapa lo que debe', () => {
  const muestra = declaraciones(`
    .a{backdrop-filter:blur(8px)} .b{filter:blur(2px)} .c{background:radial-gradient(#fff,#000)}
    .d{text-shadow:0 1px 0 #000} :root{--franja:linear-gradient(90deg,red,blue)} .e{background:linear-gradient(red,blue)}
    .f{box-shadow:0 8px 24px #0003} .g{box-shadow:inset 0 -4px 0 var(--ambar-tostado)} .h:focus-visible{box-shadow:0 0 0 3px blue}
    .i{box-shadow:var(--sombra-menu)} .j{filter:grayscale(1)}`);
  assert.deepEqual(brillos(muestra).map((d) => d.selector), ['.a', '.b', '.c', '.d', '.e']);
  assert.deepEqual(sombrasDeMas(muestra).map((d) => d.selector), ['.f']);
});

test('se revisan las hojas del sitio de verdad', () => {
  assert.ok(HOJAS.some((h) => h.donde === 'public/estilos.css'), 'no se leyó estilos.css');
  assert.ok(HOJAS.some((h) => h.donde.startsWith('public/herramientas/')), 'no se leyeron las hojas de las herramientas');
  assert.ok(TODAS.length > 1000, `solo se leyeron ${TODAS.length} declaraciones`);
});

test('nada brilla: ni vidrio, ni desenfoque, ni resplandor, ni degradado salvo la franja', () => {
  assert.deepEqual(brillos(TODAS).map(mostrar), []);
});

test('ninguna sombra en reposo: solo una línea hacia adentro, el menú que flota o el foco', () => {
  assert.deepEqual(sombrasDeMas(TODAS).map(mostrar), []);
});

// ---------- Lo que se mueve ----------

export const movimientosDeMas = (decls) => decls.filter((d) => /^(transition|animation)(-[a-z-]+)?$/.test(d.propiedad) && d.valor !== 'none').filter((d) => {
  const sinMovimientoReducido = d.envoltura.some((e) => /prefers-reduced-motion\s*:\s*no-preference/.test(e));
  if (!sinMovimientoReducido) return true;
  if (/^transition(-property)?$/.test(d.propiedad)) {
    const props = d.valor.split(',').map((t) => t.trim().split(/\s+/)[0]);
    if (!props.every((p) => p === 'transform' || p === 'opacity')) return true;
  }
  if (/^(transition|animation)$/.test(d.propiedad) && !/var\(--duracion-[a-z-]+\)/.test(d.valor)) return true;
  if (/^(transition|animation)-duration$/.test(d.propiedad) && !/^var\(--duracion-[a-z-]+\)$/.test(d.valor)) return true;
  return false;
});

test('lo que revisa el movimiento atrapa lo que debe', () => {
  const muestra = declaraciones(`
    .a{transition:color .2s}
    @media (prefers-reduced-motion: no-preference){
      .b{transition:transform var(--duracion-panel) var(--curva-salida)}
      .c{transition:background-color var(--duracion-puntero)}
      .d{transition:opacity 300ms}
      .e{animation:abre var(--duracion-panel) var(--curva-salida)}
    }
    .f{transition:none}`);
  assert.deepEqual(movimientosDeMas(muestra).map((d) => d.selector), ['.a', '.c', '.d']);
});

test('todo movimiento respeta «reducir movimiento», usa los tiempos con nombre y solo mueve posición u opacidad', () => {
  assert.deepEqual(movimientosDeMas(TODAS).map(mostrar), []);
});

test('nada se repite sin fin: ningún bucle', () => {
  const enHojas = TODAS.filter((d) => /\binfinite\b/.test(d.valor)).map(mostrar);
  const enProgramas = PROGRAMAS.filter((p) => /\binfinite\b|Infinity\s*,\s*\}|iterations\s*:\s*Infinity/.test(p.texto)).map((p) => p.donde);
  assert.deepEqual([...enHojas, ...enProgramas], []);
});

// ---------- Lo que ya no existe ----------

test('no quedan las piezas del movimiento de antes: la capa fluida, los efectos, el brillo ni lo que aparece al bajar', () => {
  const RESTOS = /\bclass="[^"]*\b(fluido|brillo|az|cel)\b|\bdata-aparece\b|\bdata-tono\b|fluido\.(js|css)|efectos\.(js|css)/;
  const quedan = [...PAGINAS, ...PROGRAMAS].flatMap(({ donde, texto }) =>
    texto.split('\n').map((linea, i) => ({ donde: `${donde}:${i + 1}`, linea })).filter(({ linea }) => RESTOS.test(linea)))
    .map(({ donde, linea }) => `${donde}  ${linea.trim().slice(0, 90)}`);
  assert.deepEqual(quedan, []);
  const archivosQueSalen = ['public/fluido.css', 'public/fluido.js', 'public/efectos.css', 'public/efectos.js'];
  // contador.js se queda: no anima nada, cuenta las visitas en la base (pruebas/contador.test.mjs).
  const existentes = archivos('public', /\.(css|js)$/).map(relativo);
  assert.deepEqual(archivosQueSalen.filter((a) => existentes.includes(a)), []);
  const selectores = TODAS.filter((d) => /\.(brillo|fluido|osc|dock)\b|\[data-aparece\]/.test(d.selector)).map(mostrar);
  assert.deepEqual(selectores, []);
});

// ---------- Los títulos ----------

export const titulosEnDosColores = (texto) => [...texto.matchAll(/<(h[12])\b[^>]*>([\s\S]*?)<\/\1>/g)]
  .filter((m) => /<(em|span|strong|b|i|mark)\b/.test(m[2] ?? '')).map((m) => m[0].replace(/\s+/g, ' ').slice(0, 90));

test('ningún título grande va en dos colores', () => {
  assert.deepEqual(titulosEnDosColores('<h1>Sepa <em>cómo le va</em></h1><h2>Bien</h2><h2>Con <span class="x">color</span></h2>'),
    ['<h1>Sepa <em>cómo le va</em></h1>', '<h2>Con <span class="x">color</span></h2>']);
  assert.deepEqual(PAGINAS.flatMap(({ donde, texto }) => titulosEnDosColores(texto).map((t) => `${donde}  ${t}`)), []);
});

test('los títulos grandes van a peso 500', () => {
  const pesos = TODAS.filter((d) => d.propiedad === 'font-weight' && /(^|[\s,>])h[12]\s*($|,)/.test(d.selector) && d.valor !== '500').map(mostrar);
  assert.deepEqual(pesos, []);
});
