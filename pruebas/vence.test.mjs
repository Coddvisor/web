// Cuándo termina un tema con fecha de fin (src/datos/vence.ts): una sola regla para el aviso del
// artículo, la tarjeta del blog y el mapa del sitio.

import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { yaVencio, hoyISO, ultimoCambio } from '../src/datos/vence.ts';

test('un tema termina el día siguiente a su fecha de fin', () => {
  assert.equal(yaVencio('2026-12-31', '2026-12-30'), false);
  assert.equal(yaVencio('2026-12-31', '2026-12-31'), false, 'el último día todavía vale');
  assert.equal(yaVencio('2026-12-31', '2027-01-01'), true);
});

test('hoy es el día de Lima, no el de la hora universal: la noche del último día todavía vale', () => {
  // 00:30 del 16-dic-2026 en hora universal son las 19:30 del 15-dic en Lima. Un sitio armado a esa hora
  // no puede decir que el plazo del 15 ya venció: vence.js, en el navegador, usa el día de quien visita.
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-16T00:30:00Z') });
  try {
    assert.equal(hoyISO(), '2026-12-15');
    assert.equal(yaVencio('2026-12-15'), false);
  } finally {
    mock.timers.reset();
  }
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-16T05:30:00Z') });
  try {
    assert.equal(yaVencio('2026-12-15'), true, 'a las 00:30 del 16 en Lima, ya venció');
  } finally {
    mock.timers.reset();
  }
});

test('sin fecha de fin, nunca termina', () => {
  assert.equal(yaVencio(undefined, '2099-01-01'), false);
  assert.equal(yaVencio('', '2099-01-01'), false);
});

test('hoy va como AAAA-MM-DD, igual que las fechas de los artículos', () => {
  assert.match(hoyISO(), /^\d{4}-\d{2}-\d{2}$/);
});

test('la fecha del último cambio cuenta la fecha de fin solo cuando ya pasó', () => {
  const subsidio = { publicada: '2026-11-23', verificada: '2026-11-22', vence: '2026-12-31' };
  assert.equal(ultimoCambio(subsidio, '2026-12-31'), '2026-11-23', 'el último día todavía no cambia la página');
  assert.equal(ultimoCambio(subsidio, '2027-01-01'), '2026-12-31', 'desde el día siguiente muestra el aviso');
  assert.equal(ultimoCambio({ publicada: '2026-11-23', verificada: '2027-02-01', vence: '2026-12-31' }, '2027-03-01'), '2027-02-01');
  assert.equal(ultimoCambio({ publicada: '2026-11-23' }, '2027-01-01'), '2026-11-23');
  assert.equal(ultimoCambio({}, '2027-01-01'), undefined, 'sin fechas, no se inventa una');
});

// ---------- En el navegador: public/vence.js ----------
// Lo que cambia con la fecha lo cambia el navegador de quien lee, aunque el sitio no se haya vuelto a
// publicar. Una sola pieza para el aviso del artículo, la marca «Terminó» de su tarjeta y el plazo de la
// gratificación. La fecha de la prueba se fija: el reloj de la persona es el de `hoy`.

import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const VENCE_JS = readFileSync(new URL('../public/vence.js', import.meta.url), 'utf8');

/** Corre public/vence.js con el reloj en `hoy` (hora local) sobre elementos falsos. */
function enElNavegador(hoy, elementos) {
  const Reloj = class extends Date { constructor(...a) { if (a.length) super(...a); else super(hoy); } };
  const todos = elementos.map(([atributo, fecha, hidden]) => ({ atributo, fecha, hidden, getAttribute: (n) => (n === atributo ? fecha : null) }));
  const document = { querySelectorAll: (sel) => todos.filter((e) => sel === `[${e.atributo}]`) };
  vm.runInContext(VENCE_JS, vm.createContext({ document, Date: Reloj }));
  return todos.map((e) => e.hidden);
}

test('vence.js: lo que tiene data-vence aparece desde el día siguiente a su fecha', () => {
  assert.deepEqual(enElNavegador('2026-12-15T23:59:00', [['data-vence', '2026-12-15', true]]), [true], 'el último día todavía no');
  assert.deepEqual(enElNavegador('2026-12-16T00:01:00', [['data-vence', '2026-12-15', true]]), [false]);
});

test('vence.js: lo que tiene data-hasta se va desde el día siguiente a su fecha', () => {
  assert.deepEqual(enElNavegador('2026-12-15T23:59:00', [['data-hasta', '2026-12-15', false]]), [false]);
  assert.deepEqual(enElNavegador('2026-12-16T00:01:00', [['data-hasta', '2026-12-15', false]]), [true]);
});

test('vence.js: solo avanza; un reloj atrasado no deshace lo que la página ya trae al día', () => {
  // La página armada después de la fecha ya trae el aviso visible y el plazo oculto (yaVencio, al armar).
  assert.deepEqual(enElNavegador('2026-12-01T10:00:00', [['data-vence', '2026-12-15', false], ['data-hasta', '2026-12-15', true]]), [false, true]);
});

test('el artículo y la lista del blog usan vence.js, sin copia propia de la regla', () => {
  for (const archivo of ['../src/pages/blog/[slug].astro', '../src/pages/blog/index.astro']) {
    const p = readFileSync(new URL(archivo, import.meta.url), 'utf8');
    assert.ok(p.includes("conVersion('/vence.js')"), `${archivo} carga vence.js`);
    assert.ok(!p.includes("getAttribute('data-vence')"), `${archivo}: una copia de la regla`);
  }
  // La marca «Terminó» de la tarjeta lleva su fecha: vence.js la enciende.
  const tarjeta = readFileSync(new URL('../src/components/TarjetaLectura.astro', import.meta.url), 'utf8');
  assert.match(tarjeta, /class="tarjeta-fin" data-vence=\{vence\}/);
});
