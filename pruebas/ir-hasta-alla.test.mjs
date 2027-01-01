// La herramienta «¿Me conviene ir hasta allá?» (/herramientas/me-conviene-ir-hasta-alla/): su cuenta
// (public/herramientas/ir-hasta-alla-cuenta.js), su pantalla (public/herramientas/ir-hasta-alla.js) y su página.
//
// La cuenta, con fracciones exactas y un solo redondeo al final, mitad hacia arriba:
//   días_mes = días × 52 ÷ 12;  pasajes = pasaje × días_mes;  neto = sueldo − pasajes;
//   horas_fuera = (horas de trabajo + horas de viaje) × días_mes;  por_hora = neto ÷ horas_fuera.
// Los casos de la ficha del editor, comprobados a mano con fracciones:
//   1: S/ 1,400, pasaje 8, 6 días, 8 h + 3 h → 26 días, pasajes 208, neto 1,192, 286 horas, 1192/286 = 4.1678 → 4.17
//   2: S/ 1,230, pasaje 0, 6 días, 8 h + 0.5 h → neto 1,230, 221 horas, 1230/221 = 5.5656 → 5.57 (más que el 1)
//      diferencia por hora: 1230/221 − 1192/286 = 1.3978 → 1.40; al mes: 1,230 − 1,192 = 38.00
//   3: pasajes mayores que el sueldo → neto negativo, sin «por hora», con aviso
//   4: horas de trabajo en cero o vacías → no divide, pide el dato
//   5: «8,50» y «8.50» se leen igual; «1,400» y «1.400» también
//   6: sin segundo trabajo, no hay comparación

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { cargar, paginaFalsa, faltanEnLaPagina } from './pagina-falsa.mjs';
import { irHastaAlla } from '../src/datos/ir-hasta-alla.ts';
import { ofertas } from '../src/datos/ofertas.ts';
import { herramientas } from '../src/datos/herramientas.ts';
import { minimaVigente } from '../src/datos/laboral.ts';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const plano = (x) => JSON.parse(JSON.stringify(x));
const HREF = '/herramientas/me-conviene-ir-hasta-alla/';
const ENLACE = 'https://www.coddvisor.com/herramientas/me-conviene-ir-hasta-alla/?de=compartido';
const VENTANA = { CODDVISOR_IR: { ...plano(irHastaAlla), enlace: ENLACE } };
const CUENTA = ['montos.js', 'ir-hasta-alla-cuenta.js'];
const PANTALLA = [...CUENTA, 'ir-hasta-alla.js'];
const PAGINA = 'src/pages/herramientas/me-conviene-ir-hasta-alla.astro';
const P = cargar(CUENTA, { ...VENTANA }).CoddvisorIrHastaAlla;
const S = (soles) => Math.round(soles * 100);

const UNO = { sueldo: '1,400', pasaje: '8', dias: '6', horas: '8', viaje: '3' };
const DOS = { sueldo: '1230', pasaje: '0', dias: '6', horas: '8', viaje: '0,5' };
const con = (base, cambios) => ({ ...base, ...cambios });

/* ---------- La cuenta: los casos de la ficha ---------- */

test('caso 1: S/ 1,400, pasaje 8, 6 días, 8 h de trabajo y 3 h de viaje', () => {
  const r = P.trabajo(UNO);
  assert.equal(r.estado, 'listo');
  assert.equal(r.diasMes, 260000, '26 días al mes');
  assert.equal(r.pasajes, S(208));
  assert.equal(r.neto, S(1192));
  assert.equal(r.horasFuera, 28600, '286 horas fuera de casa');
  assert.equal(r.horasViaje, 7800, '78 de esas horas, de viaje');
  assert.equal(r.porHora, S(4.17));
  assert.equal(r.sinNada, false);
});

test('caso 2: el segundo trabajo gana más por hora que el primero', () => {
  const a = P.trabajo(UNO), b = P.trabajo(DOS);
  assert.equal(b.estado, 'listo');
  assert.equal(b.neto, S(1230));
  assert.equal(b.horasFuera, 22100);
  assert.equal(b.porHora, S(5.57));
  const c = P.comparar(a, b);
  assert.equal(c.masPorHora, 'b');
  assert.equal(c.porHora, S(1.40), 'se redondea la diferencia exacta, no la resta de dos redondeos');
  assert.equal(c.alMes, S(38));
  const frase = P.comparacionEnPalabras('A', 'B', c);
  assert.match(frase, /B/);
  assert.match(frase, /S\/ 1\.40/);
  assert.match(frase, /S\/ 38\.00/);
  assert.doesNotMatch(frase, /acept|elija|le conviene/i, 'no recomienda');
});

test('caso 3: pasajes mayores que el sueldo dan un neto negativo, con aviso claro', () => {
  const r = P.trabajo({ sueldo: '200', pasaje: '10', dias: '6', horas: '8', viaje: '2' });
  assert.equal(r.estado, 'listo');
  assert.equal(r.pasajes, S(260));
  assert.equal(r.neto, S(-60));
  assert.equal(r.porHora, null);
  assert.equal(r.sinNada, true);
  const aviso = P.sinNada('A', r);
  assert.match(aviso, /más que el sueldo/);
  assert.match(aviso, /S\/ 60\.00/);
  assert.equal(P.soles(r.neto), '\u2212 S/ 60.00');
});

test('caso 4: horas en cero o vacías no dividen: piden el dato', () => {
  for (const horas of ['', '0', '0.00']) {
    const r = P.trabajo(con(UNO, { horas }));
    assert.notEqual(r.estado, 'listo', `horas «${horas}»`);
    assert.equal(r.porHora, undefined);
    assert.equal(r.problemas[0].campo, 'horas');
    assert.match(P.aviso(r), /horas de trabajo/);
  }
  const vacio = P.trabajo(con(UNO, { dias: '' }));
  assert.equal(vacio.estado, 'incompleto');
  assert.match(P.aviso(vacio), /días/);
  assert.equal(P.trabajo(con(UNO, { dias: '0' })).problemas[0].tipo, 'cero');
});

test('caso 5: la coma y el punto decimal se leen igual', () => {
  const base = P.trabajo(con(UNO, { pasaje: '8.50' }));
  assert.deepEqual(plano(P.trabajo(con(UNO, { pasaje: '8,50' }))), plano(base));
  assert.deepEqual(plano(P.trabajo(con(UNO, { pasaje: 'S/ 8,50' }))), plano(base));
  assert.deepEqual(plano(P.trabajo(con(UNO, { sueldo: '1.400' }))), plano(P.trabajo(UNO)));
  assert.deepEqual(plano(P.trabajo(con(UNO, { sueldo: '1400' }))), plano(P.trabajo(UNO)));
  assert.deepEqual(plano(P.trabajo(con(UNO, { viaje: '3,0' }))), plano(P.trabajo(UNO)));
  assert.deepEqual(plano(P.trabajo(DOS)), plano(P.trabajo(con(DOS, { viaje: '0.5' }))));
});

test('caso 6: sin segundo trabajo no hay comparación', () => {
  const p = abrir({ campos: llenar(UNO, {}) });
  assert.equal(p.de('[data-r="comparacion"]').hidden, true);
  assert.equal(p.r('comparacion'), '');
  assert.equal(p.de('[data-r="tarjeta-b"]').hidden, true);
  assert.equal(p.de('[data-r="tarjeta-a"]').hidden, false);
});

/* ---------- La cuenta: lo que no sirve ---------- */

test('lo mal escrito no calcula y dice qué casillero corregir, sin NaN ni undefined', () => {
  const casos = [
    [{ sueldo: 'mil' }, 'sueldo', 'no-es-numero'],
    [{ pasaje: '-3' }, 'pasaje', 'negativo'],
    [{ dias: '8' }, 'dias', 'mucho'],
    [{ pasaje: '1500' }, 'pasaje', 'mucho'],
    [{ sueldo: '1400.555' }, 'sueldo', 'decimales'],
    [{ sueldo: '1234567890123' }, 'sueldo', 'grande'],
    [{ horas: '20', viaje: '5' }, 'viaje', 'dia-largo'],
  ];
  for (const [cambio, campo, tipo] of casos) {
    const r = P.trabajo(con(UNO, cambio));
    assert.equal(r.estado, 'error', JSON.stringify(cambio));
    assert.deepEqual(plano(r.problemas[0]), { campo, tipo }, JSON.stringify(cambio));
    const texto = P.aviso(r);
    assert.ok(texto.length > 10);
    assert.doesNotMatch(texto, /NaN|undefined|Infinity|null/);
  }
  assert.equal(P.trabajo({}).estado, 'vacio');
  assert.equal(P.trabajo({ sueldo: '', pasaje: ' ', dias: '', horas: '', viaje: '' }).estado, 'vacio');
});

test('el viaje en cero vale: quien trabaja cerca no pone horas de viaje', () => {
  const r = P.trabajo(con(UNO, { viaje: '0', pasaje: '0' }));
  assert.equal(r.estado, 'listo');
  assert.equal(r.horasFuera, 20800);
});

test('la comparación también cuando el primero gana más por hora, y cuando empatan', () => {
  const a = P.trabajo(DOS), b = P.trabajo(UNO);
  const c = P.comparar(a, b);
  assert.equal(c.masPorHora, 'a');
  assert.equal(c.alMes, S(-38));
  assert.match(P.comparacionEnPalabras('A', 'B', c), /menos/);
  const igual = P.comparar(P.trabajo(UNO), P.trabajo(UNO));
  assert.equal(igual.masPorHora, null);
  assert.match(P.comparacionEnPalabras('A', 'B', igual), /lo mismo/);
});

// Un trabajo donde no queda nada no tiene «por hora»: la pantalla no lo muestra y la frase no puede compararlo.
const PIERDE = { sueldo: '200', pasaje: '10', dias: '6', horas: '8', viaje: '2' }; // neto − 60
const PIERDE_MENOS = con(PIERDE, { pasaje: '9' }); // neto − 34
const EN_CERO = con(PIERDE, { sueldo: '260' }); // neto 0
const frase = (a, b) => P.comparacionEnPalabras('A', 'B', P.comparar(P.trabajo(a), P.trabajo(b)));

test('si en un trabajo no queda nada, no se compara por hora: solo lo que queda al mes', () => {
  for (const otro of [PIERDE, EN_CERO]) {
    for (const [a, b, letra] of [[UNO, otro, 'B'], [otro, UNO, 'A']]) {
      const texto = frase(a, b);
      assert.match(texto, new RegExp(`En el trabajo ${letra} no le queda nada`));
      assert.doesNotMatch(texto, /más por cada hora/);
      assert.match(texto, /Al mes, después de pasajes/);
    }
  }
  assert.match(frase(UNO, PIERDE), /el trabajo B le deja S\/ 1,252\.00 menos que el A/);
});

test('si no queda nada en ninguno, dice con cuál pone menos de su bolsillo', () => {
  assert.equal(frase(PIERDE, PIERDE_MENOS), 'En ninguno de los dos le queda nada después de pasajes. Con el trabajo B pondría S/ 26.00 menos de su bolsillo al mes.');
  assert.match(frase(PIERDE_MENOS, PIERDE), /Con el trabajo A pondría S\/ 26\.00 menos/);
  assert.equal(frase(PIERDE, PIERDE), 'En ninguno de los dos le queda nada después de pasajes.');
});

test('cuando por hora es casi igual, la frase no contradice las dos tarjetas', () => {
  const t = (sueldo, pasaje, dias, horas, viaje) => ({ sueldo, pasaje, dias, horas, viaje });
  const casos = [
    [UNO, con(UNO, { sueldo: '1400.01' }), 0], // las dos tarjetas, igual
    [t('1200', '0', '5', '8', '2'), t('1295', '0', '6', '8', '1'), 1], // tarjetas 5.54 y 5.53, diferencia exacta menor que un céntimo
    [t('1200', '0', '5', '8', '1'), t('1350', '7', '5', '8', '1'), 0], // tarjetas 6.15 y 6.15, diferencia exacta que redondea a 0.01
  ];
  for (const [a, b, entreTarjetas] of casos) {
    assert.equal(Math.abs(P.trabajo(a).porHora - P.trabajo(b).porHora), entreTarjetas);
    const texto = frase(a, b);
    assert.match(texto, /los dos le dejan casi lo mismo\./);
    assert.doesNotMatch(texto, /más por cada hora|céntimo/);
  }
});

test('la pantalla y el WhatsApp tampoco comparan por hora un trabajo donde no queda nada', () => {
  const p = abrir({ campos: llenar(UNO, PIERDE) });
  assert.match(p.r('comparacion'), /En el trabajo B no le queda nada/);
  assert.doesNotMatch(p.r('comparacion'), /más por cada hora/);
  const texto = P.resumen([{ letra: 'A', r: P.trabajo(PIERDE) }, { letra: 'B', r: P.trabajo(EN_CERO) }], ENLACE);
  assert.match(texto, /Diferencia: En ninguno de los dos le queda nada después de pasajes\. Con el trabajo B pondría S\/ 60\.00 menos/);
});

test('el resumen para WhatsApp lleva los números, el enlace y no pide número de teléfono', () => {
  const texto = P.resumen([{ letra: 'A', r: P.trabajo(UNO) }, { letra: 'B', r: P.trabajo(DOS) }], ENLACE);
  assert.match(texto, /S\/ 1,192\.00/);
  assert.match(texto, /286/);
  assert.match(texto, /S\/ 4\.17/);
  assert.match(texto, /S\/ 5\.57/);
  assert.ok(texto.trim().endsWith(ENLACE));
  const enlace = P.enlaceWhatsapp(texto);
  assert.ok(enlace.startsWith('https://wa.me/?text='));
  assert.equal(decodeURIComponent(enlace.slice('https://wa.me/?text='.length)), texto);
  const solo = P.resumen([{ letra: 'A', r: P.trabajo(UNO) }], ENLACE);
  assert.doesNotMatch(solo, /Diferencia/);
});

test('la cuenta no trae escrita la convención: sin el dato, no se registra', () => {
  const cuenta = leer('public/herramientas/ir-hasta-alla-cuenta.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(cuenta, /\b52\b|\b4\.33\b|1230|1,230/);
  assert.equal(cargar(CUENTA, {}).CoddvisorIrHastaAlla, undefined);
  assert.equal(cargar(['ir-hasta-alla-cuenta.js'], { ...VENTANA }).CoddvisorIrHastaAlla, undefined, 'sin montos.js tampoco');
  assert.deepEqual(irHastaAlla.convencion, ofertas.convencion, 'la misma vara que «Compare dos ofertas»');
});

/* ---------- La pantalla ---------- */

const NOMBRES = ['sueldo', 'pasaje', 'dias', 'horas', 'viaje'];
function llenar(a, b) {
  const campos = {};
  for (const n of NOMBRES) { campos[`a-${n}`] = a[n] ?? ''; campos[`b-${n}`] = b[n] ?? ''; }
  return campos;
}
const abrir = ({ campos = llenar({}, {}), ventana = VENTANA, archivos = PANTALLA, globales } = {}) =>
  paginaFalsa({ archivos, formulario: 'ir', campos, ventana: { ...ventana }, globales });

test('la pantalla vacía pide los datos y no muestra resultados', () => {
  const p = abrir();
  assert.equal(p.r('veredicto'), 'Escriba un trabajo');
  assert.equal(p.de('[data-r="tarjeta-a"]').hidden, true);
  assert.equal(p.de('[data-r="whatsapp"]').hidden, true);
});

test('con los dos trabajos, pinta cada uno y dice cuál deja más por hora', () => {
  const p = abrir({ campos: llenar(UNO, DOS) });
  assert.equal(p.r('neto-a'), 'S/ 1,192.00');
  assert.equal(p.r('fuera-a'), '286.00');
  assert.equal(p.r('hora-a'), 'S/ 4.17');
  assert.equal(p.r('hora-b'), 'S/ 5.57');
  assert.equal(p.de('[data-r="comparacion"]').hidden, false);
  assert.match(p.r('comparacion'), /B/);
  assert.equal(p.de('[data-r="whatsapp"]').hidden, false);
  assert.match(p.de('[data-r="whatsapp"]').getAttribute('href'), /^https:\/\/wa\.me\/\?text=/);
  // La barra del tiempo: el viaje es 78 de 286 horas en A.
  assert.equal(p.de('[data-r="barra-viaje-a"]').style.width, '27.3%');
});

test('el neto negativo se ve y se explica en la pantalla', () => {
  const p = abrir({ campos: llenar({ sueldo: '200', pasaje: '10', dias: '6', horas: '8', viaje: '2' }, {}) });
  assert.equal(p.r('neto-a'), '\u2212 S/ 60.00');
  assert.equal(p.r('hora-a'), 'No le queda nada');
  assert.equal(p.de('[data-r="explica"]').hidden, false);
  assert.match(p.r('explica'), /más que el sueldo/);
});

test('un casillero mal escrito se marca y se avisa en su trabajo', () => {
  const p = abrir({ campos: llenar(con(UNO, { horas: '0' }), {}) });
  assert.equal(p.form.elements['a-horas'].getAttribute('aria-invalid'), 'true');
  assert.equal(p.de('[data-r="aviso-a"]').hidden, false);
  assert.match(p.r('aviso-a'), /horas de trabajo/);
  assert.equal(p.de('[data-r="tarjeta-a"]').hidden, true);
});

test('sin la cuenta, la pantalla dice «No cargó la cuenta»', () => {
  const p = abrir({ archivos: ['ir-hasta-alla.js'] });
  assert.equal(p.r('veredicto'), 'No cargó la cuenta');
  const sinMontos = abrir({ archivos: ['ir-hasta-alla-cuenta.js', 'ir-hasta-alla.js'] });
  assert.equal(sinMontos.r('veredicto'), 'No cargó la cuenta');
});

test('el ejemplo pone los dos trabajos de la guía', () => {
  const p = abrir();
  (p.de('[data-accion="ejemplo"]').oyentes.click || []).forEach((f) => f({}));
  assert.equal(p.form.elements['a-sueldo'].value, irHastaAlla.ejemplo[0].sueldo);
  assert.equal(p.r('hora-a'), 'S/ 4.17');
  assert.equal(p.r('hora-b'), 'S/ 5.66');
});

test('las cifras del ejemplo de la guía son las que da la cuenta con el ejemplo', () => {
  const [a, b] = irHastaAlla.ejemplo.map((e) => P.trabajo(e));
  const c = P.comparar(a, b);
  const guia = leer(PAGINA);
  for (const cifra of [P.soles(a.pasajes), P.soles(a.neto), P.soles(a.porHora), P.soles(b.neto), P.soles(b.porHora), P.soles(c.alMes)]) {
    assert.ok(guia.includes(cifra), `la guía dice ${cifra}`);
  }
  assert.ok(guia.includes(`${a.horasFuera / 100} horas`), 'horas del primero');
  assert.ok(guia.includes(`${b.horasFuera / 100} horas`), 'horas del segundo');
  assert.ok(guia.includes(`${(a.horasFuera - b.horasFuera) / 100} horas más en su casa`));
});

test('la prueba de silencio: nada sale de la página ni se guarda', () => {
  const llamadas = [];
  const anota = (nombre) => (...a) => { llamadas.push(`${nombre}(${a.join(', ')})`); return Promise.resolve({ ok: true }); };
  const clase = (nombre) => class { constructor() { llamadas.push(`new ${nombre}`); } };
  const p = paginaFalsa({
    archivos: PANTALLA, formulario: 'ir', campos: llenar(UNO, DOS), ventana: { ...VENTANA },
    guardado: { datos: {}, getItem: anota('localStorage.getItem'), setItem: anota('localStorage.setItem'), removeItem: anota('localStorage.removeItem') },
    globales: { fetch: anota('fetch'), XMLHttpRequest: clase('XMLHttpRequest'), WebSocket: clase('WebSocket'), Image: clase('Image'),
      sessionStorage: { getItem: anota('sessionStorage.getItem'), setItem: anota('sessionStorage.setItem') },
      navigator: { sendBeacon: anota('navigator.sendBeacon') } },
  });
  p.escribir({ 'a-sueldo': '1500', 'b-pasaje': '2' });
  (p.de('[data-accion="ejemplo"]').oyentes.click || []).forEach((f) => f({}));
  (p.de('[data-accion="borrar"]').oyentes.click || []).forEach((f) => f({}));
  assert.deepEqual(llamadas, []);
  for (const archivo of ['ir-hasta-alla-cuenta.js', 'ir-hasta-alla.js']) {
    assert.doesNotMatch(leer(`public/herramientas/${archivo}`), /fetch\(|localStorage|sessionStorage|XMLHttpRequest|sendBeacon|window\.open/, archivo);
  }
});

test('todo lo que la pantalla busca existe en la página', () => {
  const p = abrir({ campos: llenar(UNO, DOS) });
  (p.de('[data-accion="ejemplo"]').oyentes.click || []).forEach((f) => f({}));
  const armados = {
    name: ['a', 'b'].flatMap((l) => NOMBRES.map((n) => `${l}-${n}`)),
    'data-r': ['a', 'b'].flatMap((l) => ['tarjeta', 'aviso', 'neto', 'pasajes', 'fuera', 'hora', 'barra-trabajo', 'barra-viaje', 'texto-viaje'].map((k) => `${k}-${l}`)),
  };
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'me-conviene-ir-hasta-alla.astro', armados), []);
});

/* ---------- La página ---------- */

test('la página está en la lista, en «Buscar trabajo», y carga montos.js antes que su cuenta', () => {
  const h = herramientas.filter((x) => x.href === HREF);
  assert.equal(h.length, 1);
  assert.equal(h[0].categoria, 'Buscar trabajo');
  const pagina = leer(PAGINA);
  const orden = [...pagina.matchAll(/<script\b[^>]*\/herramientas\/([\w-]+\.js)/g)].map((m) => m[1]);
  assert.ok(orden.includes('montos.js'));
  assert.ok(orden.indexOf('montos.js') < orden.indexOf('ir-hasta-alla-cuenta.js'));
  assert.ok(orden.indexOf('ir-hasta-alla-cuenta.js') < orden.indexOf('ir-hasta-alla.js'));
  assert.match(pagina, /method="dialog"/, 'Enter no manda nada a ninguna dirección');
});

test('el sueldo mínimo no está escrito a mano: sale de los datos del sitio, con su norma y su fecha', () => {
  const pagina = leer(PAGINA);
  const sinComentarios = pagina.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(sinComentarios, /1,230|1230|015-2026/);
  assert.match(pagina, /minimaVigente\(/);
  assert.match(pagina, /minima\.norma/);
  assert.match(pagina, /minima\.desde/);
  const m = minimaVigente('2027-01-01');
  assert.equal(m.rmv, 123000, 'al 1-ene-2027 rige la del D.S. 015-2026-TR: el segundo tramo no se ha publicado');
});

test('la página dice que no es una recomendación, trata de usted y no usa el punto medio', () => {
  const pagina = leer(PAGINA);
  assert.match(pagina, /No le dice si debe aceptar/);
  for (const archivo of [PAGINA, 'public/herramientas/ir-hasta-alla.js', 'public/herramientas/ir-hasta-alla-cuenta.js', 'src/datos/ir-hasta-alla.ts']) {
    assert.doesNotMatch(leer(archivo), /\u00b7/, archivo);
    assert.doesNotMatch(leer(archivo), /\b(tú|tienes|puedes|quieres)\b/i, `${archivo}: trato de usted`);
  }
});

test('la página armada está en dist, sin la cifra del mínimo inventada', { skip: !existsSync(new URL('../dist/herramientas/me-conviene-ir-hasta-alla/index.html', import.meta.url)) && 'sin dist/: corra npm run build' }, () => {
  const html = leer('dist/herramientas/me-conviene-ir-hasta-alla/index.html');
  assert.match(html, /S\/(&nbsp;|\s)1,230/);
  assert.match(html, /D\.S\. 015-2026-TR/);
  assert.match(html, /1 de octubre de 2026/);
  assert.match(html, /window\.CODDVISOR_IR/);
});
