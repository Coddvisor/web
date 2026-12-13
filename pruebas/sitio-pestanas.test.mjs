// Las pestañas de «Qué hace» en la portada (public/sitio.js, parte 4). Un enlace a #vender, #inventario o
// #planilla de la misma página abre su pestaña y baja a la sección, también cuando la dirección ya dice
// ese # y el navegador no avisa «hashchange» (por ejemplo, el mismo enlace del menú tocado dos veces).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const PROGRAMA = readFileSync(new URL('../public/sitio.js', import.meta.url), 'utf8');

function portada(hash) {
  const bajadas = [];
  const seccion = { scrollIntoView: () => bajadas.push('producto') };
  const pestana = (id) => {
    const boton = { setAttribute() {}, addEventListener() {} };
    const det = { hidden: true };
    const p = { id, clases: new Set(), boton, det };
    p.classList = { toggle: (c, on) => (on ? p.clases.add(c) : p.clases.delete(c)) };
    p.querySelector = (s) => (s === '.pestana-b' ? boton : det);
    return p;
  };
  const pestanas = ['vender', 'inventario', 'planilla'].map(pestana);
  const cuerpo = {
    querySelectorAll: (s) => (s === '.pestana' ? pestanas : []),
    closest: () => seccion,
  };
  const oyentes = {};
  const historial = [];
  const location = { hash, pathname: '/', host: 'www.coddvisor.com' };
  const document = {
    documentElement: { classList: { add() {}, toggle() {} } },
    body: { getAttribute: () => '' },
    getElementById: (id) => (id === 'producto-cuerpo' ? cuerpo : null),
    querySelectorAll: () => [],
    querySelector: () => null,
    addEventListener: (tipo, f) => { (oyentes[tipo] ||= []).push(f); },
  };
  const window = { location, addEventListener() {}, getComputedStyle: () => ({ display: 'none' }) };
  const history = { pushState: (_e, _t, h) => { historial.push(h); location.hash = h; } };
  vm.runInNewContext(PROGRAMA, { window, document, history, sessionStorage: { getItem: () => null, setItem() {} }, location, console });
  // «como» trae lo que el navegador dice del clic: el botón, las teclas apretadas o si otro ya lo atendió.
  const tocar = (href, como = {}) => {
    const [ruta, ancla] = href.split('#');
    const a = { pathname: ruta || '/', host: 'www.coddvisor.com', hash: ancla ? `#${ancla}` : '' };
    let evitado = false;
    const e = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false,
      ...como, target: { closest: () => a }, preventDefault: () => { evitado = true; } };
    (oyentes.click || []).forEach((f) => f(e));
    return evitado;
  };
  const abierta = () => pestanas.filter((p) => p.clases.has('es-activa')).map((p) => p.id);
  return { tocar, abierta, bajadas, historial };
}

test('un enlace a la pestaña que la dirección ya muestra la abre y baja a la sección', () => {
  const p = portada('#inventario');
  assert.deepEqual(p.abierta(), ['inventario']);
  assert.equal(p.tocar('/#inventario'), true, 'el programa se encarga del enlace');
  assert.deepEqual(p.abierta(), ['inventario']);
  assert.deepEqual(p.bajadas, ['producto'], 'baja a la sección aunque la dirección no cambie');
  assert.deepEqual(p.historial, [], 'no repite la misma dirección en el historial');
});

test('un enlace a otra pestaña de la misma página la abre, cambia la dirección y baja', () => {
  const p = portada('');
  assert.deepEqual(p.abierta(), ['vender'], 'sin #, la primera');
  p.tocar('/#planilla');
  assert.deepEqual(p.abierta(), ['planilla']);
  assert.deepEqual(p.historial, ['#planilla']);
  assert.deepEqual(p.bajadas, ['producto']);
});

test('los demás enlaces siguen su camino: otra página, otro # o sin #', () => {
  const p = portada('');
  assert.equal(p.tocar('/blog/#vender'), false, 'otra página');
  assert.equal(p.tocar('/#contacto'), false, 'un # que no es pestaña');
  assert.equal(p.tocar('/nosotros/'), false);
  assert.deepEqual(p.abierta(), ['vender']);
  assert.deepEqual(p.bajadas, []);
});

test('abrir en otra pestaña o ventana, o un clic que otro ya atendió, sigue su camino', () => {
  // Cmd o Ctrl (pestaña nueva), Mayús (ventana nueva), Alt (descargar), la rueda del mouse o un clic
  // que otro programa ya detuvo: el navegador hace lo suyo y esta página no cambia.
  for (const como of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }, { defaultPrevented: true }]) {
    const p = portada('');
    assert.equal(p.tocar('/#planilla', como), false, JSON.stringify(como));
    assert.deepEqual(p.abierta(), ['vender'], JSON.stringify(como));
    assert.deepEqual(p.historial, [], JSON.stringify(como));
    assert.deepEqual(p.bajadas, [], JSON.stringify(como));
  }
});
