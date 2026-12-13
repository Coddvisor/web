// El contraste de los colores del sitio (EX-18 de arquitectura/bases/04-experiencia.md, en
// Coddvisor/coddvisor: WCAG 2.2 nivel AA). Lee public/colores.css, la copia de
// marca/colores.css, y mide cada pareja de texto y fondo que usa el sitio, en claro y en oscuro:
// el texto, 4,5 a 1 o más; el borde de un control y el foco, 3 a 1 o más.
//
// El bloque cobalto (uno por página) lleva su contenido en el tema oscuro: por eso su texto se
// mide con los valores del oscuro. El azul real del enlace en claro no va nunca sobre él.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const CSS = readFileSync(new URL('../public/colores.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Las variables de un bloque: el primer :root{…} (claro) o [data-tema="oscuro"]{…}. */
function variables(selector) {
  const inicio = CSS.indexOf(selector);
  assert.ok(inicio >= 0, `colores.css no tiene ${selector}`);
  const abre = CSS.indexOf('{', inicio);
  const cierra = CSS.indexOf('}', abre);
  return Object.fromEntries([...CSS.slice(abre + 1, cierra).matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}
const CLARO = variables(':root');
const OSCURO = { ...CLARO, ...variables('[data-tema="oscuro"]') };

/** El color de una variable en un tema, siguiendo los var() hasta llegar a un hex. */
export function color(tema, nombre, vistos = new Set()) {
  const valor = tema[nombre];
  assert.ok(valor, `falta ${nombre}`);
  assert.ok(!vistos.has(nombre), `${nombre} se nombra a sí misma`);
  const ref = /^var\((--[a-z0-9-]+)\)$/.exec(valor);
  if (ref) return color(tema, ref[1], new Set([...vistos, nombre]));
  assert.match(valor, /^#[0-9a-fA-F]{6}$/, `${nombre} no es un color hex: ${valor}`);
  return valor;
}

/** El contraste WCAG entre dos colores hex. */
export function contraste(a, b) {
  const luz = (hex) => {
    const [r, g, b2] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
  };
  const [claro, oscuro] = [luz(a), luz(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

test('la medida del contraste es la de WCAG', () => {
  assert.equal(contraste('#000000', '#FFFFFF').toFixed(1), '21.0');
  assert.equal(contraste('#0B1841', '#FFFFFF').toFixed(1), '17.2');
  assert.equal(contraste('#777777', '#FFFFFF').toFixed(2), '4.48');
});

const FONDOS = ['--fondo', '--tarjeta', '--superficie'];
const TEXTOS = ['--tinta', '--texto-2', '--texto-3', '--enlace'];

for (const [nombre, tema] of [['claro', CLARO], ['oscuro', OSCURO]]) {
  test(`en ${nombre}, todo texto se lee sobre cada fondo del sitio (4,5 a 1)`, () => {
    const faltan = FONDOS.flatMap((f) => TEXTOS.map((t) => [t, f, contraste(color(tema, t), color(tema, f))]))
      .filter(([, , r]) => r < 4.5).map(([t, f, r]) => `${t} sobre ${f}: ${r.toFixed(2)} a 1`);
    assert.deepEqual(faltan, []);
  });

  test(`en ${nombre}, el borde de un control y el foco se ven sobre cada fondo (3 a 1)`, () => {
    const faltan = FONDOS.flatMap((f) => ['--borde-control', '--enlace'].map((t) => [t, f, contraste(color(tema, t), color(tema, f))]))
      .filter(([, , r]) => r < 3).map(([t, f, r]) => `${t} sobre ${f}: ${r.toFixed(2)} a 1`);
    assert.deepEqual(faltan, []);
  });

  test(`en ${nombre}, los botones se leen: el ámbar con su texto y el hielo con el suyo`, () => {
    assert.ok(contraste(color(tema, '--boton-texto'), color(tema, '--boton')) >= 4.5, 'el botón principal');
    assert.ok(contraste(color(tema, '--boton-2-texto'), color(tema, '--boton-2')) >= 4.5, 'el botón secundario');
  });
}

test('el bloque cobalto se lee con los colores del tema oscuro, también en una página clara', () => {
  const fondo = color(CLARO, '--cobalto');
  const faltan = ['--tinta', '--texto-2', '--enlace'].map((t) => [t, contraste(color(OSCURO, t), fondo)])
    .filter(([, r]) => r < 4.5).map(([t, r]) => `${t} del oscuro sobre el cobalto: ${r.toFixed(2)} a 1`);
  assert.deepEqual(faltan, []);
});

test('el azul real del enlace en claro no se lee sobre el cobalto: dentro del bloque, el enlace es el del oscuro', () => {
  assert.ok(contraste(color(CLARO, '--enlace'), color(CLARO, '--cobalto')) < 4.5);
  assert.ok(contraste(color(CLARO, '--tinta'), color(CLARO, '--cobalto')) < 1.5, 'la tinta del claro es el cobalto mismo');
});

// ---------- Las parejas que el sitio usa sobre el bloque fuerte ----------
// estilos.css pinta .bloque-fuerte con --bloque-fuerte (el cobalto) y su contenido va dentro de un hijo
// con data-tema="oscuro". Lo que se mide aquí es lo que el sitio escribe dentro de ese bloque: si una
// regla de .bloque-fuerte pide un color que no está en estas listas, la prueba de abajo lo dice.

const ESTILOS = readFileSync(new URL('../public/estilos.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const DEL_SITIO = Object.fromEntries([...(/:root\s*\{([^}]*)\}/.exec(ESTILOS)?.[1] ?? '').matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const EN_EL_BLOQUE = { ...OSCURO, ...DEL_SITIO };

/** Las parejas del bloque: [texto o trazo, fondo del bloque, mínimo]. */
const TEXTO_EN_EL_BLOQUE = ['--tinta', '--texto-2', '--texto-3', '--enlace', '--correcto', '--aviso', '--error'];
const TRAZO_EN_EL_BLOQUE = ['--borde-control', '--enlace', '--grafico', '--boton'];

test('el fondo del bloque fuerte es el cobalto, escrito como papel en estilos.css', () => {
  assert.equal(DEL_SITIO['--bloque-fuerte'], 'var(--cobalto)');
  assert.equal(DEL_SITIO['--seccion'], 'var(--tarjeta)');
  assert.equal(DEL_SITIO['--seccion-alterna'], 'var(--superficie)');
});

test('dentro del bloque fuerte, cada texto se lee (4,5 a 1) y cada trazo se ve (3 a 1)', () => {
  const fondo = color(CLARO, '--cobalto');
  const faltan = [
    ...TEXTO_EN_EL_BLOQUE.map((t) => [t, 4.5]),
    ...TRAZO_EN_EL_BLOQUE.map((t) => [t, 3]),
  ].map(([t, minimo]) => [t, minimo, contraste(color(EN_EL_BLOQUE, t), fondo)])
    .filter(([, minimo, r]) => r < minimo).map(([t, minimo, r]) => `${t} sobre el bloque: ${r.toFixed(2)} a 1 (pide ${minimo})`);
  assert.deepEqual(faltan, []);
  assert.ok(contraste(color(EN_EL_BLOQUE, '--boton-texto'), color(EN_EL_BLOQUE, '--boton')) >= 4.5, 'el botón ámbar con su texto');
});

test('las reglas de .bloque-fuerte en estilos.css solo piden colores medidos', () => {
  const medidos = new Set(['--bloque-fuerte', '--boton-texto', ...TEXTO_EN_EL_BLOQUE, ...TRAZO_EN_EL_BLOQUE]);
  const reglas = [...ESTILOS.matchAll(/([^{}]*\.bloque-fuerte[^{}]*)\{([^}]*)\}/g)];
  assert.ok(reglas.length > 0, 'estilos.css no tiene reglas de .bloque-fuerte');
  const sinMedir = reglas.flatMap((m) => [...(m[2] ?? '').matchAll(/(color|background(?:-color)?|border(?:-[a-z]+)*|outline(?:-color)?|fill|stroke)\s*:\s*([^;]+)/g)]
    .flatMap((d) => [...(d[2] ?? '').matchAll(/var\((--[a-z0-9-]+)/g)].map((v) => v[1]).filter((v) => !medidos.has(v)).map((v) => `${(m[1] ?? '').trim()} { ${d[1]}: ${v} }`)));
  assert.deepEqual(sinMedir, []);
});

test('el azul real nunca va sobre el bloque fuerte: dentro, los papeles son los del oscuro', () => {
  const reglas = [...ESTILOS.matchAll(/([^{}]*\.bloque-fuerte[^{}]*)\{([^}]*)\}/g)].map((m) => m[2] ?? '');
  assert.deepEqual(reglas.filter((r) => /--azul-real|--hielo|--boton-2/.test(r)), []);
  assert.match(ESTILOS, /\.bloque-fuerte\s*>\s*\[data-tema="oscuro"\]/, 'el hijo con data-tema="oscuro" lleva el contenido');
});

// Antes esta prueba pedía un .btn-2 de solo borde. La guía v6 (sección 4) prohíbe ese tercer estilo:
// el segundo botón es hielo lleno, y en el cobalto el segundo camino es un enlace (.cierre-otro).
test('el botón secundario es hielo lleno y se lee; en el cobalto, el segundo camino es un enlace que se lee', () => {
  assert.match(ESTILOS, /\.btn-2\s*\{[^}]*background:var\(--boton-2\)[^}]*color:var\(--boton-2-texto\)/);
  const r = contraste(color(CLARO, '--boton-2-texto'), color(CLARO, '--boton-2'));
  assert.ok(r >= 4.5, `el texto del botón hielo: ${r.toFixed(2)} a 1`);
  assert.match(ESTILOS, /\.cierre-otro\s*\{[^}]*color:var\(--enlace\)/);
  const e = contraste(color(OSCURO, '--enlace'), color(EN_EL_BLOQUE, '--cobalto'));
  assert.ok(e >= 4.5, `el enlace sobre el cobalto: ${e.toFixed(2)} a 1`);
});

// ---------- Sobre la sección alterna (el gris azulado) ----------

test('sobre la sección alterna, el gráfico, el ámbar tostado y el borde se ven (3 a 1) y el texto 3 se lee (4,5 a 1)', () => {
  const fondo = color({ ...CLARO, ...DEL_SITIO }, '--seccion-alterna');
  const faltan = [['--grafico', 3], ['--grafico-hoy', 3], ['--ambar-tostado', 3], ['--borde-control', 3], ['--texto-3', 4.5]]
    .map(([t, minimo]) => [t, minimo, contraste(color(CLARO, t), fondo)])
    .filter(([, minimo, r]) => r < minimo).map(([t, minimo, r]) => `${t} sobre la alterna: ${r.toFixed(2)} a 1 (pide ${minimo})`);
  assert.deepEqual(faltan, []);
  assert.ok(contraste(color(CLARO, '--boton-2-texto'), color(CLARO, '--boton-2')) >= 4.5, 'el texto del botón secundario');
});

test('el botón del formulario es el secundario: hielo con su texto, nunca un tercer estilo', () => {
  const regla = /\.form-btn\s*\{([^}]*)\}/.exec(ESTILOS)?.[1] ?? '';
  assert.match(regla, /background:var\(--boton-2\)/);
  assert.match(regla, /(?:^|;|\s)color:var\(--boton-2-texto\)/);
  const encima = /\.form-btn:hover\s*\{([^}]*)\}/.exec(ESTILOS)?.[1] ?? '';
  assert.doesNotMatch(encima, /cobalto/);
});

test('el color de la barra del navegador (theme-color) es el de la cabecera, --tarjeta', () => {
  const base = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
  const meta = /<meta name="theme-color" content="([^"]+)"/.exec(base)?.[1];
  assert.ok(meta, 'falta el meta theme-color');
  assert.equal(meta.toUpperCase(), color(CLARO, '--tarjeta').toUpperCase());
});
