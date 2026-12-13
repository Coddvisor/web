// Cuándo termina un tema con fecha de fin (src/datos/vence.ts): una sola regla para el aviso del
// artículo, la tarjeta del blog y el mapa del sitio.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { yaVencio, hoyISO, ultimoCambio } from '../src/datos/vence.ts';

test('un tema termina el día siguiente a su fecha de fin', () => {
  assert.equal(yaVencio('2026-12-31', '2026-12-30'), false);
  assert.equal(yaVencio('2026-12-31', '2026-12-31'), false, 'el último día todavía vale');
  assert.equal(yaVencio('2026-12-31', '2027-01-01'), true);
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
