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
