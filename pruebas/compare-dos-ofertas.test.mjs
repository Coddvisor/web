// La herramienta «Compare dos ofertas de trabajo» (/herramientas/compare-dos-ofertas/): su cuenta
// (public/herramientas/ofertas-cuenta.js), su pantalla (public/herramientas/ofertas.js) y su página.
//
// La cuenta es la de la ficha 5 de arquitectura/talento/contenidos/herramientas-gratuitas.md (A10), con
// fracciones exactas y un solo redondeo al final, mitad hacia arriba:
//   días_mes = d × 52 ÷ 12;  neto = S − días_mes × (p + c) + o;  horas_trabajo = W × 52 ÷ 12;
//   horas_viaje = días_mes × m ÷ 60;  hora_real = neto ÷ (horas_trabajo + horas_viaje).
// Cada número esperado de abajo se comprobó aparte con las fracciones de Python (fractions.Fraction),
// que no comparten ninguna línea con esta cuenta. Los casos con sus entradas:
//   A: S 1,500, d 6, W 48, p 6.00, m 90, c 8.00, o 0   → neto 1,136.00, 247 horas, hora 4.60
//   B: S 1,300, d 5, W 40, p 3.00, m 30, c 0, o 0       → neto 1,235.00, 184.17 horas, hora 6.71
//   C: S 1,000, d 6, W 36, p 4.00, m 60, c 5.00, o +150 → neto 916.00, 182 horas, hora 5.03
//   D: S 300, d 6, W 48, p 10, m 120, c 10              → neto −220.00, sin hora real
//   E: S 209.04, d 6, W 48, sin viaje                   → 209.04 ÷ 208 = 1.005, hora 1.01 (con flotantes, 1.00)

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar } from './pagina-falsa.mjs';
import * as propia from '../src/datos/ofertas.ts';
import { invitacion as invitacionDeTalento } from '../src/talento/enlaces.ts';
import { rotulos } from '../src/datos/talento-guias.ts';

const { ofertas, conOrigen } = propia;

const ARCHIVOS = ['montos.js', 'ofertas-cuenta.js'];
const ENLACE = 'https://www.coddvisor.com/herramientas/compare-dos-ofertas/?de=compartido';
const VENTANA = { CODDVISOR_OFERTAS: { ...ofertas, enlace: ENLACE } };
const w = cargar(ARCHIVOS, { ...VENTANA });
const P = w.CoddvisorOfertas;
const plano = (x) => JSON.parse(JSON.stringify(x));
const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');

// Una oferta como la escribe la persona: todo texto.
const A = { sueldo: '1,500', dias: '6', horas: '48', pasaje: '6.00', viaje: '90', comida: '8.00', otros: '0' };
const B = { sueldo: '1,300', dias: '5', horas: '40', pasaje: '3.00', viaje: '30', comida: '0', otros: '0' };
const C = { sueldo: '1,000', dias: '6', horas: '36', pasaje: '4.00', viaje: '60', comida: '5.00', otros: '+150' };
const D = { sueldo: '300', dias: '6', horas: '48', pasaje: '10', viaje: '120', comida: '10', otros: '' };
const E = { sueldo: '209.04', dias: '6', horas: '48', pasaje: '', viaje: '', comida: '', otros: '' };
const VACIA = { sueldo: '', dias: '', horas: '', pasaje: '', viaje: '', comida: '', otros: '' };
const con = (base, cambios) => ({ ...base, ...cambios });
const S = (soles) => Math.round(soles * 100);

/* ---------- La cuenta ---------- */

test('caso 1: sueldo 1,500, 6 días, 48 horas, pasaje 6.00, 90 minutos, comida 8.00', () => {
  const r = P.oferta(A);
  assert.equal(r.estado, 'lista');
  assert.equal(r.diasMes, 260000, '26 días al mes');
  assert.equal(r.gasto, S(364), 'pasaje y comida: 26 × 14.00');
  assert.equal(r.neto, S(1136));
  assert.equal(r.horasTrabajo, 20800);
  assert.equal(r.horasViaje, 3900);
  assert.equal(r.horas, 24700, '208 + 39 = 247 horas');
  assert.equal(r.horaReal, S(4.60));
  assert.equal(r.sinNada, false);
});

test('caso 2: sueldo 1,300, 5 días, 40 horas, pasaje 3.00, 30 minutos, sin comida', () => {
  const r = P.oferta(B);
  assert.equal(r.estado, 'lista');
  assert.equal(r.diasMes, 216667, '21.6667 días al mes');
  assert.equal(r.gasto, S(65));
  assert.equal(r.neto, S(1235));
  assert.equal(r.horasTrabajo, 17333, '173.33');
  assert.equal(r.horasViaje, 1083, '10.83');
  assert.equal(r.horas, 18417, '184.17: se redondea del número exacto, no de la suma de 173.33 y 10.83');
  assert.equal(r.horaReal, S(6.71));
});

test('caso 3: sueldo 1,000, 6 días, 36 horas, pasaje 4.00, 60 minutos, comida 5.00 y +150 de ayuda', () => {
  const r = P.oferta(C);
  assert.equal(r.estado, 'lista');
  assert.equal(r.gasto, S(234));
  assert.equal(r.otros, S(150));
  assert.equal(r.neto, S(916));
  assert.equal(r.horasTrabajo, 15600);
  assert.equal(r.horasViaje, 2600);
  assert.equal(r.horas, 18200);
  assert.equal(r.horaReal, S(5.03));
});

test('caso 4: B contra A, B deja 99.00 más al mes y 62.8 horas menos', () => {
  const dif = P.diferencia(P.oferta(A), P.oferta(B));
  assert.deepEqual(plano(dif), { neto: S(99), horas: -628 }, 'la diferencia sale de los números exactos, en décimas de hora');
  const frase = P.diferenciaEnPalabras('A', 'B', dif);
  assert.match(frase, /S\/ 99\.00 más al mes/);
  assert.match(frase, /62\.8 horas menos/);
  assert.doesNotMatch(frase, /elija|mejor|conviene|recomend/i, 'son dos números, nunca «elija B»');
  const al_reves = P.diferenciaEnPalabras('B', 'A', P.diferencia(P.oferta(B), P.oferta(A)));
  assert.match(al_reves, /S\/ 99\.00 menos al mes/);
  assert.match(al_reves, /62\.8 horas más/);
});

test('caso 5: si lo que se va en pasaje y comida pasa del sueldo, el neto es negativo y no hay hora real', () => {
  const r = P.oferta(D);
  assert.equal(r.estado, 'lista');
  assert.equal(r.gasto, S(520));
  assert.equal(r.neto, -S(220));
  assert.equal(r.horas, 26000);
  assert.equal(r.horaReal, null, 'no se divide un neto que no es positivo');
  assert.equal(r.sinNada, true);
  assert.match(P.sinNada('A', r), /no le queda nada por hora/);
  assert.match(P.sinNada('A', r), /S\/ 220\.00/);
  assert.equal(P.soles(r.neto), '− S/ 220.00');
});

test('un neto de cero tampoco tiene hora real, y lo dice', () => {
  const r = P.oferta(con(A, { sueldo: '364' }));
  assert.equal(r.neto, 0);
  assert.equal(r.horaReal, null);
  assert.equal(r.sinNada, true);
  assert.match(P.sinNada('A', r), /no le queda nada por hora/);
});

test('caso 6: los campos vacíos no son una oferta, ni dan error', () => {
  const r = P.oferta(VACIA);
  assert.equal(r.estado, 'vacia');
  assert.deepEqual(plano(r.problemas), []);
  assert.equal(P.oferta({}).estado, 'vacia', 'ni siquiera hace falta traer todos los campos');
  assert.equal(P.oferta({ sueldo: '  ', dias: ' ' }).estado, 'vacia', 'los espacios no cuentan');
});

test('el redondeo es de mitad hacia arriba, sobre el número exacto: 209.04 ÷ 208 = 1.005 es 1.01', () => {
  const r = P.oferta(E);
  assert.equal(r.neto, S(209.04));
  assert.equal(r.horas, 20800);
  assert.equal(r.horaReal, S(1.01), 'con flotantes, 209.04 ÷ 208 da 1.0049999… y saldría 1.00');
  // Mitad hacia arriba también en lo negativo: −0.5 es 0, no −1.
  assert.equal(P.redondear(-1n, 2n, 1n), 0);
  assert.equal(P.redondear(1n, 2n, 1n), 1);
  assert.equal(P.redondear(-3n, 2n, 1n), -1, '−1.5 es −1');
  assert.equal(P.redondear(-4n, 3n, 1n), -1, '−1.33 es −1');
});

test('un solo redondeo al final: ni el gasto ni el neto se redondean antes de tiempo', () => {
  // 5.5 días son 23.8333 al mes; con 0.03 de pasaje, el gasto exacto es S/ 0.715, o 71.5 céntimos, de cada
  // mil. Redondear el gasto primero (72) y restarlo del sueldo daría 99,928 céntimos; el neto exacto es
  // 99,928.5 y, mitad hacia arriba, 99,929.
  const r = P.oferta({ sueldo: '1000', dias: '5.5', horas: '40', pasaje: '0.03', viaje: '', comida: '', otros: '' });
  assert.equal(r.gasto, 72, '71.5 céntimos, mitad hacia arriba');
  assert.equal(r.neto, 99929, 'el neto se redondea de una vez, del número exacto');
  // 5 días y 3.50 de pasaje: 75.8333 de gasto, 1,224.1667 de neto.
  const s = P.oferta({ sueldo: '1300', dias: '5', horas: '40', pasaje: '3.50', viaje: '30', comida: '', otros: '' });
  assert.equal(s.gasto, 7583);
  assert.equal(s.neto, 122417);
  assert.equal(s.horaReal, 665, '1,224.1667 ÷ 184.1667 = 6.6469, o S/ 6.65');
});

test('1,500.50 y 1500.5 son lo mismo; también S/ 1,500.50 y 1500,50', () => {
  const base = con(A, { sueldo: '1500.5' });
  const neto = P.oferta(base).neto;
  for (const escrito of ['1,500.50', 'S/ 1,500.50', 'S/. 1500.5', '1500,50', ' 1 500.50 ']) {
    assert.equal(P.oferta(con(A, { sueldo: escrito })).neto, neto, escrito);
  }
  assert.equal(neto, S(1136.5));
  assert.equal(P.oferta(con(A, { otros: '−50' })).otros, -S(50), 'el signo menos de un teclado de celular también vale');
});

/* ---------- Lo que no se puede ---------- */

const problemas = (entrada) => plano(P.oferta(entrada).problemas).map((p) => `${p.campo}:${p.tipo}`);

test('lo que falta se dice campo por campo: sueldo, días y horas son los que hacen falta', () => {
  const r = P.oferta({ sueldo: '1500' });
  assert.equal(r.estado, 'incompleta');
  assert.deepEqual(problemas({ sueldo: '1500' }), ['dias:falta', 'horas:falta']);
  assert.deepEqual(problemas({ dias: '5' }), ['sueldo:falta', 'horas:falta']);
  assert.match(P.mensaje({ campo: 'dias', tipo: 'falta' }), /días/);
  // Lo demás, vacío, cuenta como cero: quien camina al trabajo no tiene pasaje.
  const sinViaje = P.oferta({ sueldo: '1000', dias: '5', horas: '40' });
  assert.equal(sinViaje.estado, 'lista');
  assert.equal(sinViaje.neto, S(1000));
  assert.equal(sinViaje.horas, 17333);
  assert.deepEqual(plano(sinViaje.vacios), ['pasaje', 'viaje', 'comida', 'otros'], 'dice qué dejó vacío');
  assert.deepEqual(plano(P.oferta(A).vacios), [], 'con todo escrito, no deja nada vacío (un 0 escrito no es vacío)');
});

test('días en cero y horas en cero no se calculan', () => {
  assert.deepEqual(problemas(con(A, { dias: '0' })), ['dias:cero']);
  assert.deepEqual(problemas(con(A, { horas: '0' })), ['horas:cero']);
  assert.deepEqual(problemas(con(A, { horas: '0.00' })), ['horas:cero']);
  assert.equal(P.oferta(con(A, { dias: '0' })).horaReal, undefined, 'sin resultado');
  assert.match(P.mensaje({ campo: 'dias', tipo: 'cero' }), /no puede ser cero/);
});

test('un negativo donde no cabe se rechaza: sueldo, días, horas, pasaje, viaje y comida; «otros» sí puede ser negativo', () => {
  for (const campo of ['sueldo', 'dias', 'horas', 'pasaje', 'viaje', 'comida']) {
    assert.deepEqual(problemas(con(A, { [campo]: '-5' })), [`${campo}:negativo`], campo);
  }
  assert.deepEqual(problemas(con(A, { otros: '-50' })), []);
  assert.equal(P.oferta(con(A, { otros: '-50' })).neto, S(1136 - 50));
  // −0 es cero, no un negativo.
  assert.deepEqual(problemas(con(A, { pasaje: '-0' })), []);
});

test('lo que no es un número, lo que tiene demasiados decimales y lo que es demasiado grande', () => {
  assert.deepEqual(problemas(con(A, { sueldo: 'mil' })), ['sueldo:no-es-numero']);
  assert.deepEqual(problemas(con(A, { dias: '5 dias' })), ['dias:no-es-numero']);
  assert.deepEqual(problemas(con(A, { sueldo: '1e3' })), ['sueldo:no-es-numero']);
  assert.deepEqual(problemas(con(A, { sueldo: '--5' })), ['sueldo:no-es-numero']);
  assert.deepEqual(problemas(con(A, { sueldo: '.' })), ['sueldo:no-es-numero']);
  assert.deepEqual(problemas(con(A, { sueldo: 'NaN' })), ['sueldo:no-es-numero']);
  assert.deepEqual(problemas(con(A, { sueldo: 'Infinity' })), ['sueldo:no-es-numero']);
  assert.deepEqual(problemas(con(A, { pasaje: '3.505' })), ['pasaje:centimos'], 'un monto lleva dos decimales como mucho');
  assert.deepEqual(problemas(con(A, { horas: '40.123' })), ['horas:decimales']);
  assert.deepEqual(problemas(con(A, { dias: '8' })), ['dias:mucho'], 'más de siete días a la semana no cabe');
  assert.deepEqual(problemas(con(A, { horas: '169' })), ['horas:mucho'], 'una semana tiene 168 horas');
  assert.deepEqual(problemas(con(A, { viaje: '1441' })), ['viaje:mucho'], 'un día tiene 1,440 minutos');
  assert.deepEqual(problemas(con(A, { sueldo: '9'.repeat(40) })), ['sueldo:grande']);
  assert.deepEqual(problemas(con(A, { sueldo: '2,000,000' })), ['sueldo:mucho']);
  // Varios a la vez: cada campo dice el suyo.
  assert.deepEqual(problemas(con(A, { sueldo: 'x', dias: '0', horas: '-1' })), ['sueldo:no-es-numero', 'dias:cero', 'horas:negativo']);
});

test('días y horas con decimales valen: 5.5 días, 44.5 horas', () => {
  const r = P.oferta(con(A, { dias: '5.5', horas: '44.5' }));
  assert.equal(r.estado, 'lista');
  assert.equal(r.diasMes, 238333, '5.5 × 52 ÷ 12 = 23.8333');
  assert.equal(r.horasTrabajo, 19283, '44.5 × 52 ÷ 12 = 192.8333');
});

test('ninguna entrada, buena o mala, da NaN, Infinity ni «undefined» en lo que se lee', () => {
  const rarezas = ['', ' ', '0', '-0', '+', '-', 'abc', '1,2,3', '1.2.3', '1e400', '999999999999999999999', '0.00000001', '١٢٣', '5%', 'S/', 'S/ -3', null, undefined, 7, NaN, Infinity];
  const campos = ['sueldo', 'dias', 'horas', 'pasaje', 'viaje', 'comida', 'otros'];
  for (const x of rarezas) {
    for (const campo of campos) {
      for (const base of [A, VACIA]) {
        const r = P.oferta(con(base, { [campo]: x }));
        const palabras = [...r.problemas ?? []].map((p) => P.mensaje(p)).join(' ') + (r.estado === 'lista'
          ? ` ${P.soles(r.neto)} ${P.horasEn(r.horas)} ${r.horaReal == null ? P.sinNada('A', r) : P.soles(r.horaReal)}` : '');
        assert.doesNotMatch(palabras + JSON.stringify(r), /NaN|Infinity|undefined/, `${campo}=${String(x)}`);
        assert.ok(['vacia', 'incompleta', 'error', 'lista'].includes(r.estado), `${campo}=${String(x)}: ${r.estado}`);
        for (const [k, v] of Object.entries(plano(r))) if (typeof v === 'number') assert.ok(Number.isSafeInteger(v), `${campo}=${String(x)}: ${k} = ${v}`);
      }
    }
  }
});

test('cada mensaje de error dice qué casillero revisar y es claro, sin jerga', () => {
  const tipos = ['falta', 'no-es-numero', 'negativo', 'cero', 'mucho', 'centimos', 'decimales', 'grande'];
  const campos = ['sueldo', 'dias', 'horas', 'pasaje', 'viaje', 'comida', 'otros'];
  for (const campo of campos) for (const tipo of tipos) {
    const m = P.mensaje({ campo, tipo });
    assert.equal(typeof m, 'string', `${campo}:${tipo}`);
    assert.ok(m.length > 10 && m.length < 140, `${campo}:${tipo}: «${m}»`);
    assert.doesNotMatch(m, /NaN|Infinity|undefined|error|inválid/i, m);
    assert.match(m, /^[A-ZÁÉÍÓÚÑ¿]/, `${campo}:${tipo}: empieza con mayúscula`);
  }
});

/* ---------- La convención de las semanas, en un solo lugar ---------- */

test('52 ÷ 12 es un dato con nombre: vive en src/datos/ofertas.ts y la cuenta no lo trae escrito', () => {
  assert.deepEqual(plano(ofertas.convencion), { semanas: 52, meses: 12 });
  const cuenta = leer('public/herramientas/ofertas-cuenta.js').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(cuenta, /\b52\b/, 'la cuenta toma las semanas de CODDVISOR_OFERTAS');
  assert.doesNotMatch(cuenta, /\b4\.33\b/, 'tampoco las 4.33 semanas');
  assert.doesNotMatch(cuenta, /\b60\b/, 'ni los 60 minutos de la hora');
  assert.match(cuenta, /convencion\.semanas/);
  assert.match(cuenta, /minutosPorHora/);
});

test('si cambia la convención, cambia la cuenta: 4 semanas por mes (48 ÷ 12) da otro neto', () => {
  const otra = cargar(ARCHIVOS, { CODDVISOR_OFERTAS: { ...ofertas, convencion: { semanas: 48, meses: 12 } } }).CoddvisorOfertas;
  assert.equal(otra.oferta(A).diasMes, 240000, '6 × 48 ÷ 12 = 24 días');
  assert.equal(otra.oferta(A).neto, S(1500 - 24 * 14));
});

/* ---------- Los topes, en un solo lugar: lo que dice el aviso sale del dato ---------- */

const CAMPOS_TOPE = {
  sueldo: { tope: 'dineroMes', frase: /S\/ 1,000,000 al mes/ },
  dias: { tope: 'diasSemana', frase: /\b7 días a la semana/ },
  horas: { tope: 'horasSemana', frase: /\b168 horas a la semana/ },
  pasaje: { tope: 'dineroDia', frase: /S\/ 1,000 por día/ },
  viaje: { tope: 'minutosDia', frase: /\b1,440 minutos de viaje por día/ },
  comida: { tope: 'dineroDia', frase: /S\/ 1,000 por día/ },
  otros: { tope: 'dineroMes', frase: /S\/ 1,000,000 al mes/ },
};
const OTRO_DATO = { dineroMes: 5_000, dineroDia: 50, diasSemana: 6, horasSemana: 100, minutosDia: 600, cifras: 5, decimales: 3 };
const dichos = (cuenta, entrada) => plano(cuenta.oferta(entrada).problemas).map((p) => `${p.campo}:${p.tipo}`);
const cuentaCon = (maximo) => cargar(ARCHIVOS, { CODDVISOR_OFERTAS: { ...ofertas, maximo: { ...ofertas.maximo, ...maximo } } }).CoddvisorOfertas;

test('el aviso de «demasiado grande» dice el tope de cada casillero, el que trae el dato', () => {
  for (const [campo, { frase }] of Object.entries(CAMPOS_TOPE)) {
    assert.match(P.mensaje({ campo, tipo: 'mucho' }), frase, campo);
  }
});

test('el aviso de los montos habla del período del casillero: el pasaje y la comida son por día, no por mes', () => {
  for (const campo of ['pasaje', 'comida']) {
    const m = P.mensaje({ campo, tipo: 'mucho' });
    assert.match(m, /por día/, campo);
    assert.doesNotMatch(m, /mes/, `${campo}: «${m}» no habla de un mes`);
  }
  for (const campo of ['sueldo', 'otros']) assert.match(P.mensaje({ campo, tipo: 'mucho' }), /al mes/, campo);
});

test('si cambian los topes en el dato, cambia lo que dice el aviso y lo que se acepta', () => {
  const otra = cuentaCon(OTRO_DATO);
  const dicho = (campo) => otra.mensaje({ campo, tipo: 'mucho' });
  assert.match(dicho('sueldo'), /S\/ 5,000 al mes/);
  assert.match(dicho('otros'), /S\/ 5,000 al mes/);
  assert.match(dicho('pasaje'), /S\/ 50 por día/);
  assert.match(dicho('comida'), /S\/ 50 por día/);
  assert.match(dicho('dias'), /\b6 días a la semana/);
  assert.match(dicho('horas'), /\b100 horas a la semana/);
  assert.match(dicho('viaje'), /\b600 minutos de viaje por día/);
  for (const campo of Object.keys(CAMPOS_TOPE)) assert.doesNotMatch(dicho(campo), /1,000,000|1,440|\b168\b|\b7 días|S\/ 1,000\b/, `${campo}: ya no dice la cifra vieja`);
  // Y lo que el aviso dice es lo que la cuenta hace: 6 días caben; 7, no.
  assert.deepEqual(dichos(otra, con(A, { dias: '6' })), []);
  assert.deepEqual(dichos(otra, con(A, { dias: '7' })), ['dias:mucho']);
  assert.deepEqual(dichos(otra, con(A, { pasaje: '51' })), ['pasaje:mucho']);
});

test('el aviso del tope es verdad para cada casillero: lo que dice que cabe, cabe; un poco más, no', () => {
  const casos = [['sueldo', '1000000', '1000001'], ['dias', '7', '7.01'], ['horas', '168', '168.01'], ['pasaje', '1000', '1000.01'],
    ['viaje', '1440', '1441'], ['comida', '1000', '1000.01'], ['otros', '1000000', '1000000.01'], ['otros', '-1000000', '-1000000.01']];
  for (const [campo, cabe, no] of casos) {
    assert.deepEqual(dichos(P, con(A, { [campo]: cabe })), [], `${campo}=${cabe}`);
    assert.deepEqual(dichos(P, con(A, { [campo]: no })), [`${campo}:mucho`], `${campo}=${no}`);
  }
});

test('los decimales y las cifras que se leen también salen del dato, y el aviso lo dice', () => {
  assert.match(P.mensaje({ campo: 'pasaje', tipo: 'centimos' }), /\b2 decimales/);
  assert.match(P.mensaje({ campo: 'horas', tipo: 'decimales' }), /\b2 decimales/);
  const otra = cuentaCon(OTRO_DATO);
  assert.match(otra.mensaje({ campo: 'pasaje', tipo: 'centimos' }), /\b3 decimales/);
  assert.match(otra.mensaje({ campo: 'horas', tipo: 'decimales' }), /\b3 decimales/);
  assert.deepEqual(dichos(otra, con(A, { pasaje: '3.505' })), [], 'con tres decimales, 3.505 se lee');
  assert.deepEqual(dichos(otra, con(A, { pasaje: '3.5051' })), ['pasaje:centimos']);
  // Más cifras enteras que las del dato: «grande», sin leerlo.
  assert.deepEqual(dichos(otra, con(A, { sueldo: '123456' })), ['sueldo:grande']);
  assert.deepEqual(dichos(otra, con(A, { sueldo: '12345' })), ['sueldo:mucho']);
  assert.equal(P.oferta(con(A, { sueldo: '1'.repeat(12) })).problemas[0].tipo, 'mucho', 'con el dato de hoy, 12 cifras aún se leen');
  assert.equal(P.oferta(con(A, { sueldo: '1'.repeat(13) })).problemas[0].tipo, 'grande');
});

test('la cuenta no trae escrito ningún tope ni límite: ni «siete días», ni 168, ni 1,440, ni «dos decimales», ni 12 cifras', () => {
  const cuenta = leer('public/herramientas/ofertas-cuenta.js').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(cuenta, /\b168\b|1,?440\b|\bsiete\b|\bdos decimales\b|\b7 días|\b12\b|demasiado grande para un mes/i);
  assert.match(cuenta, /\.cifras\b/);
  assert.match(cuenta, /\.decimales\b/);
  for (const k of ['cifras', 'decimales', 'dineroMes', 'dineroDia', 'diasSemana', 'horasSemana', 'minutosDia']) {
    assert.equal(Number.isInteger(ofertas.maximo[k]), true, `src/datos/ofertas.ts: maximo.${k}`);
  }
});

test('sin sus datos (CODDVISOR_OFERTAS) o sin montos.js, la cuenta no se registra, ni a medias', () => {
  assert.equal(cargar(ARCHIVOS, {}).CoddvisorOfertas, undefined);
  assert.equal(cargar(['ofertas-cuenta.js'], { ...VENTANA }).CoddvisorOfertas, undefined);
});

/* ---------- Lo que se comparte ---------- */

test('el resumen para WhatsApp: los números de cada oferta, la diferencia y el enlace al pie', () => {
  const listas = [{ letra: 'A', r: P.oferta(A) }, { letra: 'B', r: P.oferta(B) }];
  const texto = P.resumen(listas, ENLACE);
  assert.match(texto, /Oferta A/);
  assert.match(texto, /S\/ 1,136\.00/);
  assert.match(texto, /247\.00 horas/);
  assert.match(texto, /S\/ 4\.60/);
  assert.match(texto, /Oferta B/);
  assert.match(texto, /S\/ 1,235\.00/);
  assert.match(texto, /184\.17 horas/);
  assert.match(texto, /S\/ 6\.71/);
  assert.match(texto, /S\/ 99\.00 más al mes/);
  assert.match(texto, /62\.8 horas menos/);
  assert.ok(texto.trimEnd().endsWith(ENLACE), 'el enlace va en la línea de abajo, sin nada después');
  assert.equal(ENLACE.split('?de=')[1], 'compartido');
  assert.doesNotMatch(texto, /NaN|Infinity|undefined|elija/i);
  // Una sola oferta no tiene con qué compararse: no hay línea de diferencia.
  assert.doesNotMatch(P.resumen([listas[0]], ENLACE), /más al mes|menos al mes|Diferencia/);
  // Con un neto negativo, dice que no le queda nada.
  assert.match(P.resumen([{ letra: 'A', r: P.oferta(D) }], ENLACE), /no me queda nada por hora/i);
});

test('el enlace de WhatsApp: https://wa.me/?text= más el resumen codificado, sin número', () => {
  const texto = P.resumen([{ letra: 'A', r: P.oferta(A) }, { letra: 'B', r: P.oferta(B) }], ENLACE);
  const url = P.enlaceWhatsapp(texto);
  assert.ok(url.startsWith('https://wa.me/?text='), 'sin número: la persona elige el contacto');
  assert.doesNotMatch(url.split('?text=')[0], /\d/, 'ningún número en la dirección');
  assert.equal(decodeURIComponent(url.slice('https://wa.me/?text='.length)), texto);
  assert.ok(url.includes('%0A'), 'los saltos de línea van como %0A');
  assert.ok(url.includes('%C3%B1') || !/ñ/.test(texto), 'la ñ y las tildes bien codificadas');
  assert.equal(url.includes(' '), false);
});

/* ---------- La invitación a Talento ---------- */

const TALENTO = 'https://talento.coddvisor.com/';

// La invitación es la de todo el sitio (src/components/InvitacionTalento.astro, src/talento/enlaces.ts):
// antes esta herramienta tenía la suya, con otro texto («Ver avisos de mi ciudad»), y al prender la bandera
// habría dicho dos cosas distintas. Lo mismo se corrigió en «Aviso a un familiar antes de ir».
test('con Talento cerrado no hay invitación', () => {
  assert.equal(invitacionDeTalento({ abierto: false, href: TALENTO }), null);
});

test('con Talento abierto hay una sola, la de todo el sitio, con el enlace ?de=herramienta', () => {
  assert.equal(propia.invitacionTalento, undefined, 'ofertas.ts ya no trae su propia invitación');
  assert.equal(ofertas.compartir.alTalento, undefined, 'ni su propia marca para Talento');
  const i = invitacionDeTalento({ abierto: true, href: TALENTO });
  assert.equal(i.href, `${TALENTO}?de=herramienta`);
  assert.equal(i.texto, rotulos.invitacion.texto);
  assert.match(i.texto, /no le cuesta nada/i);
  assert.equal(conOrigen('https://talento.coddvisor.com/avisos/?x=1', 'herramienta'), 'https://talento.coddvisor.com/avisos/?x=1&de=herramienta');
  assert.equal(conOrigen(TALENTO, 'herramienta'), conOrigen(`${TALENTO}?de=otra`, 'herramienta'), 'si ya trae «de», lo cambia, no lo repite');
  // Lo que se comparte por WhatsApp sigue marcado ?de=compartido.
  assert.equal(ofertas.compartir.alCompartir, 'compartido');
});

