// La herramienta «Aviso a un familiar antes de ir»: su cuenta (public/herramientas/aviso-familiar-cuenta.js),
// su pantalla (public/herramientas/aviso-familiar.js) y todo lo que dice, que vive en un solo lugar
// (src/datos/aviso-familiar.ts).
//
// No hay aritmética: es una composición de texto con la fecha y la hora de Lima. Lo que se cuida:
// - el mensaje sale igual siempre (los casos de la ficha 11 de «Herramientas que no le cuestan nada»);
// - la fecha y la hora se escriben con la tabla propia de nombres (no con Intl, cuyo «a. m.» cambia con
//   la versión de ICU) y con la hora de Lima (UTC-5, sin horario de verano), que sale de los datos;
// - el enlace de WhatsApp lleva el mensaje codificado, sin número;
// - un campo vacío nunca sale como «undefined»;
// - lo escrito no se guarda ni se envía a ninguna parte (la prueba de silencio);
// - las seis comprobaciones traen su autoridad y su fecha, y solo de las alertas leídas el 15-dic-2026;
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar, paginaFalsa } from './pagina-falsa.mjs';
import { paraElNavegador, comprobaciones, fuentes, loQueNoEs, fuenteDe, lista } from '../src/datos/aviso-familiar.ts';
import { rotulos } from '../src/datos/talento-guias.ts';
import { MESES, DIAS } from '../src/datos/herramientas.ts';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const CUENTA = 'aviso-familiar-cuenta.js';
const PANTALLA = 'aviso-familiar.js';
const plano = (x) => JSON.parse(JSON.stringify(x));

const A = cargar([CUENTA], { CODDVISOR_AVISO: plano(paraElNavegador) }).CoddvisorAviso;
const utc = (iso) => new Date(iso).getTime();
// La cita de la ficha: martes 12 de enero de 2027, 9:30 a. m., hora de Lima.
const FICHA = { negocio: 'Tienda Las Flores', direccion: 'Jr. Lima 123, a una cuadra del paradero', dia: '2027-01-12', hora: '09:30', con: 'Rosa', enlace: '' };
// Un «ahora» antes de la cita (el 20-dic-2026, a las 10:00 en Lima, que son las 15:00 UTC).
const AHORA = utc('2026-12-20T15:00:00Z');
const armar = (cambios = {}, ahora = AHORA) => A.armar({ ...FICHA, ...cambios }, ahora);
const lineas = (r) => r.mensaje.split('\n');

/* ---------- El mensaje de la ficha ---------- */

test('el caso de la ficha: Tienda Las Flores, martes 12 de enero de 2027, 9:30 a. m., con Rosa', () => {
  const r = armar();
  assert.equal(r.estado, 'listo');
  assert.equal(r.cuando, 'martes 12 de enero de 2027, 9:30 a. m.');
  assert.deepEqual(lineas(r), [
    'Voy a una cita con un negocio que no conozco. Le dejo los datos:',
    'Negocio: Tienda Las Flores',
    'Dirección: Jr. Lima 123, a una cuadra del paradero',
    'Día y hora: martes 12 de enero de 2027, 9:30 a. m.',
    'Me recibe Rosa',
    'Le escribo al llegar y al salir',
  ]);
  assert.equal(lineas(r).at(-1), 'Le escribo al llegar y al salir', 'la última línea es siempre esa');
  assert.ok(!r.mensaje.includes('https'), 'sin enlace del aviso, el mensaje no lleva «https»');
  assert.ok(!/aviso:/i.test(r.mensaje), 'sin enlace del aviso, no hay línea de aviso');
  assert.deepEqual(plano(r.avisos), []);
});

test('con el enlace del aviso, su línea sale una vez y el enlace queda intacto', () => {
  const enlace = 'https://talento.coddvisor.com/avisos/123';
  const r = armar({ enlace });
  const con = lineas(r).filter((l) => l.includes(enlace));
  assert.equal(con.length, 1);
  assert.equal(con[0], `Aviso: ${enlace}`);
  assert.equal(r.mensaje.split(enlace).length - 1, 1, 'el enlace sale una sola vez');
  assert.equal(lineas(r).at(-1), 'Le escribo al llegar y al salir');
  // La línea del aviso va antes del cierre y después de «Me recibe».
  assert.deepEqual(lineas(r).slice(-3), ['Me recibe Rosa', `Aviso: ${enlace}`, 'Le escribo al llegar y al salir']);
});

test('sin «con quién», el mensaje sale sin esa línea y sin la palabra «undefined»', () => {
  const r = armar({ con: '' });
  assert.equal(r.estado, 'listo');
  assert.ok(!r.mensaje.includes('Me recibe'));
  assert.ok(!/undefined|null|NaN/.test(r.mensaje));
});

test('lo escrito se limpia: espacios de más, saltos de línea pegados y letras de control', () => {
  const r = armar({ negocio: '  Tienda   Las\nFlores\t', direccion: 'Jr.\r\nLima   123\u0007', con: '  Rosa  ' });
  assert.equal(lineas(r)[1], 'Negocio: Tienda Las Flores');
  assert.equal(lineas(r)[2], 'Dirección: Jr. Lima 123');
  assert.equal(lineas(r)[4], 'Me recibe Rosa');
  assert.equal(lineas(r).length, 6, 'un pegado con saltos no agrega líneas al mensaje');
});

test('lo escrito no se interpreta: el signo $, las etiquetas y los símbolos salen tal cual', () => {
  const sucios = ["$& $1 $' $$", '<b>x</b><script>alert(1)</script>', '{negocio} {con}', '100% real & más #1 ?x=1'];
  for (const texto of sucios) {
    const r = armar({ negocio: texto, direccion: texto, con: texto });
    assert.equal(lineas(r)[1], `Negocio: ${texto}`, texto);
    assert.equal(lineas(r)[2], `Dirección: ${texto}`, texto);
    assert.equal(lineas(r)[4], `Me recibe ${texto}`, texto);
  }
});

/* ---------- La fecha y la hora de Lima, con la tabla propia ---------- */

test('la hora: 12 de la noche es «12:00 a. m.», el mediodía «12:00 p. m.» y los minutos llevan su cero', () => {
  const hora = (hora) => armar({ hora }).cuando.replace('martes 12 de enero de 2027, ', '');
  assert.equal(hora('00:00'), '12:00 a. m.');
  assert.equal(hora('00:05'), '12:05 a. m.');
  assert.equal(hora('00:59'), '12:59 a. m.');
  assert.equal(hora('01:00'), '1:00 a. m.');
  assert.equal(hora('09:30'), '9:30 a. m.');
  assert.equal(hora('11:59'), '11:59 a. m.');
  assert.equal(hora('12:00'), '12:00 p. m.');
  assert.equal(hora('12:30'), '12:30 p. m.');
  assert.equal(hora('13:05'), '1:05 p. m.');
  assert.equal(hora('18:45'), '6:45 p. m.');
  assert.equal(hora('23:59'), '11:59 p. m.');
  // Los segundos que algunos teléfonos agregan no cambian nada, y una hora sin el cero de adelante también se lee.
  assert.equal(hora('09:30:00'), '9:30 a. m.');
  assert.equal(hora('9:30'), '9:30 a. m.');
});

test('cada día de la semana y cada mes salen de la tabla de un solo lugar', () => {
  // 2027-01-10 es domingo: de ahí, siete días seguidos.
  DIAS.forEach((nombre, i) => {
    const dia = `2027-01-${String(10 + i).padStart(2, '0')}`;
    assert.ok(armar({ dia }).cuando.startsWith(`${nombre} ${10 + i} de enero de 2027`), `${dia} es ${nombre}`);
  });
  MESES.forEach((nombre, i) => {
    const r = armar({ dia: `2027-${String(i + 1).padStart(2, '0')}-15` });
    assert.ok(r.cuando.includes(` 15 de ${nombre} de 2027,`), nombre);
  });
  assert.deepEqual(plano(paraElNavegador.calendario.dias), DIAS);
  assert.deepEqual(plano(paraElNavegador.calendario.meses), MESES);
});

test('el cambio de día, de mes y de año: 31 de diciembre, 1 de enero y el 29 de febrero', () => {
  assert.equal(armar({ dia: '2026-12-31', hora: '23:59' }).cuando, 'jueves 31 de diciembre de 2026, 11:59 p. m.');
  assert.equal(armar({ dia: '2027-01-01', hora: '00:00' }).cuando, 'viernes 1 de enero de 2027, 12:00 a. m.');
  assert.equal(armar({ dia: '2028-02-29', hora: '08:00' }).cuando, 'martes 29 de febrero de 2028, 8:00 a. m.');
  assert.equal(armar({ dia: '2028-03-01', hora: '08:00' }).cuando, 'miércoles 1 de marzo de 2028, 8:00 a. m.');
  assert.equal(armar({ dia: '2027-03-01' }).estado, 'listo');
});

test('un día que no existe se pide revisar, y no arma el mensaje', () => {
  for (const dia of ['2027-02-30', '2027-02-29', '2027-13-01', '2027-00-10', '2027-04-31', '1999-01-01', '2100-01-01', 'mañana', '12/01/2027']) {
    const r = armar({ dia });
    assert.equal(r.estado, 'falta', dia);
    assert.deepEqual(plano(r.revisar), ['dia'], dia);
    assert.equal(r.mensaje, null, dia);
    assert.equal(r.enlace, null, dia);
  }
  for (const hora of ['24:00', '12:60', '99:99', 'tarde', '9']) {
    const r = armar({ hora });
    assert.deepEqual(plano(r.revisar), ['hora'], hora);
    assert.equal(r.mensaje, null, hora);
  }
});

test('la hora de Lima sale de los datos: UTC-5, y si la zona cambia, cambia lo que dice «ya pasó»', () => {
  assert.equal(paraElNavegador.zona.minutosDesdeUtc, -300);
  // La cita es el 11 de enero a las 22:30 en Lima. A las 03:00 UTC del 12 todavía son las 22:00 del 11 en Lima.
  const cita = { dia: '2027-01-11', hora: '22:30' };
  assert.equal(armar(cita, utc('2027-01-12T03:00:00Z')).pasada, false, 'faltan 30 minutos');
  assert.equal(armar(cita, utc('2027-01-12T03:29:00Z')).pasada, false, 'falta un minuto');
  assert.equal(armar(cita, utc('2027-01-12T03:30:00Z')).pasada, false, 'a la hora exacta todavía no pasó');
  assert.equal(armar(cita, utc('2027-01-12T03:31:00Z')).pasada, true, 'pasó un minuto');
  assert.equal(armar(cita, utc('2027-01-12T03:40:00Z')).pasada, true);
  // Con las 03:40 UTC del 12, en una computadora de otra zona sería el 12 de enero: la cita no debe leerse con esa zona.
  assert.equal(armar({ dia: '2027-01-12', hora: '00:10' }, utc('2027-01-12T03:40:00Z')).pasada, false, 'son las 22:40 del 11 en Lima');
  // Otra zona, solo para probar que el desplazamiento no está escrito en el programa: UTC-6.
  const otra = cargar([CUENTA], { CODDVISOR_AVISO: { ...plano(paraElNavegador), zona: { nombre: 'Otra', minutosDesdeUtc: -360 } } }).CoddvisorAviso;
  assert.equal(otra.armar({ ...FICHA, ...cita }, utc('2027-01-12T03:40:00Z')).pasada, false, 'con UTC-6 son las 21:40');
  assert.equal(otra.armar({ ...FICHA, ...cita }, utc('2027-01-12T04:31:00Z')).pasada, true);
});

test('una cita que ya pasó avisa «esa hora ya pasó» y deja armar el mensaje', () => {
  const r = armar({ dia: '2026-12-19', hora: '09:00' });
  assert.equal(r.estado, 'listo');
  assert.equal(r.pasada, true);
  assert.ok(r.mensaje && r.enlace);
  assert.ok(r.avisos.some((a) => a.startsWith('Esa hora ya pasó')), r.avisos.join(' | '));
  assert.equal(armar().pasada, false);
  assert.deepEqual(plano(armar().avisos), []);
});

test('mañana, para el ejemplo, se cuenta con el día de Lima y no con el del reloj', () => {
  // A las 03:00 UTC del 21 de diciembre todavía es el 20 en Lima (22:00): mañana es el 21.
  assert.equal(A.manana(utc('2026-12-21T03:00:00Z')), '2026-12-21');
  assert.equal(A.manana(utc('2026-12-21T05:00:00Z')), '2026-12-22', 'a las 00:00 en Lima ya es el 21');
  assert.equal(A.manana(utc('2026-12-31T15:00:00Z')), '2027-01-01');
  assert.equal(A.manana(utc('2028-02-28T15:00:00Z')), '2028-02-29');
});

/* ---------- El enlace de WhatsApp ---------- */

test('el enlace abre WhatsApp con el mensaje codificado y sin número', () => {
  const r = armar({ negocio: 'Pollería Ñañez', direccion: 'Av. José Gálvez 456, cuadra 3 (frente al mercado)' });
  assert.ok(r.enlace.startsWith('https://wa.me/?text='), r.enlace);
  assert.match(r.enlace, /^https:\/\/wa\.me\/\?text=/, 'sin número entre la barra y el signo de pregunta');
  const texto = r.enlace.slice('https://wa.me/?text='.length);
  assert.equal(texto, encodeURIComponent(r.mensaje), 'es encodeURIComponent del mensaje completo');
  assert.equal(decodeURIComponent(texto), r.mensaje, 'vuelve a ser el mismo mensaje');
  assert.ok(texto.includes('%0A'), 'los saltos de línea van como %0A');
  assert.ok(!texto.includes('\n') && !texto.includes(' '), 'sin saltos ni espacios sin codificar');
  assert.ok(texto.includes('%C3%B1') && texto.includes('%C3%91'), 'la ñ y la Ñ');
  assert.ok(texto.includes('%C3%A9') && texto.includes('%C3%AD') && texto.includes('%C3%B3'), 'las tildes');
  assert.equal(texto.split('%0A').length, 6, 'cinco saltos para seis líneas');
  // Letras con tilde en el negocio y en el cierre, «a. m.» con su punto, y los símbolos de una dirección.
  assert.ok(texto.includes('a.%20m.'));
  assert.ok(texto.includes('%28frente%20al%20mercado%29') || texto.includes('(frente%20al%20mercado)'));
  // El enlace es lo único que sale del mensaje: un solo «https://wa.me/».
  assert.equal(r.enlace.split('wa.me').length - 1, 1);
});

test('los nombres con apóstrofe, comillas y símbolos se codifican y vuelven iguales', () => {
  const nombres = ["Pollería D'Julia", 'Doña María’s', 'El "Rincón" de Ana', 'Pan & Café', '100% Sabor #1', 'Ñandú? ¡Sí!', 'A+B=C', 'Rosa/Luz'];
  for (const negocio of nombres) {
    const r = armar({ negocio, con: negocio });
    assert.equal(decodeURIComponent(r.enlace.slice('https://wa.me/?text='.length)), r.mensaje, negocio);
    assert.ok(r.mensaje.includes(`Negocio: ${negocio}`), negocio);
    assert.ok(r.mensaje.includes(`Me recibe ${negocio}`), negocio);
    // Nada que cambie el sentido del enlace queda sin codificar: «&», «#», «?», «=» y «+» del texto escrito.
    const texto = r.enlace.slice('https://wa.me/?text='.length);
    assert.ok(!/[&#?=+]/.test(texto), `${negocio}: ${texto}`);
  }
});

/* ---------- Campos vacíos: un mensaje claro, nunca «undefined» ---------- */

test('cada combinación de campos vacíos dice qué falta, no arma el mensaje y no escribe «undefined»', () => {
  const requeridos = ['negocio', 'direccion', 'dia', 'hora'];
  for (let mascara = 0; mascara < 16; mascara += 1) {
    const vacios = requeridos.filter((_, i) => mascara & (1 << i));
    const datos = { ...FICHA };
    for (const k of vacios) datos[k] = '';
    const r = A.armar(datos, AHORA);
    const texto = JSON.stringify(r);
    assert.ok(!/undefined|NaN|null/.test(texto.replace(/"(mensaje|enlace|cuando)":null/g, '')), texto);
    if (vacios.length === 0) { assert.equal(r.estado, 'listo'); continue; }
    assert.equal(r.estado, 'falta', vacios.join(','));
    assert.deepEqual(plano(r.faltan), vacios, 'dice cuáles faltan, en el orden de la hoja');
    assert.equal(r.mensaje, null);
    assert.equal(r.enlace, null);
    assert.equal(r.cuando, null);
    assert.match(r.linea, /^Para armar el mensaje, falta /);
    for (const k of vacios) assert.ok(r.linea.includes(paraElNavegador.faltan[k]), `${r.linea} nombra «${paraElNavegador.faltan[k]}»`);
  }
  assert.equal(A.armar({ ...FICHA, negocio: '', direccion: '' }, AHORA).linea, 'Para armar el mensaje, falta el nombre del negocio y la dirección o una referencia.');
  assert.equal(A.armar({ ...FICHA, negocio: '', direccion: '', hora: '' }, AHORA).linea, 'Para armar el mensaje, falta el nombre del negocio, la dirección o una referencia y la hora.');
});

test('el negocio o la dirección en blanco (solo espacios) cuentan como vacíos', () => {
  for (const k of ['negocio', 'direccion']) {
    const r = armar({ [k]: '   \n\t ' });
    assert.deepEqual(plano(r.faltan), [k]);
    assert.equal(r.mensaje, null);
  }
});

test('con todos los campos vacíos, la hoja espera: ni error ni «falta»', () => {
  const r = A.armar({ negocio: '', direccion: '', dia: '', hora: '', con: '', enlace: '' }, AHORA);
  assert.equal(r.estado, 'vacio');
  assert.equal(r.mensaje, null);
  assert.equal(r.enlace, null);
  assert.equal(r.veredicto, paraElNavegador.estados.vacio.v);
  assert.equal(r.linea, paraElNavegador.estados.vacio.l);
  // Los datos que llegan sin algún campo (undefined, null o un número) tampoco rompen nada.
  for (const datos of [{}, { negocio: null }, { negocio: undefined, dia: 5 }, { hora: {} }]) {
    const x = A.armar(datos, AHORA);
    assert.ok(['vacio', 'falta'].includes(x.estado));
    assert.ok(!/undefined|NaN/.test(JSON.stringify(x)));
  }
});

/* ---------- El límite del enlace ---------- */

test('una dirección de 2,000 letras se corta antes de superar el límite del enlace, con su aviso', () => {
  const largo = 'a'.repeat(2000);
  const r = armar({ direccion: largo });
  assert.equal(r.estado, 'listo');
  assert.ok(r.enlace.length <= paraElNavegador.limites.enlace, `${r.enlace.length} letras`);
  assert.ok(r.mensaje.includes('Dirección: aaa'));
  assert.ok(!r.mensaje.includes(largo));
  assert.equal(lineas(r).at(-1), 'Le escribo al llegar y al salir', 'el cierre no se corta');
  assert.ok(r.avisos.some((a) => a.includes('dirección') && a.includes('acortó')), r.avisos.join(' | '));
});

test('lo codificado también cuenta: tildes y símbolos que se alargan al codificar caben en el límite', () => {
  for (const letra of ['ñ', 'á', '€', '😀', '%', '¿']) {
    const r = armar({ direccion: letra.repeat(2000), negocio: letra.repeat(500), con: letra.repeat(200), enlace: `https://ejemplo.pe/${letra.repeat(500)}` });
    assert.ok(r.enlace.length <= paraElNavegador.limites.enlace, `${letra}: ${r.enlace.length}`);
    assert.equal(decodeURIComponent(r.enlace.slice('https://wa.me/?text='.length)), r.mensaje, `${letra}: se decodifica sin cortar una letra por la mitad`);
    assert.ok(!/\uFFFD/.test(r.mensaje), letra);
    assert.equal(lineas(r).at(-1), 'Le escribo al llegar y al salir');
    assert.ok(r.avisos.length > 0);
  }
});

test('cada campo tiene su máximo, que sale de los datos, y un texto más corto no se toca', () => {
  const { negocio, direccion, con } = paraElNavegador.limites;
  const r = armar({ negocio: 'n'.repeat(negocio + 30), con: 'c'.repeat(con + 30), direccion: 'd'.repeat(direccion + 30) });
  assert.equal(lineas(r)[1], `Negocio: ${'n'.repeat(negocio)}`);
  assert.equal(lineas(r)[4], `Me recibe ${'c'.repeat(con)}`);
  assert.ok(r.avisos.length >= 1);
  // Justo en el máximo, nada se corta y no hay aviso.
  const justo = armar({ negocio: 'n'.repeat(negocio), direccion: 'd'.repeat(direccion), con: 'c'.repeat(con) });
  assert.equal(lineas(justo)[1], `Negocio: ${'n'.repeat(negocio)}`);
  assert.deepEqual(plano(justo.avisos), []);
});

/* ---------- El enlace del aviso ---------- */

test('el enlace del aviso debe ser una dirección completa; si no, se deja fuera y se avisa', () => {
  for (const bueno of ['https://talento.coddvisor.com/avisos/123', 'http://ejemplo.pe/a?b=c&d=e#f', 'https://www.facebook.com/ofertas/123']) {
    const r = armar({ enlace: bueno });
    assert.ok(r.mensaje.includes(`Aviso: ${bueno}`), bueno);
    assert.deepEqual(plano(r.avisos), [], bueno);
    assert.equal(decodeURIComponent(r.enlace.slice('https://wa.me/?text='.length)), r.mensaje, 'con & # = ? en el enlace del aviso, el mensaje sigue entero');
  }
  for (const malo of ['talento.coddvisor.com/avisos/1', 'www.ejemplo.pe', 'ver mi aviso en https://x.pe/1', 'javascript:alert(1)', 'https://', 'https://a b.pe']) {
    const r = armar({ enlace: malo });
    assert.equal(r.estado, 'listo', malo);
    assert.ok(!r.mensaje.includes('Aviso:'), malo);
    assert.ok(!r.mensaje.includes(malo), malo);
    assert.ok(r.avisos.some((a) => a.includes('https://')), `${malo}: ${r.avisos.join(' | ')}`);
  }
});

/* ---------- Lo que dicen los datos ---------- */

test('lo que la página le pasa al programa es solo lo que necesita, y es la misma lista de la página', () => {
  assert.deepEqual(Object.keys(paraElNavegador).sort(),
    ['avisos', 'calendario', 'conectores', 'ejemplo', 'estados', 'faltan', 'limites', 'mensaje', 'piso', 'revisar', 'whatsapp', 'zona']);
  assert.equal(paraElNavegador.whatsapp.base, 'https://wa.me/?text=');
  assert.equal(paraElNavegador.calendario.am, 'a. m.');
  assert.equal(paraElNavegador.calendario.pm, 'p. m.');
  assert.ok(paraElNavegador.limites.enlace <= 2000, 'el enlace no pasa del límite de los 2,000 de una dirección web');
});

test('el programa de la cuenta no trae textos, nombres de días o meses, ni la zona de Lima escritos a mano', () => {
  const fuente = leer(`public/herramientas/${CUENTA}`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const dura of [...DIAS, ...MESES, 'a. m.', 'p. m.', 'wa.me', 'Le escribo', 'Dirección', 'Negocio', 'Me recibe', 'Lima', 'https://', 'toLocale', 'Intl']) {
    assert.ok(!fuente.includes(dura), `aviso-familiar-cuenta.js trae «${dura}» escrito: va en src/datos/aviso-familiar.ts`);
  }
  assert.ok(!/\b300\b|\b-5\b|5 \* 60/.test(fuente), 'la zona de Lima (-300 minutos) sale de los datos');
});

test('sin sus datos, la cuenta no se registra a medias', () => {
  assert.equal(cargar([CUENTA], {}).CoddvisorAviso, undefined);
});

/* ---------- Las seis comprobaciones ---------- */

// Las alertas oficiales leídas el 15-dic-2026, con su enlace (encabezados de «Herramientas que no le
// cuestan nada» y de la guía «Señales de una oferta falsa», de Talento). Solo estas se pueden citar.
const LEIDAS = {
  'trabajo-10': { autoridad: 'Ministerio de Trabajo', url: 'https://elperuano.pe/noticia/310717', fecha: '2026-12-10' },
  'trabajo-11': { autoridad: 'Ministerio de Trabajo', url: 'https://elperuano.pe/noticia/310843', fecha: '2026-12-11' },
  datos: { autoridad: 'Autoridad Nacional de Protección de Datos Personales', url: 'https://elperuano.pe/noticia/271304-atencion-autoridad-nacional-de-proteccion-de-datos-advierte-sobre-falsas-ofertas-de-empleo', fecha: '2025-05-28' },
  sunafil: { autoridad: 'SUNAFIL', url: 'https://elperuano.pe/noticia/305493', fecha: '2026-09-25' },
};

test('son seis comprobaciones, con depósito y curso separados, en el orden de la ficha', () => {
  assert.equal(comprobaciones.length, 6);
  assert.deepEqual(comprobaciones.map((c) => c.id), ['deposito', 'curso', 'datos', 'puesto', 'invertir', 'sueldo']);
  assert.match(comprobaciones[0].texto, /depósito/i);
  assert.match(comprobaciones[1].texto, /curso/i);
  assert.match(comprobaciones[2].texto, /DNI/);
  assert.match(comprobaciones[2].texto, /enlace/);
  assert.match(comprobaciones[3].texto, /negocio/);
  assert.match(comprobaciones[3].texto, /puesto/);
  assert.match(comprobaciones[4].texto, /medio tiempo/);
  assert.match(comprobaciones[4].texto, /invertir/);
  assert.match(comprobaciones[5].texto, /sueldo/);
  assert.match(comprobaciones[5].texto, /experiencia/);
  // «En un lugar lejos de su casa» no lo dice SUNAFIL: no va bajo su nombre (revisión del 20-dic-2026).
  assert.doesNotMatch(comprobaciones[5].texto, /lejos|casa/i);
  for (const c of comprobaciones) assert.ok(c.texto.trim().endsWith('?'), `${c.id} es una pregunta, con un «sí» como señal`);
});

test('cada comprobación trae su autoridad y su fecha, y solo de las alertas leídas', () => {
  const quien = { deposito: ['trabajo-10', 'trabajo-11'], curso: ['datos'], datos: ['trabajo-10', 'trabajo-11'], puesto: ['trabajo-10', 'trabajo-11'], invertir: [], sueldo: ['sunafil'] };
  for (const c of comprobaciones) {
    assert.deepEqual(plano(c.fuentes), quien[c.id], c.id);
    if (c.id === 'invertir') continue;
    assert.ok(c.autoridad && c.cuando, `${c.id} dice quién y cuándo`);
    const nombres = new Set(c.fuentes.map((f) => LEIDAS[f].autoridad));
    assert.equal(nombres.size, 1, c.id);
    assert.equal(c.autoridad, [...nombres][0], c.id);
  }
  assert.equal(comprobaciones.find((c) => c.id === 'deposito').cuando, '10 y 11 de diciembre de 2026');
  assert.equal(comprobaciones.find((c) => c.id === 'curso').cuando, '28 de mayo de 2025');
  assert.equal(comprobaciones.find((c) => c.id === 'sueldo').cuando, '25 de septiembre de 2026');
});

test('la línea de la fuente de cada comprobación se lee bien, sea cual sea la autoridad', () => {
  const dicha = Object.fromEntries(comprobaciones.map((c) => [c.id, fuenteDe(c)]));
  assert.deepEqual(dicha, {
    deposito: 'Alerta oficial: Ministerio de Trabajo, 10 y 11 de diciembre de 2026',
    curso: 'Alerta oficial: Autoridad Nacional de Protección de Datos Personales, 28 de mayo de 2025',
    datos: 'Alerta oficial: Ministerio de Trabajo, 10 y 11 de diciembre de 2026',
    puesto: 'Alerta oficial: Ministerio de Trabajo, 10 y 11 de diciembre de 2026',
    invertir: 'Esta pregunta es nuestra: no viene de una alerta de una autoridad.',
    sueldo: 'Alerta oficial: SUNAFIL, 25 de septiembre de 2026',
  });
  // El artículo («del», «de la») depende de cada nombre: la plantilla no lo pone.
  assert.doesNotMatch(lista.fuente, /\b(del|de la|de el)\b/i);
  for (const l of Object.values(dicha)) assert.doesNotMatch(l, /Alerta del /);
});

test('lo que se atribuye a una autoridad no va más allá de lo que dice su alerta', () => {
  const por = (id) => comprobaciones.find((c) => c.id === id);
  // Las notas del Ministerio de Trabajo dicen «una de las principales señales de alerta», no «la señal principal».
  assert.match(por('deposito').detalle, /una de las principales señales/);
  assert.doesNotMatch(por('deposito').detalle, /la señal principal|la principal señal/);
  // SUNAFIL habla de sueldos atractivos sin experiencia previa; la lejanía no es suya.
  assert.doesNotMatch(por('sueldo').texto + por('sueldo').detalle, /lejos|lejan/i);
  assert.match(por('sueldo').detalle, /SUNAFIL avisa/);
});

test('la pregunta del «medio tiempo» y «invertir» no se atribuye a ninguna autoridad', () => {
  const c = comprobaciones.find((x) => x.id === 'invertir');
  assert.equal(c.autoridad, undefined);
  assert.equal(c.cuando, undefined);
  assert.deepEqual(plano(c.fuentes), []);
  assert.match(c.nota, /nuestra/i, 'dice que la pregunta es nuestra');
  assert.match(c.nota, /no viene de una alerta/i);
});

test('las fuentes del pie son las cuatro alertas leídas, cada una con su enlace y la fecha en que se leyó', () => {
  assert.deepEqual(fuentes.map((f) => f.id), Object.keys(LEIDAS));
  for (const f of fuentes) {
    const esperada = LEIDAS[f.id];
    assert.equal(f.url, esperada.url, f.id);
    assert.equal(f.fecha, esperada.fecha, f.id);
    assert.equal(f.autoridad, esperada.autoridad, f.id);
    assert.equal(f.lectura, '2026-12-15', `${f.id}: se leyeron el 15-dic-2026`);
    assert.match(f.url, /^https:\/\//);
  }
  // Cada fuente está citada por alguna comprobación, y cada cita tiene su fuente.
  const citadas = new Set(comprobaciones.flatMap((c) => c.fuentes));
  assert.deepEqual([...citadas].sort(), fuentes.map((f) => f.id).sort());
});

test('no cita a Indecopi, al Ministerio del Interior ni la alerta de la Policía de 2023', () => {
  const todo = JSON.stringify({ comprobaciones, fuentes, loQueNoEs, paraElNavegador });
  for (const prohibido of [/indecopi/i, /ministerio del interior/i, /mininter/i, /polic[ií]a/i, /\b2023\b/, /1818/]) {
    assert.doesNotMatch(todo, prohibido, String(prohibido));
  }
});

test('nunca dice que un negocio o una oferta sea «seguro» o «confiable», ni dice «gratis»', () => {
  const todo = JSON.stringify({ comprobaciones, fuentes, loQueNoEs, paraElNavegador, invitacion: rotulos.invitacion });
  assert.doesNotMatch(todo, /\bseguro\b|\bsegura\b|\bseguros\b|confiable|gratis|gratuit/i);
});

test('lo que esta lista no es, tal como lo pide la ficha', () => {
  assert.equal(loQueNoEs, 'Esta lista no dice si una oferta es buena o mala: solo le ayuda a hacer preguntas. Si algo no le cuadra, no vaya y avise a alguien.');
});

/* ---------- La pantalla ---------- */

const ARCHIVOS = [CUENTA, PANTALLA];
const VENTANA = { CODDVISOR_AVISO: plano(paraElNavegador) };
const CAMPOS = { negocio: '', direccion: '', dia: '', hora: '', con: '', enlace: '' };
const abrir = (campos = {}, extra = {}) => paginaFalsa({ archivos: ARCHIVOS, formulario: 'aviso', campos: { ...CAMPOS, ...campos }, ventana: VENTANA, hoy: '2026-12-20T15:00:00Z', ...extra });

test('la pantalla arma el mensaje al escribir, y el botón lleva a WhatsApp con ese mensaje', () => {
  const p = abrir();
  p.escribir({ negocio: FICHA.negocio });
  assert.equal(p.de('.ver-estado').getAttribute('data-e'), 'falta');
  assert.match(p.r('linea'), /^Para armar el mensaje, falta la dirección o una referencia, el día y la hora\.$/);
  assert.equal(p.de('[data-enviar]').hidden, true);
  p.escribir({ direccion: FICHA.direccion, dia: FICHA.dia, hora: FICHA.hora, con: FICHA.con });
  assert.equal(p.de('.ver-estado').getAttribute('data-e'), 'listo');
  assert.equal(p.r('veredicto'), paraElNavegador.estados.listo.v);
  const esperado = armar();
  assert.equal(p.r('mensaje'), esperado.mensaje);
  assert.equal(p.de('[data-enviar]').hidden, false);
  assert.equal(p.de('[data-enviar]').getAttribute('href'), esperado.enlace);
  assert.equal(p.de('[data-copiar]').disabled, false);
  // Borrar un dato vuelve a esconder el botón.
  p.escribir({ direccion: '' });
  assert.equal(p.de('[data-enviar]').hidden, true);
  assert.equal(p.de('[data-enviar]').getAttribute('href'), null);
  assert.equal(p.r('mensaje'), '');
});

test('la pantalla escribe lo que la persona puso como texto, nunca como marcado', () => {
  const p = abrir({ ...FICHA, negocio: '<img src=x onerror=alert(1)>' });
  assert.ok(p.r('mensaje').includes('<img src=x onerror=alert(1)>'));
  for (const [clave, el] of p.elementos) assert.equal(el.innerHTML, '', `${clave}: la pantalla no usa innerHTML`);
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write|outerHTML/.test(leer(`public/herramientas/${PANTALLA}`)));
});

test('la pantalla muestra los avisos (hora pasada, dirección cortada) y los esconde si no hay', () => {
  const p = abrir({ ...FICHA, dia: '2026-12-19' });
  assert.equal(p.de('[data-r="avisos"]').hidden, false);
  assert.match(p.r('avisos'), /^Esa hora ya pasó/);
  p.escribir({ dia: '2027-01-12' });
  assert.equal(p.de('[data-r="avisos"]').hidden, true);
  assert.equal(p.r('avisos'), '');
  p.escribir({ direccion: 'x'.repeat(3000) });
  assert.match(p.r('avisos'), /acortó/);
});

test('el botón de copiar deja el mensaje en el portapapeles', async () => {
  const p = abrir({ ...FICHA });
  assert.equal(await p.copiar(), armar().mensaje);
  assert.equal(p.r('copiado'), paraElNavegador.estados.copiado);
  p.escribir({ negocio: 'Otro' });
  assert.equal(p.r('copiado'), '', 'al cambiar el mensaje, el «Copiado» se va');
});

test('«Probar con un ejemplo» llena la hoja con el caso de la ficha y el día de mañana en Lima', () => {
  const p = abrir();
  p.de('[data-accion="ejemplo"]').oyentes.click.forEach((f) => f({}));
  assert.equal(p.form.elements.negocio.value, 'Tienda Las Flores');
  assert.equal(p.form.elements.direccion.value, 'Jr. Lima 123, a una cuadra del paradero');
  assert.equal(p.form.elements.con.value, 'Rosa');
  assert.equal(p.form.elements.hora.value, '09:30');
  assert.equal(p.form.elements.dia.value, '2026-12-21');
  assert.equal(p.form.elements.enlace.value, '');
  assert.equal(p.de('.ver-estado').getAttribute('data-e'), 'listo');
  assert.match(p.r('mensaje'), /^Voy a una cita/);
  assert.ok(p.r('mensaje').includes('lunes 21 de diciembre de 2026, 9:30 a. m.'));
  // «Empezar de nuevo» lo borra todo.
  p.de('[data-accion="borrar"]').oyentes.click.forEach((f) => f({}));
  assert.equal(p.form.elements.negocio.value, '');
  assert.equal(p.de('.ver-estado').getAttribute('data-e'), 'vacio');
  assert.equal(p.r('mensaje'), '');
});

test('el formulario no se envía: «Enter» no manda la página a ninguna parte', () => {
  const p = abrir();
  let evitado = false;
  p.form.oyentes.submit.forEach((f) => f({ preventDefault() { evitado = true; } }));
  assert.equal(evitado, true);
});

test('sin la cuenta, la pantalla lo dice y no se queda a medias', () => {
  const p = paginaFalsa({ archivos: [PANTALLA], formulario: 'aviso', campos: CAMPOS, ventana: VENTANA });
  assert.equal(p.r('veredicto'), 'No cargó la cuenta');
  assert.match(p.r('linea'), /Revise su conexión a internet/);
});

/* ---------- La prueba de silencio ---------- */

// Lo que se escribe aquí no sale de la página ni se guarda: ni un pedido a otra dirección (fetch,
// XMLHttpRequest, sendBeacon, una imagen, un WebSocket, un EventSource), ni el navegador (localStorage,
// sessionStorage, cookies, IndexedDB), ni abrir nada por su cuenta (window.open). Cada una de esas puertas
// se reemplaza por un espía que anota si alguien la toca.
function espias() {
  const llamadas = [];
  const anota = (nombre) => (...args) => { llamadas.push(`${nombre}(${args.map(String).join(', ')})`); return Promise.resolve({ ok: true }); };
  const clase = (nombre) => class { constructor(...args) { llamadas.push(`new ${nombre}(${args.map(String).join(', ')})`); } };
  const guardado = { datos: {}, getItem: anota('localStorage.getItem'), setItem: anota('localStorage.setItem'), removeItem: anota('localStorage.removeItem') };
  return {
    llamadas, guardado,
    globales: {
      fetch: anota('fetch'), XMLHttpRequest: clase('XMLHttpRequest'), WebSocket: clase('WebSocket'), EventSource: clase('EventSource'),
      Image: clase('Image'), Request: clase('Request'), BroadcastChannel: clase('BroadcastChannel'),
      sessionStorage: { getItem: anota('sessionStorage.getItem'), setItem: anota('sessionStorage.setItem'), removeItem: anota('sessionStorage.removeItem') },
      indexedDB: { open: anota('indexedDB.open') }, caches: { open: anota('caches.open') },
      navigator: { sendBeacon: anota('navigator.sendBeacon'), serviceWorker: { register: anota('serviceWorker.register') } },
    },
  };
}

test('prueba de silencio: llenar cada campo, armar, copiar, el ejemplo y borrar no hace ningún pedido ni guarda nada', async () => {
  const { llamadas, globales, guardado } = espias();
  const abiertas = [];
  const p = abrir({}, { globales, guardado, ventana: { ...VENTANA, open: (...a) => abiertas.push(a), location: { set href(v) { abiertas.push(v); } } } });

  // Cada campo, uno por uno, con lo que una persona escribiría de verdad, y después el enlace del aviso.
  p.escribir({ negocio: 'Tienda Las Flores' });
  p.escribir({ direccion: 'Jr. Lima 123, a una cuadra del paradero' });
  p.escribir({ dia: '2027-01-12' });
  p.escribir({ hora: '09:30' });
  p.escribir({ con: 'Rosa' });
  p.escribir({ enlace: 'https://talento.coddvisor.com/avisos/123' });
  p.evento('change', p.form);
  assert.equal(p.de('.ver-estado').getAttribute('data-e'), 'listo');
  assert.ok(p.r('mensaje').includes('talento.coddvisor.com/avisos/123'), 'el enlace del aviso va dentro del mensaje, pero no se visita');
  assert.equal(await p.copiar(), p.r('mensaje'));
  p.de('[data-accion="ejemplo"]').oyentes.click.forEach((f) => f({}));
  p.de('[data-accion="borrar"]').oyentes.click.forEach((f) => f({}));
  p.escribir({ negocio: 'Otro' });

  assert.deepEqual(llamadas, [], 'ningún pedido, ni lectura ni escritura, fuera de la página');
  assert.deepEqual(plano(guardado.datos), {}, 'localStorage queda vacío');
  assert.deepEqual(abiertas, [], 'la página no abre nada por su cuenta: la persona toca el botón de WhatsApp');
  // El único camino hacia fuera es el botón, y lo toca la persona.
  p.escribir({ negocio: 'Tienda Las Flores', direccion: 'Jr. Lima 123', dia: '2027-01-12', hora: '09:30' });
  assert.match(p.de('[data-enviar]').getAttribute('href'), /^https:\/\/wa\.me\/\?text=/);
});

test('prueba de silencio: si el portapapeles no está, lo dice y tampoco sale nada', async () => {
  const { llamadas, globales, guardado } = espias();
  const p = abrir({ ...FICHA }, { globales: { ...globales, navigator: { ...globales.navigator, clipboard: undefined } }, guardado });
  await p.copiar();
  assert.equal(p.r('copiado'), paraElNavegador.estados.noCopio);
  assert.deepEqual(llamadas, []);
});

test('prueba de silencio: los programas no traen ninguna forma de salir ni de guardar', () => {
  const prohibidas = [
    /\bfetch\b/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /EventSource/, /\bnew\s+Image\b/, /\bimport\s*\(/, /importScripts/, /\bBroadcastChannel\b/,
    /localStorage/, /sessionStorage/, /indexedDB/, /document\.cookie/, /\bcaches\b/, /navigator\.(?!clipboard)/,
    /window\.open\b/, /location\s*[.=]/, /\.submit\s*\(/, /\.action\b/, /<form\b/, /\.src\s*=/,
  ];
  for (const archivo of [CUENTA, PANTALLA]) {
    const fuente = leer(`public/herramientas/${archivo}`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    for (const regla of prohibidas) assert.doesNotMatch(fuente, regla, `${archivo}: ${regla}`);
  }
  // Lo único del navegador que toca la pantalla: el portapapeles, que no sale de la computadora.
  assert.match(leer(`public/herramientas/${PANTALLA}`), /navigator\.clipboard/);
});

