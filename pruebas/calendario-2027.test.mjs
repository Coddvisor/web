// El calendario de ventas de 2027 (src/articulos/calendario-de-ventas-2027.md).
//
// Un calendario con un día de la semana equivocado manda al dueño a preparar la tienda el día
// que no es. Por eso cada fecha que el artículo escribe con su día («domingo 9 de mayo») se
// comprueba aquí con Date, y cada fecha que sale de una regla (el segundo domingo de mayo, la
// Semana Santa) se calcula con esa regla y se busca en el texto.
//
// Si el artículo pasa a otro año, cambie AÑO y el nombre del archivo, y esta prueba dirá qué
// fechas quedaron viejas.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const AÑO = 2027;
const texto = readFileSync(new URL('../src/articulos/calendario-de-ventas-2027.md', import.meta.url), 'utf8');

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** El día de la semana de una fecha, sin que importe la zona horaria de quien corre la prueba. */
const diaDe = (año, mes, dia) => DIAS[new Date(Date.UTC(año, mes, dia)).getUTCDay()];

/**
 * Cada «<día de la semana> <número>» del texto, con el mes (y el año, si lo dice) que lo sigue en
 * la misma frase. Así se leen también «jueves 25 y viernes 26 de marzo». Lee además la forma
 * invertida, «el 15 de julio es jueves».
 */
export function fechasConDia(t, añoPorOmision) {
  const halladas = [];
  const patron = new RegExp(`\\b(${DIAS.join('|')}) (\\d{1,2})\\b`, 'giu');
  for (const m of t.matchAll(patron)) {
    const resto = t.slice(m.index + m[0].length).split(/[.\n|]/)[0];
    const mes = new RegExp(`\\bde (${MESES.join('|')})(?: de (\\d{4}))?`, 'iu').exec(resto);
    halladas.push({
      escrito: `${m[1]} ${m[2]}${mes ? ' de ' + mes[1] + (mes[2] ? ' de ' + mes[2] : '') : ' (sin mes)'}`,
      dia: m[1].toLowerCase(),
      numero: Number(m[2]),
      mes: mes ? MESES.indexOf(mes[1].toLowerCase()) : -1,
      año: mes && mes[2] ? Number(mes[2]) : añoPorOmision,
    });
  }
  const invertida = new RegExp(`\\bel (\\d{1,2}) de (${MESES.join('|')}) es (${DIAS.join('|')})\\b`, 'giu');
  for (const m of t.matchAll(invertida)) {
    halladas.push({
      escrito: `${m[3]} ${m[1]} de ${m[2]}`,
      dia: m[3].toLowerCase(),
      numero: Number(m[1]),
      mes: MESES.indexOf(m[2].toLowerCase()),
      año: añoPorOmision,
    });
  }
  return halladas;
}

const malas = (t) => fechasConDia(t, AÑO)
  .filter((f) => f.mes < 0 || diaDe(f.año, f.mes, f.numero) !== f.dia)
  .map((f) => f.mes < 0 ? `${f.escrito}: no se sabe de qué mes es` : `${f.escrito}: cae ${diaDe(f.año, f.mes, f.numero)}`);

test('ejemplo: así se revisa una fecha con su día', () => {
  assert.deepEqual(malas('El domingo 9 de mayo. El jueves 25 y viernes 26 de marzo.'), []);
  assert.deepEqual(malas('El lunes 9 de mayo.'), ['lunes 9 de mayo: cae domingo']);
  assert.deepEqual(malas('El martes 15 de diciembre de 2026.'), []);
  assert.deepEqual(malas('Pague el lunes 15.'), ['lunes 15 (sin mes): no se sabe de qué mes es']);
  // La forma invertida, como la escriben las preguntas frecuentes.
  assert.deepEqual(malas('El 15 de julio es jueves.'), []);
  assert.deepEqual(malas('El 15 de julio es lunes.'), ['lunes 15 de julio: cae jueves']);
});

test('el artículo escribe fechas con su día de la semana', () => {
  assert.ok(fechasConDia(texto, AÑO).length >= 10, 'se esperaban al menos diez fechas con su día');
});

test('cada fecha del calendario cae el día de la semana que dice', () => {
  assert.deepEqual(malas(texto), []);
});

/** El domingo de Pascua (algoritmo gregoriano anónimo, el de Meeus). */
function pascua(año) {
  const a = año % 19, b = Math.floor(año / 100), c = año % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31) - 1, dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(año, mes, dia));
}

/** El n-ésimo domingo de un mes (mes desde 0). */
function domingo(n, año, mes) {
  const primero = new Date(Date.UTC(año, mes, 1)).getUTCDay();
  return new Date(Date.UTC(año, mes, 1 + ((7 - primero) % 7) + 7 * (n - 1)));
}

const escribir = (fecha) => `${DIAS[fecha.getUTCDay()]} ${fecha.getUTCDate()} de ${MESES[fecha.getUTCMonth()]}`;
const menos = (fecha, dias) => new Date(fecha.getTime() - dias * 86400000);

test('ejemplo: las reglas dan las fechas conocidas', () => {
  assert.equal(escribir(pascua(2026)), 'domingo 5 de abril');
  assert.equal(escribir(domingo(2, 2026, 4)), 'domingo 10 de mayo');
  assert.equal(escribir(domingo(3, 2026, 5)), 'domingo 21 de junio');
});

test('las fechas que salen de una regla están en el artículo, calculadas con su regla', () => {
  const p = pascua(AÑO);
  const esperadas = {
    'Jueves Santo (tres días antes de Pascua)': escribir(menos(p, 3)),
    'Viernes Santo (dos días antes de Pascua)': escribir(menos(p, 2)),
    'Día del Niño Peruano (segundo domingo de abril)': escribir(domingo(2, AÑO, 3)),
    'Día de la Madre (segundo domingo de mayo)': escribir(domingo(2, AÑO, 4)),
    'Día del Padre (tercer domingo de junio)': escribir(domingo(3, AÑO, 5)),
  };
  const faltan = Object.entries(esperadas).filter(([, f]) => !texto.includes(f)).map(([q, f]) => `${q}: ${f}`);
  assert.deepEqual(faltan, []);
});
