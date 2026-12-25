// La herramienta «Mensajes de WhatsApp para su negocio» (/herramientas/mensajes-de-whatsapp-para-su-negocio/):
// sus datos (src/datos/mensajes-whatsapp.ts), su cuenta (public/herramientas/mensajes-whatsapp-cuenta.js), el
// código QR (public/herramientas/qr.js), su pantalla (public/herramientas/mensajes-whatsapp.js) y su página.
//
// Los casos de la ficha del editor:
// (1) número con espacios, guiones o «+51»: el enlace queda solo con dígitos;
// (2) número de menos de 9 dígitos: aviso, y no se arma el enlace;
// (3) sin delivery no salen las respuestas de delivery;
// (4) sin Yape no sale «Cómo pagar con Yape»;
// (5) tildes y «ñ»: el enlace las codifica y se abren igual;
// (6) ningún texto generado lleva el punto medio;
// (7) el QR, leído, abre el mismo enlace.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { cargar, paginaFalsa, faltanEnLaPagina } from './pagina-falsa.mjs';
import { paraElNavegador, plantillas, dias, medios, rubros, ejemplo, norma, href } from '../src/datos/mensajes-whatsapp.ts';
import { herramientas } from '../src/datos/herramientas.ts';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const PAGINA = 'src/pages/herramientas/mensajes-de-whatsapp-para-su-negocio.astro';
const CUENTA = 'mensajes-whatsapp-cuenta.js';
const PANTALLA = 'mensajes-whatsapp.js';
const plano = (x) => JSON.parse(JSON.stringify(x));
const VENTANA = () => ({ CODDVISOR_MENSAJES: plano(paraElNavegador) });
const T = cargar([CUENTA], VENTANA()).CoddvisorMensajes;
const Q = cargar(['qr.js']).CoddvisorQr;
const { estados, avisos } = paraElNavegador;

const SEMANA = Object.fromEntries(dias.map((d) => [d.id, { abre: d.abre, desde: d.desde, hasta: d.hasta }]));
const BASE = {
  negocio: 'Bodega Doña Rosa', rubro: 'bodega', direccion: 'Av. Los Álamos 120, Comas', dias: SEMANA,
  medios: ['efectivo', 'yape', 'plin'], delivery: 'si', zona: 'Comas', politica: 'cambios hasta 7 días con su boleta.',
  celular: '+51 987 654 321',
};
const armar = (cambios = {}) => plano(T.armar({ ...BASE, ...cambios }));
const ids = (r) => r.textos.respuestas.map((x) => x.id);
const todos = (r) => [r.textos.bienvenida, r.textos.ausencia, r.textos.resena, r.textos.primerMensaje, ...r.textos.respuestas.map((x) => x.texto)];

/* ---------- Los datos ---------- */

test('las plantillas son diez respuestas, con trato de usted y sin punto medio', () => {
  assert.deepEqual(plantillas.respuestas.map((x) => x.id),
    ['precio', 'horario', 'direccion', 'delivery', 'medios', 'yape', 'entrega', 'cambios', 'recibido', 'camino']);
  assert.deepEqual(rubros.map((r) => r.id), ['bodega', 'restaurante', 'tienda', 'taller', 'otro']);
  assert.deepEqual(medios.map((m) => m.id), ['efectivo', 'yape', 'plin', 'transferencia', 'tarjeta']);
  assert.equal(dias.length, 7);
  const dicho = JSON.stringify(paraElNavegador);
  assert.doesNotMatch(dicho, /\u00b7|&middot;/);
  assert.doesNotMatch(dicho, /(?<![\p{L}])(tú|te|tienes|puedes|quieres|escríbenos|envíanos|tu)(?![\p{L}])/iu);
  assert.doesNotMatch(dicho, /gratis|gratuit|\bsegur[ao]s?\b|confiable/i);
  assert.match(plantillas.respuestas.find((x) => x.id === 'precio').texto, /S\/ \[monto\]/, 'el precio, en soles');
});

test('la norma se cita con su artículo, su enlace oficial y su fecha de lectura', () => {
  assert.match(norma.cita, /Ley 29571\), arts\. 5, 6 y 7$/);
  assert.match(norma.enlace, /^https:\/\/diariooficial\.elperuano\.pe\//);
  assert.equal(norma.leida, '2026-12-23');
});

/* ---------- La cuenta ---------- */

test('con todo escrito salen la bienvenida, la ausencia, las diez respuestas, la reseña y el enlace', () => {
  const r = armar();
  assert.equal(r.estado, 'listo');
  assert.equal(r.textos.bienvenida, 'Hola, gracias por escribir a Bodega Doña Rosa. ¿Qué le enviamos hoy? Atendemos de lunes a sábado, de 8 a. m. a 8 p. m.', 'sin un punto de más');
  assert.equal(r.textos.ausencia, 'Hola, gracias por escribir a Bodega Doña Rosa. En este momento estamos fuera de horario: atendemos de lunes a sábado, de 8 a. m. a 8 p. m. Déjenos su mensaje y le respondemos apenas abramos.');
  assert.equal(r.textos.respuestas.length, 10);
  const de = (id) => r.textos.respuestas.find((x) => x.id === id).texto;
  assert.equal(de('medios'), 'Puede pagar con efectivo, Yape y Plin.');
  assert.equal(de('direccion'), 'Estamos en Av. Los Álamos 120, Comas. Le esperamos.');
  assert.equal(de('delivery'), 'Sí, hacemos delivery en Comas. Envíenos su pedido, su dirección y una referencia, y le confirmamos el costo del envío.');
  assert.match(de('yape'), /escriba el número 987 654 321 y el monto en soles/);
  assert.equal(de('cambios'), 'Nuestra política de cambios: cambios hasta 7 días con su boleta. Si tiene alguna duda, escríbanos.');
  assert.equal(r.textos.primerMensaje, 'Hola, Bodega Doña Rosa. Quisiera hacer una consulta.');
  assert.equal(r.numero, '51987654321');
  assert.equal(r.numeroVisible, '+51 987 654 321', 'en el cartel, fácil de leer');
  assert.equal(armar({ celular: '+56 9 1234 5678' }).numeroVisible, '+56912345678');
  assert.equal(r.enlace, 'https://wa.me/51987654321?text=Hola%2C%20Bodega%20Do%C3%B1a%20Rosa.%20Quisiera%20hacer%20una%20consulta.');
  assert.deepEqual(r.avisos, []);
});

test('(1) con espacios, guiones, paréntesis, «+51» o «0051», el enlace lleva solo dígitos', () => {
  for (const celular of ['+51 987 654 321', '+51-987-654-321', '51 987654321', '(+51) 987 654 321', '0051 987 654 321', '+51 987.654.321']) {
    const r = armar({ celular });
    assert.equal(r.numero, '51987654321', celular);
    assert.match(r.enlace, /^https:\/\/wa\.me\/51987654321\?text=/, celular);
  }
  // Nueve dígitos: es del Perú, se le pone el 51 y se le dice.
  const local = armar({ celular: '987 654 321' });
  assert.equal(local.numero, '51987654321');
  assert.deepEqual(local.avisos, [avisos.agregado]);
  // De otro país, tal cual.
  assert.equal(armar({ celular: '+56 9 1234 5678' }).numero, '56912345678');
});

test('(2) con menos de 9 dígitos avisa y no arma el enlace ni el QR, pero sí los mensajes', () => {
  for (const celular of ['98765432', '+51 9876', '1']) {
    const r = armar({ celular });
    assert.equal(r.enlace, null, celular);
    assert.equal(r.numero, null, celular);
    assert.deepEqual(r.avisos, [avisos.corto], celular);
    assert.equal(r.estado, 'listo');
    assert.ok(r.textos.bienvenida);
  }
  assert.deepEqual(armar({ celular: '+51 98765432' }).avisos, [avisos.peru], '51 y 8 dígitos');
  assert.equal(armar({ celular: '+51 98765432' }).enlace, null);
  assert.deepEqual(armar({ celular: '1234567890123456' }).avisos, [avisos.largo]);
  assert.deepEqual(armar({ celular: '+51 187 654 321' }).avisos, [avisos.noCelular], 'avisa, sin impedir');
  assert.ok(armar({ celular: '+51 187 654 321' }).enlace);
  // Sin celular: los mensajes salen, sin enlace, sin aviso; la respuesta de Yape pide el número.
  const sin = armar({ celular: '' });
  assert.equal(sin.enlace, null);
  assert.deepEqual(sin.avisos, []);
  assert.match(sin.textos.respuestas.find((x) => x.id === 'yape').texto, /\[su número de Yape\]/);
});

test('(3) sin delivery no salen las respuestas de delivery, de tiempo de entrega ni de pedido en camino', () => {
  const r = armar({ delivery: 'no', zona: '' });
  assert.equal(r.estado, 'listo');
  assert.deepEqual(ids(r), ['precio', 'horario', 'direccion', 'medios', 'yape', 'cambios', 'recibido']);
  assert.doesNotMatch(todos(r).join('\n'), /delivery|en camino/i);
  // Con delivery, la zona hace falta.
  const sinZona = armar({ zona: ' ' });
  assert.equal(sinZona.estado, 'falta');
  assert.deepEqual(sinZona.faltan, ['zona']);
});

test('(4) sin Yape marcado no sale «Cómo pagar con Yape»', () => {
  const r = armar({ medios: ['efectivo', 'tarjeta'] });
  assert.ok(!ids(r).includes('yape'));
  assert.equal(r.textos.respuestas.find((x) => x.id === 'medios').texto, 'Puede pagar con efectivo y tarjeta.');
  assert.ok(ids(armar({ medios: ['yape'] })).includes('yape'));
});

test('(5) las tildes y la «ñ» viajan codificadas en el enlace y se leen igual al abrirlo', () => {
  const negocio = 'Señor de Muruhuay: pollería «La Ñusta» & café';
  const r = armar({ negocio });
  assert.match(r.enlace, /^https:\/\/wa\.me\/51987654321\?text=[A-Za-z0-9%\-_.!~*'()]+$/, 'sin caracteres sueltos');
  assert.ok(r.enlace.includes('Se%C3%B1or') && r.enlace.includes('%26'), 'ñ en UTF-8 y el & codificado');
  const abierto = new URL(r.enlace);
  assert.equal(abierto.searchParams.get('text'), `Hola, ${negocio}. Quisiera hacer una consulta.`);
  assert.equal(abierto.pathname, '/51987654321');
});

test('(6) ningún texto generado lleva el punto medio, ni aunque la persona lo escriba', () => {
  const r = armar({ negocio: 'Bodega · Rosa', direccion: 'Av. Perú · 120', zona: 'Comas · Ate', politica: 'cambios · 7 días' });
  for (const t of todos(r)) assert.doesNotMatch(t, /\u00b7/, t);
  assert.doesNotMatch(decodeURIComponent(r.enlace), /\u00b7/);
  for (const rubro of rubros) for (const delivery of ['si', 'no']) {
    for (const t of todos(armar({ rubro: rubro.id, delivery, medios: medios.map((m) => m.id) }))) assert.doesNotMatch(t, /\u00b7/);
  }
});

test('el horario junta los días seguidos con la misma hora y dice el mediodía', () => {
  const semana = structuredClone(SEMANA);
  semana.sab = { abre: true, desde: '09:30', hasta: '12:00' };
  semana.dom = { abre: true, desde: '09:30', hasta: '12:00' };
  assert.match(armar({ dias: semana }).textos.bienvenida,
    /Atendemos de lunes a viernes, de 8 a\. m\. a 8 p\. m\., y sábado y domingo, de 9:30 a\. m\. a 12 del mediodía\.$/);
  const uno = Object.fromEntries(dias.map((d) => [d.id, { abre: d.id === 'mie', desde: '18:00', hasta: '00:00' }]));
  assert.match(armar({ dias: uno }).textos.bienvenida, /Atendemos el miércoles, de 6 p\. m\. a 12 de la noche\.$/);
  const salteado = Object.fromEntries(dias.map((d) => [d.id, { abre: ['lun', 'mie', 'jue', 'vie'].includes(d.id), desde: '10:00', hasta: '19:00' }]));
  assert.match(armar({ dias: salteado }).textos.bienvenida, /Atendemos el lunes, de 10 a\. m\. a 7 p\. m\., y de miércoles a viernes, de 10 a\. m\. a 7 p\. m\.$/);
});

test('un horario que abre y cierra a la misma hora se avisa; sin ningún día, falta', () => {
  const semana = structuredClone(SEMANA);
  semana.lun = { abre: true, desde: '08:00', hasta: '08:00' };
  assert.deepEqual(armar({ dias: semana }).avisos, [avisos.horario.replace('{dia}', 'lunes')]);
  const cerrado = Object.fromEntries(dias.map((d) => [d.id, { abre: false, desde: d.desde, hasta: d.hasta }]));
  assert.deepEqual(armar({ dias: cerrado }).faltan, ['dias']);
  const sinHora = structuredClone(SEMANA);
  sinHora.lun = { abre: true, desde: '', hasta: '20:00' };
  assert.match(armar({ dias: sinHora }).textos.bienvenida, /Atendemos de martes a sábado,/, 'un día abierto sin su hora no cuenta');
  const soloSinHora = Object.fromEntries(dias.map((d) => [d.id, { abre: d.id === 'lun', desde: '', hasta: '' }]));
  assert.deepEqual(armar({ dias: soloSinHora }).faltan, ['dias']);
});

test('con la hoja vacía espera; si falta algo, dice qué', () => {
  const vacia = plano(T.armar({ dias: SEMANA, medios: [], delivery: 'no' }));
  assert.equal(vacia.estado, 'vacio');
  assert.equal(vacia.textos, null);
  const falta = armar({ negocio: ' ', medios: [], rubro: '' });
  assert.equal(falta.estado, 'falta');
  assert.deepEqual(falta.faltan, ['negocio', 'rubro', 'medios']);
  assert.equal(falta.linea, 'Para armar los mensajes, falta el nombre del negocio, el rubro y un medio de pago.');
  assert.equal(falta.textos, null);
});

test('lo escrito sale tal cual, en una línea y con su tope; un rubro o un medio que no existe no entra', () => {
  const r = armar({ negocio: '$& <b>{zona}</b>\nRosa', medios: ['yape', 'bitcoin'], rubro: 'otro' });
  assert.ok(r.textos.bienvenida.startsWith('Hola, gracias por escribir a $& <b>{zona}</b> Rosa. ¿En qué le podemos ayudar?'));
  assert.equal(r.textos.respuestas.find((x) => x.id === 'medios').texto, 'Puede pagar con Yape.');
  assert.equal(armar({ rubro: 'banco' }).estado, 'falta');
  const largo = armar({ negocio: 'n'.repeat(500), politica: 'p'.repeat(900) });
  assert.ok(largo.textos.primerMensaje.length < paraElNavegador.limites.negocio + 60);
  assert.ok(largo.textos.respuestas.find((x) => x.id === 'cambios').texto.length < paraElNavegador.limites.politica + 80);
});

test('el ejemplo de la página arma todo, con su enlace', () => {
  const r = plano(T.armar({ ...ejemplo, dias: SEMANA }));
  assert.equal(r.estado, 'listo');
  assert.equal(r.textos.respuestas.length, 10);
  assert.equal(r.numero, '51987654321');
});

test('sin sus datos la cuenta no se registra', () => {
  assert.equal(cargar([CUENTA], {}).CoddvisorMensajes, undefined);
});

/* ---------- El código QR ---------- */

// Un lector de QR escrito aparte, a partir de la norma: lee el formato, quita la máscara, recorre el zigzag,
// separa los bloques, comprueba que la corrección de errores cuadre y lee los bytes.
function leerQr({ celdas }) {
  const tam = celdas.length, v = (tam - 17) / 4;
  const c = (x, y) => celdas[y][x];
  // Formato: 15 bits alrededor del buscador de arriba a la izquierda.
  let f = 0;
  for (let i = 0; i <= 5; i++) f |= (c(8, i) ? 1 : 0) << i;
  f |= (c(8, 7) ? 1 : 0) << 6; f |= (c(8, 8) ? 1 : 0) << 7; f |= (c(7, 8) ? 1 : 0) << 8;
  for (let i = 9; i < 15; i++) f |= (c(14 - i, 8) ? 1 : 0) << i;
  f ^= 0x5412;
  const nivel = f >> 13, mascara = (f >> 10) & 7;
  assert.equal(nivel, 0, 'nivel M');
  // Lo fijo: buscadores con su separador, tiempos, alineaciones, formato, versión.
  const fija = Array.from({ length: tam }, () => new Array(tam).fill(false));
  const zona = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (x >= 0 && y >= 0 && x < tam && y < tam) fija[y][x] = true; };
  zona(0, 0, 9, 9); zona(tam - 8, 0, 8, 9); zona(0, tam - 8, 9, 8);
  zona(6, 0, 1, tam); zona(0, 6, tam, 1);
  if (v >= 7) { zona(tam - 11, 0, 3, 6); zona(0, tam - 11, 6, 3); }
  const n = Math.floor(v / 7) + 2;
  const centros = v === 1 ? [] : (() => {
    const paso = v === 32 ? 26 : Math.ceil((tam - 13) / (n - 1) / 2) * 2;
    const r = [6]; for (let p = tam - 7; r.length < n; p -= paso) r.splice(1, 0, p); return r;
  })();
  const u = centros.length - 1;
  centros.forEach((a, i) => centros.forEach((b, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === u) || (i === u && j === 0)) return;
    zona(a - 2, b - 2, 5, 5);
  }));
  const enMascara = [
    (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
    (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0,
  ][mascara];
  const bits = [];
  for (let der = tam - 1; der >= 1; der -= 2) {
    if (der === 6) der = 5;
    for (let k = 0; k < tam; k++) {
      const y = (((der + 1) & 2) === 0) ? tam - 1 - k : k;
      for (const x of [der, der - 1]) if (!fija[y][x]) bits.push(c(x, y) !== enMascara(x, y) ? 1 : 0);
    }
  }
  const palabras = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) palabras.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  // Bloques del nivel M (los de la norma, tabla 9), solo hasta la versión 10: basta para estas pruebas.
  const TABLA = { 1: [10, 1], 2: [16, 1], 3: [26, 1], 4: [18, 2], 5: [24, 2], 6: [16, 4], 7: [18, 4], 8: [22, 4], 9: [22, 5], 10: [26, 5] };
  const [ecc, nb] = TABLA[v];
  const datosTotal = palabras.length - ecc * nb;
  const corto = Math.floor(datosTotal / nb), largos = datosTotal % nb;
  const bloques = Array.from({ length: nb }, (_, i) => ({ d: [], e: [], largo: corto + (i >= nb - largos ? 1 : 0) }));
  let p = 0;
  for (let i = 0; i < corto + 1; i++) for (const b of bloques) if (i < b.largo) b.d.push(palabras[p++]);
  for (let i = 0; i < ecc; i++) for (const b of bloques) b.e.push(palabras[p++]);
  // La corrección cuadra si el código entero, como polinomio, se anula en α^0 ... α^(ecc-1).
  const exp = [], log = [];
  for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  const por = (a, b) => (a && b ? exp[(log[a] + log[b]) % 255] : 0);
  for (const b of bloques) {
    const todo = [...b.d, ...b.e];
    for (let i = 0; i < ecc; i++) { let s = 0; for (const w of todo) s = por(s, exp[i]) ^ w; assert.equal(s, 0, 'la corrección de errores cuadra'); }
  }
  const datos = bloques.flatMap((b) => b.d);
  const flujo = datos.map((w) => w.toString(2).padStart(8, '0')).join('');
  assert.equal(flujo.slice(0, 4), '0100', 'modo de bytes');
  const largoCuenta = v <= 9 ? 8 : 16;
  const cuantos = parseInt(flujo.slice(4, 4 + largoCuenta), 2);
  const bytes = [];
  for (let i = 0; i < cuantos; i++) bytes.push(parseInt(flujo.slice(4 + largoCuenta + i * 8, 12 + largoCuenta + i * 8), 2));
  return Buffer.from(bytes).toString('utf8');
}

test('(7) el QR, leído, abre el mismo enlace: también con tildes, «ñ» y un mensaje largo', () => {
  for (const negocio of ['Bodega Doña Rosa', 'Señor de Muruhuay: pollería «La Ñusta» & café', 'Taller', 'x'.repeat(60)]) {
    const r = armar({ negocio });
    const m = Q.matriz(r.enlace);
    assert.ok(m.version <= 10, 'cabe en un QR que se lee de lejos');
    assert.equal(leerQr(m), r.enlace, negocio);
    assert.equal(new URL(leerQr(m)).searchParams.get('text'), r.textos.primerMensaje);
  }
});

test('el QR del ejemplo es el mismo que leyó un lector de QR del sistema', () => {
  // El 23-dic-2026 se dibujó este código y lo leyó el lector de QR de macOS (CoreImage, CIDetector):
  // devolvió el enlace exacto. Si el dibujo cambia, hay que volver a leerlo con un lector de verdad.
  const enlace = 'https://wa.me/51987654321?text=Hola%2C%20Bodega%20Do%C3%B1a%20Rosa.%20Quisiera%20hacer%20una%20consulta.';
  assert.equal(armar().enlace, enlace);
  const m = Q.matriz(enlace);
  const huella = createHash('sha256').update(m.celdas.map((f) => f.map((b) => (b ? '1' : '0')).join('')).join('\n')).digest('hex');
  assert.equal(m.version, 6);
  assert.equal(huella, '1f9a8403ae1a22fb614d0a346d93a5e79d53180254753233ab38b8c5da65443b');
});

test('el QR dibuja su margen claro y no carga nada de afuera', () => {
  const m = Q.matriz('https://wa.me/51987654321');
  const dibujo = Q.svg(m, paraElNavegador.qr);
  assert.match(dibujo, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 (\d+) \1"/);
  assert.equal(Number(/viewBox="0 0 (\d+)/.exec(dibujo)[1]), m.tam + 2 * paraElNavegador.qr.borde);
  assert.doesNotMatch(dibujo, /href|<image|<script/);
  assert.equal(Q.matriz('x'.repeat(3000)), null, 'lo que no cabe no se dibuja');
});

/* ---------- La pantalla ---------- */

const CAMPOS = () => {
  const c = { negocio: '', direccion: '', zona: '', politica: '', celular: '' };
  for (const d of dias) { c[`abre-${d.id}`] = d.abre; c[`desde-${d.id}`] = d.desde; c[`hasta-${d.id}`] = d.hasta; }
  for (const m of medios) c[`medio-${m.id}`] = false;
  return c;
};
const COPIAR = ['bienvenida', 'ausencia', ...plantillas.respuestas.map((x) => x.id), 'resena', 'primerMensaje', 'enlace'];
const abrir = (campos = {}, extra = {}) => paginaFalsa({
  archivos: ['qr.js', CUENTA, PANTALLA], formulario: 'mensajes', campos: { ...CAMPOS(), ...campos },
  elegidos: { delivery: 'no' }, ventana: VENTANA(), listas: { '[data-copiar]': COPIAR }, ...extra,
});

test('la pantalla espera; con los datos muestra cada mensaje, el enlace y el QR', () => {
  const p = abrir();
  assert.equal(p.r('veredicto'), estados.vacio.v);
  assert.equal(p.de('[data-salida]').hidden, true);
  p.escribir({ negocio: 'Bodega Doña Rosa', 'medio-yape': true, celular: '987654321' });
  p.elegir({ rubro: 'bodega' });
  assert.equal(p.r('veredicto'), estados.listo.v);
  assert.equal(p.de('[data-salida]').hidden, false);
  assert.match(p.de('[data-texto="bienvenida"]').textContent, /^Hola, gracias por escribir a Bodega Doña Rosa\./);
  assert.equal(p.de('[data-caja="delivery"]').hidden, true, 'sin delivery');
  assert.equal(p.de('[data-caja="yape"]').hidden, false);
  assert.equal(p.de('[data-enlace]').getAttribute('href'), 'https://wa.me/51987654321?text=Hola%2C%20Bodega%20Do%C3%B1a%20Rosa.%20Quisiera%20hacer%20una%20consulta.');
  assert.match(p.de('[data-qr]').getAttribute('src'), /^data:image\/svg\+xml,%3Csvg/);
  assert.equal(p.de('[data-qr-caja]').hidden, false);
  assert.equal(p.r('avisos'), avisos.agregado);
  assert.equal(p.r('cartel-numero'), '+51 987 654 321');
  // Lo que la página arma con una expresión: las tarjetas de cada plantilla y los casilleros de cada día y medio.
  const armadas = ['bienvenida', 'ausencia', ...plantillas.respuestas.map((x) => x.id)];
  const nombres = [...dias.flatMap((d) => [`abre-${d.id}`, `desde-${d.id}`, `hasta-${d.id}`]), ...medios.map((m) => `medio-${m.id}`)];
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'mensajes-de-whatsapp-para-su-negocio.astro', {
    'data-caja': armadas, 'data-texto': armadas, 'data-copiar': armadas, name: nombres,
  }), []);
});

test('con un celular corto, la pantalla avisa y esconde el enlace y el QR', () => {
  const p = abrir({ negocio: 'Taller Luis', 'medio-efectivo': true, celular: '98765' }, { elegidos: { delivery: 'no', rubro: 'taller' } });
  assert.equal(p.r('veredicto'), estados.listo.v);
  assert.equal(p.r('avisos'), avisos.corto);
  assert.equal(p.de('[data-qr-caja]').hidden, true);
  assert.equal(p.de('[data-enlace]').getAttribute('href'), null);
});

test('cada botón copia su texto, y el del enlace copia el enlace', async () => {
  let copiado = null;
  const p = abrir({ negocio: 'Bodega Doña Rosa', 'medio-plin': true, celular: '+51 987 654 321' }, {
    elegidos: { delivery: 'no', rubro: 'bodega' },
    globales: { navigator: { clipboard: { writeText: (t) => { copiado = t; return Promise.resolve(); } } } },
  });
  for (const id of ['ausencia', 'precio', 'enlace']) {
    p.de(`[data-copiar="${id}"]`).oyentes.click.forEach((f) => f({}));
    await Promise.resolve();
    const esperado = id === 'enlace' ? p.de('[data-enlace]').getAttribute('href') : p.de(`[data-texto="${id}"]`).textContent;
    assert.ok(esperado);
    assert.equal(copiado, esperado, id);
  }
});

test('la pantalla no guarda ni envía nada', () => {
  const espias = [];
  const espia = (nombre) => function () { espias.push(nombre); };
  const p = abrir({}, {
    globales: { fetch: espia('fetch'), XMLHttpRequest: espia('xhr'), Image: espia('imagen'), WebSocket: espia('ws'), navigator: { sendBeacon: espia('beacon') } },
    ventana: { ...VENTANA(), open: espia('open') },
  });
  p.escribir({ negocio: 'Bodega', 'medio-yape': true, celular: '987654321' });
  p.elegir({ rubro: 'bodega', delivery: 'si' });
  p.escribir({ zona: 'Comas' });
  assert.deepEqual(espias, []);
  assert.deepEqual(p.guardado.datos, {});
  for (const a of [CUENTA, PANTALLA, 'qr.js']) {
    assert.doesNotMatch(leer(`public/herramientas/${a}`).replace(/\/\*[\s\S]*?\*\//g, ''), /localStorage|sessionStorage|cookie|fetch\(|XMLHttpRequest|sendBeacon|innerHTML|indexedDB|history\.|https?:\/\/(?!www\.w3\.org\/2000\/svg)/, a);
  }
});

test('sin la cuenta, la pantalla lo dice', () => {
  const p = paginaFalsa({ archivos: [PANTALLA], formulario: 'mensajes', campos: CAMPOS() });
  assert.equal(p.r('veredicto'), 'No cargó la cuenta');
});

/* ---------- La página ---------- */

test('la herramienta está en la lista, en «Marketing y clientes», y la página la encuentra', () => {
  const h = herramientas.find((x) => x.href === href);
  assert.ok(h, 'en src/datos/herramientas.ts');
  assert.equal(h.categoria, 'Marketing y clientes');
  assert.equal(h.subtema, 'WhatsApp y redes');
  assert.equal(h.verificada, norma.leida);
});

test('la página arma su hoja desde los datos, con su etiqueta en cada casillero y sin enviar a ninguna parte', () => {
  const fuente = leer(PAGINA);
  const formulario = /<form\b[^>]*id="mensajes"[^>]*>/.exec(fuente)?.[0] ?? '';
  assert.match(formulario, /method="dialog"/);
  assert.match(formulario, /autocomplete="off"/);
  assert.match(formulario, /\sdata-calculadora\b/);
  assert.doesNotMatch(formulario, /\saction=/);
  for (const nombre of ['negocio', 'direccion', 'zona', 'politica', 'celular']) {
    const campo = new RegExp(`<input\\b[^>]*\\bname="${nombre}"[^>]*>`).exec(fuente)?.[0];
    assert.ok(campo, `falta el campo ${nombre}`);
    const id = /\bid="([^"]+)"/.exec(campo)?.[1];
    assert.ok(id && fuente.includes(`for="${id}"`), `${nombre}: su <label for="${id}">`);
    assert.match(campo, new RegExp(`maxlength=\\{limites\\.${nombre}\\}`));
  }
  assert.match(fuente, /define:vars=\{\{ datos: paraElNavegador \}\}[^>]*>window\.CODDVISOR_MENSAJES = datos;/);
  const programas = [...fuente.matchAll(/<script\b[^>]*src=\{conVersion\('\/herramientas\/([\w-]+\.js)'\)\}[^>]*>/g)];
  assert.deepEqual(programas.map((m) => m[1]), ['qr.js', CUENTA, PANTALLA, 'guia.js']);
  for (const m of programas) assert.match(m[0], /\sdefer\b/);
  // Las plantillas no se escriben en la página: salen de los datos.
  for (const t of [plantillas.bienvenida, plantillas.ausencia, plantillas.resena, ...plantillas.respuestas.map((x) => x.texto)]) {
    assert.ok(!fuente.includes(t.slice(0, 40)), `la página no copia «${t.slice(0, 40)}»`);
  }
  // La norma, con su fecha y el aviso.
  assert.match(fuente, /\{norma\.cita\}/);
  assert.match(fuente, /fechaLarga\(norma\.leida\)/);
  assert.match(fuente, /Revísela con su contador/);
});

test('la página no carga nada de otro sitio, no usa el punto medio ni tutea, y sus estilos van en calma', () => {
  const fuente = leer(PAGINA);
  assert.doesNotMatch(fuente, /<(script|link|img|iframe|video|audio|source|embed|object)\b[^>]*\b(src|href|data)="https?:/i);
  assert.doesNotMatch(fuente, /@import|url\(\s*['"]?https?:|localStorage|sessionStorage|document\.cookie|fetch\(/);
  for (const a of [PAGINA, 'src/datos/mensajes-whatsapp.ts', `public/herramientas/${CUENTA}`, `public/herramientas/${PANTALLA}`, 'public/herramientas/qr.js']) {
    assert.doesNotMatch(leer(a), /\u00b7|&middot;/, a);
    assert.doesNotMatch(leer(a), /(?<![\p{L}\p{N}_-])(tú|contigo|tienes|puedes|quieres|necesitas|debes|sabes|estás|eres)(?![\p{L}\p{N}_-])/iu, a);
  }
  assert.doesNotMatch(fuente, /\bsegur[ao]s?\b|confiable|gratuit/i);
  const css = [...fuente.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  assert.doesNotMatch(css, /box-shadow|gradient|\bvw\b|transition|animation|background:var\(--cobalto\)|#[0-9a-f]{3,6}\b/i);
  assert.equal((fuente.match(/<h1\b/g) ?? []).length, 0, 'el h1 lo pone <EncabezadoInterior>');
});

test('los botones de WhatsApp no cuentan como contacto a Coddvisor ni toman el WhatsApp del sitio', () => {
  const fuente = leer(PAGINA);
  const boton = /<a\b[^>]*\bdata-enlace\b[^>]*>/.exec(fuente)?.[0] ?? '';
  assert.match(boton, /\sdata-sin-contacto\b/);
  assert.match(boton, /rel="noopener noreferrer"/);
  assert.doesNotMatch(fuente, /\sdata-wa[\s=>]/);
});
