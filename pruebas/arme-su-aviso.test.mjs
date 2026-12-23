// «Arme su aviso» (/herramientas/arme-su-aviso/): la herramienta para el dueño de un negocio que busca
// personal. Aquí se prueban su cuenta (public/herramientas/arme-su-aviso-cuenta.js), su pantalla
// (public/herramientas/arme-su-aviso.js), sus datos (src/datos/arme-su-aviso.ts) y su página.
//
// Lo que se cuida:
// - el aviso sale con el puesto, el distrito, la jornada, los días, el sueldo y cómo responder, como
//   texto para WhatsApp y como cartel «Se necesita personal»;
// - el sueldo mínimo sale del dato del sitio (src/datos/laboral.ts), con su fecha y su norma, y ninguna
//   cifra está escrita a mano en esta herramienta;
// - pedir sexo, edad, apariencia o estado civil avisa y no bloquea; una tienda de ropa de damas no avisa;
// - el distrito nunca es una dirección;
// - nada sale del teléfono y nada se guarda sin que la persona lo pida.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar, paginaFalsa, faltanEnLaPagina, guardadoFalso } from './pagina-falsa.mjs';
import * as datos from '../src/datos/arme-su-aviso.ts';
import { minimas } from '../src/datos/laboral.ts';
import { herramientas } from '../src/datos/herramientas.ts';
import { ubicar } from '../src/datos/temas.ts';

const { paraElNavegador: D, limites, href } = datos;
const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const PAGINA = 'src/pages/herramientas/arme-su-aviso.astro';
const PROGRAMAS = ['montos.js', 'laboral.js', 'arme-su-aviso-cuenta.js'];
const ENLACE = 'https://www.coddvisor.com/herramientas/arme-su-aviso/?de=compartido';
const SITIO = 'www.coddvisor.com/herramientas/arme-su-aviso';
const plano = (x) => JSON.parse(JSON.stringify(x));
const ventana = (extra = {}) => ({ CODDVISOR_AVISO_TRABAJO: plano({ ...D, enlace: ENLACE, sitio: SITIO }), CODDVISOR_MINIMAS: plano(minimas), ...extra });
const A = cargar(PROGRAMAS, ventana()).CoddvisorArmeAviso;

const HOY = '2026-12-21';
const COMPLETO = {
  negocio: 'Restaurante Las Flores', puesto: 'Ayudante de cocina', distrito: 'Ate',
  jornada: 'completa', d1: true, d2: true, d3: true, d4: true, d5: true, d6: true,
  entrada: '10:00', salida: '18:00', sueldo: '1,300', unidad: 'mes', extra: '',
  tareas: 'Lavar y cortar verduras\n- Mantener limpia la cocina\n\n• Ayudar a armar los pedidos',
  telefono: '999 999 999', venir: 'de lunes a viernes, de 3 a 5 p. m.',
};
const armar = (cambios = {}, hoy = HOY, cuenta = A) => plano(cuenta.armar({ ...COMPLETO, ...cambios }, hoy));

/* ---------- El aviso ---------- */

test('con todo escrito, el texto para WhatsApp sale línea por línea', () => {
  const r = armar();
  assert.equal(r.estado, 'listo');
  assert.deepEqual(r.faltan, []);
  assert.deepEqual(r.revisar, []);
  assert.equal(r.texto, [
    'Se necesita personal: Ayudante de cocina',
    'Restaurante Las Flores, distrito de Ate',
    'Jornada: tiempo completo',
    'Días: de lunes a sábado',
    'Horario: de 10:00 a. m. a 6:00 p. m.',
    'Sueldo: S/ 1,300 al mes',
    'Lo que hará:',
    '- Lavar y cortar verduras',
    '- Mantener limpia la cocina',
    '- Ayudar a armar los pedidos',
    'Para postular:',
    'Escriba por WhatsApp al 999 999 999 con su nombre y su experiencia.',
    'O pregunte en persona: de lunes a viernes, de 3 a 5 p. m.',
    '',
    `Aviso escrito con «Arme su aviso»: ${ENLACE}`,
  ].join('\n'));
});

test('el enlace de WhatsApp no lleva número: el negocio elige a quién o a qué grupo lo manda', () => {
  const r = armar();
  assert.ok(r.enlace.startsWith('https://wa.me/?text='));
  assert.equal(decodeURIComponent(r.enlace.slice('https://wa.me/?text='.length)), r.texto);
});

test('el cartel dice «Se necesita personal», el puesto, el horario, el sueldo y cómo preguntar; no la zona', () => {
  const c = armar().cartel;
  assert.equal(c.titulo, 'Se necesita personal');
  assert.equal(c.puesto, 'Ayudante de cocina');
  assert.equal(c.negocio, 'Restaurante Las Flores');
  assert.equal(c.horario, 'Tiempo completo\nDías: de lunes a sábado\nHorario: de 10:00 a. m. a 6:00 p. m.');
  assert.equal(c.sueldo, 'S/ 1,300 al mes');
  assert.equal(c.tareas, 'Lavar y cortar verduras\nMantener limpia la cocina\nAyudar a armar los pedidos');
  assert.equal(c.postular, 'Pregunte aquí: de lunes a viernes, de 3 a 5 p. m.\nO escriba por WhatsApp al 999 999 999');
  assert.equal(c.pie, `Cartel hecho en ${SITIO}`);
  assert.ok(!JSON.stringify(c).includes('Ate"'), 'el cartel va en la puerta: no hace falta la zona');
});

test('sin nombre del negocio, sin horario, sin tareas y con una sola forma de responder, no quedan líneas vacías', () => {
  const r = armar({ negocio: '', entrada: '', salida: '', tareas: '', telefono: '' });
  assert.equal(r.estado, 'listo');
  assert.equal(r.texto, [
    'Se necesita personal: Ayudante de cocina', 'Distrito: Ate', 'Jornada: tiempo completo', 'Días: de lunes a sábado',
    'Sueldo: S/ 1,300 al mes', 'Para postular:', 'Pregunte en persona: de lunes a viernes, de 3 a 5 p. m.', '',
    `Aviso escrito con «Arme su aviso»: ${ENLACE}`,
  ].join('\n'));
  assert.equal(r.cartel.postular, 'Pregunte aquí: de lunes a viernes, de 3 a 5 p. m.');
  assert.equal(r.cartel.tareas, '');
  const solo = armar({ venir: '' });
  assert.equal(solo.cartel.postular, 'Escriba por WhatsApp al 999 999 999');
});

test('lo que se paga además del sueldo sale en su línea', () => {
  const r = armar({ extra: 'comisión por cada venta' });
  assert.match(r.texto, /\nSueldo: S\/ 1,300 al mes\nAdemás: comisión por cada venta\n/);
  assert.equal(r.cartel.sueldo, 'S/ 1,300 al mes\nAdemás: comisión por cada venta');
});

test('los días se dicen como los diría una persona', () => {
  const dias = (...n) => plano(A.diasEnPalabras(n));
  assert.equal(dias(1, 2, 3, 4, 5, 6), 'de lunes a sábado');
  assert.equal(dias(6, 0, 1, 2, 3, 4, 5), 'de lunes a domingo');
  assert.equal(dias(2, 3, 4, 5, 6, 0), 'de martes a domingo');
  assert.equal(dias(5, 6, 0, 1), 'de viernes a lunes');
  assert.equal(dias(1, 3, 5), 'lunes, miércoles y viernes');
  assert.equal(dias(6, 0), 'sábado y domingo');
  assert.equal(dias(6), 'sábado');
  assert.equal(dias(), '');
});

test('la hora se escribe con a. m. o p. m., también a las 12', () => {
  for (const [t, dice] of [['00:00', '12:00 a. m.'], ['06:05', '6:05 a. m.'], ['12:00', '12:00 p. m.'], ['22:30', '10:30 p. m.']]) {
    assert.match(armar({ entrada: t, salida: '23:59' }).texto, new RegExp(`Horario: de ${dice.replace(/\./g, '\\.')} a 11:59 p\\. m\\.`), t);
  }
});

/* ---------- Lo que falta y lo que hay que revisar ---------- */

test('con la hoja vacía espera sin quejarse', () => {
  const r = plano(A.armar({ jornada: 'completa', unidad: 'mes' }, HOY));
  assert.equal(r.estado, 'vacio');
  assert.equal(r.texto, null);
  assert.equal(r.cartel, null);
});

test('dice qué casillero falta, y no arma un aviso a medias', () => {
  const r = armar({ puesto: '', distrito: '  ', d1: false, d2: false, d3: false, d4: false, d5: false, d6: false, sueldo: '', telefono: '', venir: '' });
  assert.equal(r.estado, 'falta');
  assert.deepEqual(r.faltan, ['puesto', 'distrito', 'dias', 'sueldo', 'responder']);
  assert.equal(r.texto, null);
  for (const algo of ['el puesto', 'el distrito', 'los días', 'el sueldo', 'cómo responder']) assert.ok(r.linea.includes(algo), algo);
  const media = armar({ salida: '' });
  assert.deepEqual(media.faltan, ['salida']);
});

test('el sueldo se lee como lo escribe una persona, y lo que no es un monto se señala', () => {
  for (const [t, dice] of [['1300', '1,300'], ['1,300.50', '1,300.50'], ['S/ 1,300', '1,300'], ['S/. 1500,5', '1,500.50']]) {
    assert.match(armar({ sueldo: t }).texto, new RegExp(`Sueldo: S/ ${dice.replace('.', '\\.')} al mes`), t);
  }
  for (const t of ['1.300', 'a convenir', '1300 soles', '0', '-1300', '99999999', '12,5,0']) {
    const r = armar({ sueldo: t });
    assert.deepEqual(r.revisar, ['sueldo'], t);
    assert.equal(r.texto, null, t);
    assert.equal(r.sueldoAviso, null, t);
  }
});

test('el número de WhatsApp: solo cifras, con los largos del dato', () => {
  for (const t of ['999999999', '+51 999 999 999', '(01) 555-5555']) assert.equal(armar({ telefono: t }).estado, 'listo', t);
  for (const t of ['llámeme', '12345', '1'.repeat(limites.telefonoMax + 1), '999 999 999 o venga']) {
    assert.deepEqual(armar({ telefono: t }).revisar, ['telefono'], t);
  }
});

test('el distrito nunca es una dirección', () => {
  for (const t of ['Av. Arequipa 1234', 'Jr Lima', 'Calle Los Pinos 45', 'Mz B Lote 4', 'Ate, Urb. Santa Rosa', 'Psje. 3 # 12', 'Cuadra 5 de la avenida Grau']) {
    const r = armar({ distrito: t });
    assert.deepEqual(r.revisar, ['distrito'], t);
    assert.equal(r.texto, null, t);
  }
  for (const t of ['San Juan de Lurigancho', '26 de Octubre', 'Callería', 'La Victoria', 'Carmen de la Legua', 'Los Olivos', 'Manantay']) {
    assert.deepEqual(armar({ distrito: t }).revisar, [], t);
  }
});

test('dos horas iguales se señalan', () => {
  assert.deepEqual(armar({ entrada: '09:00', salida: '09:00' }).revisar, ['salida']);
  assert.deepEqual(armar({ entrada: '25:00' }).revisar, ['entrada']);
});

/* ---------- El sueldo mínimo ---------- */

const vigente = minimas.filter((m) => m.desde <= HOY).at(-1);
const soles = (c) => (c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });

test('un sueldo al mes de tiempo completo bajo el mínimo avisa, con la cifra, la fecha y la norma del dato del sitio', () => {
  const r = armar({ sueldo: String((vigente.rmv - 1) / 100) });
  assert.equal(r.sueldoAviso.tipo, 'bajo');
  assert.ok(r.sueldoAviso.texto.includes(`S/ ${soles(vigente.rmv)} al mes`), r.sueldoAviso.texto);
  assert.ok(r.sueldoAviso.texto.includes(vigente.norma), r.sueldoAviso.texto);
  assert.match(r.sueldoAviso.texto, /desde el \d{1,2} de [a-z]+ de \d{4}/);
  assert.equal(r.estado, 'listo', 'avisa, no bloquea');
  assert.equal(armar({ sueldo: String(vigente.rmv / 100) }).sueldoAviso, null, 'el mínimo justo no avisa');
  assert.equal(armar().sueldoAviso, null);
});

test('cuando salga una mínima nueva, el aviso la toma sola desde su fecha', () => {
  const nuevas = [...minimas, { desde: '2027-04-01', rmv: vigente.rmv + 7000, norma: 'Norma de prueba' }];
  const otra = cargar(PROGRAMAS, ventana({ CODDVISOR_MINIMAS: plano(nuevas) })).CoddvisorArmeAviso;
  const entre = String((vigente.rmv + 100) / 100);
  assert.equal(armar({ sueldo: entre }, '2027-03-31', otra).sueldoAviso, null);
  const r = armar({ sueldo: entre }, '2027-04-01', otra);
  assert.equal(r.sueldoAviso.tipo, 'bajo');
  assert.ok(r.sueldoAviso.texto.includes('Norma de prueba'));
});

test('con medio tiempo no afirma una regla: manda a revisar; con otra unidad dice que no compara', () => {
  const poco = String((vigente.rmv - 10000) / 100);
  const parcial = armar({ sueldo: poco, jornada: 'parcial', entrada: '', salida: '' });
  assert.equal(parcial.sueldoAviso.tipo, 'parcial');
  assert.match(parcial.sueldoAviso.texto, /desde 4 horas al día en promedio corresponde ese mínimo completo/);
  for (const unidad of ['quincena', 'semana', 'dia', 'hora', 'turno']) {
    const r = armar({ sueldo: '50', unidad });
    assert.equal(r.sueldoAviso.tipo, 'otra', unidad);
    assert.equal(r.estado, 'listo', unidad);
  }
  assert.equal(armar({ sueldo: '50', unidad: 'dia', jornada: 'parcial', entrada: '', salida: '' }).sueldoAviso, null);
});

test('ninguna cifra del sueldo mínimo ni su norma están escritas en esta herramienta', () => {
  for (const archivo of [PAGINA, 'src/datos/arme-su-aviso.ts', 'public/herramientas/arme-su-aviso-cuenta.js', 'public/herramientas/arme-su-aviso.js']) {
    const fuente = leer(archivo);
    for (const m of minimas) {
      for (const cifra of [String(m.rmv), String(m.rmv / 100), soles(m.rmv), m.norma, m.norma.replace('D.S.', 'Decreto Supremo')]) {
        assert.ok(!fuente.includes(cifra), `${archivo} trae «${cifra}» escrito`);
      }
    }
  }
});

test('con medio tiempo, un horario de 4 horas al día o más exige el mínimo completo', () => {
  const poco = String((vigente.rmv - 10000) / 100);
  const parcial = (cambios) => armar({ sueldo: poco, jornada: 'parcial', ...cambios }).sueldoAviso;
  const largo = parcial({ entrada: '09:00', salida: '18:00' });
  assert.equal(largo.tipo, 'bajo');
  assert.ok(largo.texto.includes(`S/ ${soles(vigente.rmv)} al mes`), largo.texto);
  assert.equal(parcial({ entrada: '09:00', salida: '13:00' }).tipo, 'bajo', 'cuatro horas justas, seis días');
  assert.equal(parcial({ entrada: '09:00', salida: '12:30' }).tipo, 'parcial', 'menos de cuatro');
  // Con pocos días, el límite son 20 horas a la semana (la misma cuenta de L.jornada).
  assert.equal(parcial({ entrada: '09:00', salida: '18:00', d3: false, d4: false, d5: false, d6: false }).tipo, 'parcial');
});

/* ---------- El turno de noche y la jornada máxima ---------- */

const deNoche = Math.round(vigente.rmv * (100 + D.jornadaLegal.noche.sobretasa) / 100);
const entre = String((vigente.rmv + 100) / 100);
const noche = { entrada: '22:00', salida: '06:00' };

test('una jornada completa de noche no queda lista callada: dice el mínimo nocturno, su norma y la excepción', () => {
  const r = armar({ ...noche, sueldo: entre });
  assert.equal(r.sueldoAviso.tipo, 'nocturno');
  for (const dice of [`S/ ${soles(deNoche)} al mes`, D.jornadaLegal.noche.norma, 'la micro y la pequeña empresa']) assert.ok(r.sueldoAviso.texto.includes(dice), dice);
  assert.equal(r.estado, 'listo', 'avisa, no bloquea');
  assert.equal(armar({ ...noche, sueldo: String(deNoche / 100) }).sueldoAviso, null, 'el mínimo de noche justo no avisa');
  const bajo = armar({ ...noche, sueldo: String((vigente.rmv - 1) / 100) }).sueldoAviso;
  assert.equal(bajo.tipo, 'bajo');
  assert.ok(bajo.texto.includes(`S/ ${soles(deNoche)}`), 'también dice el de noche');
});

test('si solo una parte cae de noche, se dice que sube en proporción; de día no se habla de la noche', () => {
  const r = armar({ entrada: '18:00', salida: '02:00', sueldo: entre }).sueldoAviso;
  assert.equal(r.tipo, 'noche');
  assert.match(r.texto, /en proporción/);
  assert.equal(armar({ entrada: '06:00', salida: '22:00', sueldo: entre }).sueldoAviso, null);
  assert.equal(armar({ entrada: '14:00', salida: '22:00', sueldo: entre }).sueldoAviso, null);
  assert.equal(armar({ entrada: '05:00', salida: '13:00', sueldo: entre }).sueldoAviso.tipo, 'noche');
  assert.match(armar({ ...noche, unidad: 'dia', sueldo: '50' }).sueldoAviso.texto, /horas de noche/);
  // Sin horario no hay cómo saberlo.
  assert.equal(armar({ entrada: '', salida: '', sueldo: entre }).sueldoAviso, null);
});

test('un horario que pasa de la jornada máxima de la semana se señala', () => {
  const larga = (cambios) => armar(cambios).notas.filter((n) => n.includes(D.jornadaLegal.maximo.norma));
  assert.equal(larga({ entrada: '08:00', salida: '18:00' }).length, 1);
  assert.match(larga({ entrada: '08:00', salida: '18:00' })[0], /suman 60 horas a la semana/);
  assert.deepEqual(larga({ entrada: '10:00', salida: '18:00' }), [], '48 justas');
  assert.deepEqual(larga({ entrada: '', salida: '' }), []);
});

test('el celular escrito de corrido sale agrupado de tres en tres', () => {
  const r = armar({ telefono: '987654321' });
  assert.ok(r.texto.includes('al 987 654 321 '), r.texto);
  assert.ok(r.cartel.postular.endsWith('al 987 654 321'));
  assert.ok(armar({ telefono: '+51 987654321' }).texto.includes('al +51 987654321 '), 'lo demás queda como se escribió');
});

/* ---------- No discriminar: avisa sin bloquear ---------- */

const cuales = (texto) => plano(A.revisarPalabras(texto)).map((x) => x.id);

test('pedir sexo, edad, apariencia, estado civil o datos que no hacen falta avisa', () => {
  const casos = {
    sexo: ['Se busca señorita', 'Solo varones', 'Personal femenino', 'una chica para caja', 'Se necesita HOMBRE', 'de sexo masculino', 'para damas jóvenes'],
    edad: ['De 18 a 25 años', 'entre 20 y 30 años', 'Edad: 22', 'mayor de 25', 'hasta 35 años', 'persona joven', 'máximo 40 años'],
    apariencia: ['Buena presencia', 'excelente PRESENCIA', 'buena apariencia', 'estatura mínima', 'señorita bonita', 'bien presentado'],
    estadoCivil: ['soltera', 'sin hijos', 'no casados', 'indicar estado civil', 'sin carga familiar'],
    datos: ['Traer copia de DNI', 'enviar foto', 'CV con foto', 'foto carnet', 'indique fecha de nacimiento'],
  };
  for (const [id, textos] of Object.entries(casos)) {
    for (const t of textos) assert.ok(cuales(t).includes(id), `«${t}» debe avisar ${id}: ${cuales(t)}`);
  }
});

test('lo que se vende o lo que se hace no avisa', () => {
  for (const t of [
    'Vender ropa de damas y caballeros', 'calzado para niños, damas y varones', 'Tienda de ropa para mujer', 'corte de varón',
    'Limpiar los baños de damas', '2 años de experiencia', 'con 10 años en el rubro', 'Ser mayor de edad', 'mayor de 18 años',
    'sueldo atractivo', 'tomar fotos de los productos', 'Lavar y cortar verduras', 'Atención al cliente con trato amable',
    'de 8 a 5', 'Cargar cajas de hasta 25 kilos', 'Pueden postular personas con discapacidad', 'Mantener limpio el local',
    'Atender a damas y caballeros', 'Atención de clientes de la tercera edad', 'peluquería de caballeros',
    'No pedimos DNI ni foto', 'No envíe foto', 'No se pide fecha de nacimiento', 'No mande su DNI',
  ]) assert.deepEqual(cuales(t), [], t);
});

test('el aviso dice la palabra que la persona escribió, y el texto igual se arma', () => {
  const r = armar({ puesto: 'Señorita para caja', tareas: 'Cobrar\nBuena presencia' });
  assert.equal(r.estado, 'listo');
  assert.ok(r.texto.includes('Señorita para caja'));
  assert.deepEqual(r.alertas.map((a) => a.id), ['sexo', 'apariencia']);
  assert.ok(r.alertas[0].texto.includes('«Señorita»'), r.alertas[0].texto);
  assert.ok(r.alertas[1].texto.includes('«Buena presencia»'), r.alertas[1].texto);
});

test('las alertas también salen mientras faltan datos, y no miran el nombre del negocio', () => {
  const r = plano(A.armar({ jornada: 'completa', unidad: 'mes', puesto: 'Solo varones' }, HOY));
  assert.equal(r.estado, 'falta');
  assert.deepEqual(r.alertas.map((a) => a.id), ['sexo']);
  assert.deepEqual(armar({ negocio: 'Boutique Damas' }).alertas, []);
});

test('un puesto escrito con sexo trae una forma que sirve para cualquier persona', () => {
  for (const [puesto, forma] of [['Vendedora', 'Personal de ventas'], ['cajero', 'Personal de caja'], ['Mozo', 'Atención de mesas'], ['Repartidor con moto', 'Personal de reparto']]) {
    const r = armar({ puesto });
    assert.ok(r.sugerencia && r.sugerencia.includes(`«${forma}»`), `${puesto}: ${r.sugerencia}`);
  }
  for (const puesto of D.puestos) assert.equal(armar({ puesto }).sugerencia, null, puesto);
});

test('las alertas y las sugerencias no prometen ni nombran a nadie más que la fuente', () => {
  const todo = JSON.stringify(D);
  assert.doesNotMatch(todo, /\bsegur[oa]s?\b|confiable|garantiz|gratis|gratuit|\u00b7/i);
});

/* ---------- Límites y textos pegados ---------- */

test('las tareas que no caben no salen, y se dice', () => {
  const largas = Array.from({ length: limites.tareas + 2 }, (_, i) => `Tarea ${i + 1} ${'x'.repeat(limites.tarea)}`).join('\n');
  const r = armar({ tareas: largas });
  assert.equal(r.cartel.tareas.split('\n').length, limites.tareas);
  for (const linea of r.cartel.tareas.split('\n')) assert.ok(Array.from(linea).length <= limites.tarea);
  assert.ok(r.notas.some((n) => n.includes(String(limites.tareas))), r.notas.join());
});

test('lo pegado sale como texto: sin saltos de línea de más, sin interpretar «$&» y cortado al tope', () => {
  const r = armar({ puesto: `Caja $& \n <b>x</b>`, negocio: 'N'.repeat(limites.negocio + 30) });
  assert.ok(r.texto.startsWith('Se necesita personal: Caja $& <b>x</b>\n'));
  assert.equal(r.cartel.negocio.length, limites.negocio);
});

test('si cada persona va los siete días, se le pide revisar el descanso', () => {
  assert.ok(armar({ d0: true }).notas.some((n) => /siete días/.test(n)));
});

/* ---------- La pantalla ---------- */

const VACIO = {
  negocio: '', puesto: '', distrito: '', jornada: 'completa', d1: false, d2: false, d3: false, d4: false, d5: false, d6: false, d0: false,
  entrada: '', salida: '', sueldo: '', unidad: 'mes', extra: '', tareas: '', telefono: '', venir: '',
};
const ARCHIVOS = [...PROGRAMAS, 'arme-su-aviso.js'];
const abrir = (campos = {}, extra = {}) => paginaFalsa({ archivos: ARCHIVOS, formulario: 'aviso-trabajo', campos: { ...VACIO, ...campos }, ventana: ventana(), hoy: `${HOY}T15:00:00`, ...extra });
const tocar = (p, accion) => p.de(`[data-accion="${accion}"]`).oyentes.click.forEach((f) => f({}));

test('al abrir con la hoja vacía: sin botón de WhatsApp, sin cartel y sin imprimir', () => {
  const p = abrir();
  assert.equal(p.r('veredicto'), D.estados.vacio.v);
  assert.equal(p.de('[data-enviar]').hidden, true);
  assert.equal(p.de('[data-r="cartel"]').hidden, true);
  assert.equal(p.de('[data-copiar]').disabled, true);
  assert.equal(p.de('[data-accion="imprimir"]').disabled, true);
  assert.equal(p.form.getAttribute('data-listo'), null);
  assert.deepEqual(faltanEnLaPagina(p.pedidos, 'arme-su-aviso.astro', { name: ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'] }), []);
});

test('al llenar la hoja salen el texto, el enlace de WhatsApp y el cartel; al imprimir solo se marca el formulario listo', () => {
  let impresiones = 0;
  const p = abrir({}, { ventana: ventana({ print: () => impresiones++ }) });
  p.escribir({ puesto: 'Ayudante de cocina', distrito: 'Ate', d1: true, d2: true, sueldo: '1500', telefono: '999999999' });
  assert.equal(p.de('.ver-estado').getAttribute('data-e'), 'venta');
  assert.match(p.r('mensaje'), /^Se necesita personal: Ayudante de cocina\n/);
  assert.ok(p.de('[data-enviar]').getAttribute('href').startsWith('https://wa.me/?text=Se%20necesita'));
  assert.equal(p.de('[data-r="cartel"]').hidden, false);
  assert.equal(p.r('c-puesto'), 'Ayudante de cocina');
  assert.equal(p.r('c-sueldo'), 'S/ 1,500 al mes');
  assert.equal(p.form.getAttribute('data-listo'), 'si');
  assert.equal(p.de('[data-accion="imprimir"]').disabled, false);
  tocar(p, 'imprimir');
  assert.equal(impresiones, 1);
  p.escribir({ puesto: '' });
  assert.equal(p.form.getAttribute('data-listo'), null);
  assert.equal(p.de('[data-enviar]').hidden, true);
  assert.equal(p.de('[data-enviar]').getAttribute('href'), null);
});

test('la pantalla marca el casillero mal escrito y muestra el aviso del sueldo y el de discriminación', () => {
  const p = abrir();
  p.escribir({ puesto: 'Señorita', distrito: 'Av. Lima 123', sueldo: '900', d1: true, telefono: '999999999' });
  assert.equal(p.form.elements.distrito.getAttribute('aria-invalid'), 'true');
  assert.equal(p.form.elements.sueldo.getAttribute('aria-invalid'), 'false');
  assert.equal(p.de('[data-r="aviso-sueldo"]').hidden, false);
  assert.match(p.r('aviso-sueldo-t'), /sueldo mínimo/);
  assert.equal(p.de('[data-r="alertas"]').hidden, false);
  assert.match(p.r('alertas-t'), /«Señorita»/);
});

test('en el cartel, «a. m.» y «p. m.» no se parten en dos líneas, y la barra del celular dice cómo va', () => {
  const p = abrir({ puesto: 'Caja', distrito: 'Ate', d1: true, sueldo: '1500', venir: 'de 3 a 5 p. m.', entrada: '09:00', salida: '18:00' });
  assert.equal(p.r('c-postular'), 'Pregunte aquí: de 3 a 5 p.\u00a0m.');
  assert.ok(p.r('c-horario').includes('a.\u00a0m.'), p.r('c-horario'));
  assert.ok(p.r('mensaje').includes('de 3 a 5 p. m.'), 'el texto que se comparte queda como se escribió');
  assert.equal(p.de('[data-barra-n]').textContent, D.estados.listo.v);
});

test('copiar deja el texto del aviso en el portapapeles', async () => {
  const p = abrir({ ...VACIO, puesto: 'Caja', distrito: 'Ate', d1: true, sueldo: '1500', telefono: '999999999' });
  assert.equal(await p.copiar(), p.r('mensaje'));
});

test('nada se guarda solo: solo con «Guardar en este teléfono», y «Borrar» lo quita', () => {
  const guardado = guardadoFalso();
  const p = abrir({}, { guardado });
  p.escribir({ puesto: 'Ayudante de cocina', distrito: 'Ate', d3: true, sueldo: '1500', jornada: 'parcial', unidad: 'semana' });
  assert.deepEqual(guardado.datos, {}, 'escribir no guarda');
  tocar(p, 'guardar');
  assert.equal(Object.keys(guardado.datos).length, 1);
  const otra = abrir({}, { guardado });
  assert.equal(otra.form.elements.puesto.value, 'Ayudante de cocina');
  assert.equal(otra.form.elements.d3.checked, true);
  assert.equal(otra.form.elements.d1.checked, false);
  assert.equal(otra.form.elements.unidad.value, 'semana');
  assert.equal(otra.form.elements.jornada.value, 'parcial');
  tocar(otra, 'borrar');
  assert.deepEqual(guardado.datos, {});
  assert.equal(otra.form.elements.puesto.value, '');
  assert.equal(otra.form.elements.d3.checked, false);
  assert.equal(otra.form.elements.jornada.value, 'completa');
  assert.equal(otra.form.elements.unidad.value, 'mes');
});

test('algo mal guardado no rompe la página', () => {
  for (const basura of ['{', 'null', '"x"', '{"puesto":{"a":1},"d1":"si"}']) {
    const p = abrir({}, { guardado: guardadoFalso({ [`coddvisor-arme-su-aviso-v1`]: basura }) });
    assert.equal(p.r('veredicto'), D.estados.vacio.v, basura);
  }
});

test('«Probar con un ejemplo» arma un aviso completo, sin alertas y con el sueldo sobre el mínimo', () => {
  const p = abrir();
  tocar(p, 'ejemplo');
  assert.equal(p.de('.ver-estado').getAttribute('data-e'), 'venta');
  assert.equal(p.de('[data-r="alertas"]').hidden, true);
  assert.equal(p.de('[data-r="aviso-sueldo"]').hidden, true, 'el sueldo del ejemplo no debe quedar bajo el mínimo');
});

test('prueba de silencio: llenar, copiar, guardar e imprimir no piden nada a ninguna parte', async () => {
  const pedidos = [];
  const espia = (n) => function () { pedidos.push(n); };
  const p = abrir({}, { globales: { fetch: espia('fetch'), XMLHttpRequest: espia('xhr'), Image: espia('img'), WebSocket: espia('ws'), navigator: { sendBeacon: espia('beacon') } }, ventana: ventana({ print: () => {}, open: espia('open') }) });
  tocar(p, 'ejemplo');
  tocar(p, 'guardar');
  tocar(p, 'imprimir');
  await p.copiar();
  assert.deepEqual(pedidos, []);
  for (const a of ['arme-su-aviso-cuenta.js', 'arme-su-aviso.js']) {
    assert.doesNotMatch(leer(`public/herramientas/${a}`), /fetch\(|XMLHttpRequest|sendBeacon|document\.cookie|sessionStorage|innerHTML|https?:\/\//, a);
  }
});

test('si no llegan los datos o la cuenta, se dice qué hacer', () => {
  for (const [archivos, v] of [[ARCHIVOS, {}], [['arme-su-aviso.js'], ventana()], [ARCHIVOS, ventana({ CODDVISOR_MINIMAS: [] })]]) {
    const p = paginaFalsa({ archivos, formulario: 'aviso-trabajo', campos: VACIO, ventana: v });
    assert.equal(p.r('veredicto'), 'No cargó la cuenta');
  }
});

/* ---------- La página ---------- */

test('la página carga sus programas en orden, con defer, y no saca nada del sitio', () => {
  const fuente = leer(PAGINA);
  const programas = [...fuente.matchAll(/<script\b[^>]*src=\{conVersion\('\/herramientas\/([\w-]+\.js)'\)\}[^>]*>/g)];
  assert.deepEqual(programas.map((m) => m[1]), ['montos.js', 'laboral.js', 'arme-su-aviso-cuenta.js', 'arme-su-aviso.js', 'guia.js']);
  for (const m of programas) assert.match(m[0], /\sdefer\b/);
  assert.doesNotMatch(fuente, /<(script|link|img|iframe|video|audio|source|embed|object)\b[^>]*\b(src|href|data)="https?:/i);
  assert.doesNotMatch(fuente, /@import|url\(\s*['"]?https?:/);
  const formulario = /<form\b[^>]*id="aviso-trabajo"[^>]*>/.exec(fuente)?.[0] ?? '';
  assert.match(formulario, /method="dialog"/);
  assert.match(formulario, /autocomplete="off"/);
  assert.match(formulario, /\sdata-calculadora\b/);
  assert.doesNotMatch(formulario, /\saction=/);
  assert.equal((fuente.match(/<form\b/g) ?? []).length, 1);
  assert.equal((fuente.match(/<h1\b/g) ?? []).length, 0, 'el h1 lo pone <EncabezadoInterior>');
  assert.match(fuente, /define:vars=\{\{ minimas \}\}[^>]*>window\.CODDVISOR_MINIMAS = minimas;/);
});

test('todo lo que la página importa de sus datos existe: si no, el sitio no se arma', () => {
  const nombres = /import \{([^}]*)\} from '\.\.\/\.\.\/datos\/arme-su-aviso';/.exec(leer(PAGINA))[1].split(',').map((n) => n.trim()).filter(Boolean);
  assert.ok(nombres.length > 5);
  assert.deepEqual(nombres.filter((n) => datos[n] === undefined), []);
});

test('cada casillero tiene su etiqueta y su tope sale de los datos', () => {
  const fuente = leer(PAGINA);
  for (const n of ['negocio', 'puesto', 'distrito', 'entrada', 'salida', 'sueldo', 'unidad', 'extra', 'tareas', 'telefono', 'venir']) {
    const campo = new RegExp(`<(input|select|textarea)\\b[^>]*\\bname="${n}"[^>]*>`).exec(fuente)?.[0];
    assert.ok(campo, `falta el casillero ${n}`);
    const id = /\bid="([^"]+)"/.exec(campo)?.[1];
    assert.ok(id && fuente.includes(`for="${id}"`), `${n}: su etiqueta`);
  }
  for (const [n, l] of [['negocio', 'negocio'], ['puesto', 'puesto'], ['distrito', 'distrito'], ['extra', 'extra'], ['venir', 'venir'], ['telefono', 'telefono']]) {
    assert.match(fuente.match(new RegExp(`<input\\b[^>]*name="${n}"[^>]*>`))[0], new RegExp(`maxlength=\\{limites\\.${l}\\}`), n);
  }
});

// El cierre le habla al dueño (InvitacionPublicar), no a quien busca trabajo: InvitacionTalento dice
// «Postule a avisos…», y quien arma un aviso no busca trabajo (fase 0 del plan de tráfico, 22-dic-2026).
test('ni el cierre del dueño ni Talento van escritos: los pone el componente, que hoy no pinta nada', () => {
  const fuente = leer(PAGINA);
  assert.equal((fuente.match(/<InvitacionPublicar\s*\/>/g) ?? []).length, 1, 'un solo cierre, el del dueño');
  assert.equal((fuente.match(/<InvitacionTalento\b/g) ?? []).length, 0, 'no la invitación de quien busca trabajo');
  assert.doesNotMatch(fuente, /talento\.coddvisor\.com|Postule|Publique este aviso|avisos\/nuevo|datos\/talento'/);
  assert.equal((fuente.match(/<CierreFuerte\b/g) ?? []).length, 0);
  assert.equal((fuente.match(/<PreguntasGuia\b/g) ?? []).length, 0);
});

test('el botón de WhatsApp es del negocio: no es un contacto con Coddvisor', () => {
  const fuente = leer(PAGINA);
  assert.doesNotMatch(fuente, /\sdata-wa[\s=>]/);
  assert.match(/<a\b[^>]*\bdata-enviar\b[^>]*>/.exec(fuente)?.[0] ?? '', /\sdata-sin-contacto\b/);
});

test('las fuentes de la guía llevan su enlace, su fecha y el día en que se leyeron', () => {
  assert.ok(datos.fuentes.length >= 2);
  for (const f of datos.fuentes) {
    assert.match(f.url, /^https:\/\/(elperuano\.pe|busquedas\.elperuano\.pe)\//);
    assert.match(f.fecha, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(f.lectura, /^\d{4}-\d{2}-\d{2}$/);
  }
});

const registrada = herramientas.find((h) => h.href === href);
test('su registro: un tema que existe y sin palabras que no van', { skip: !registrada && 'falta registrarla en src/datos/herramientas.ts' }, () => {
  assert.equal(ubicar(registrada.categoria, registrada.subtema, 'arme-su-aviso').nombre, registrada.categoria);
  assert.equal(herramientas.filter((h) => h.href === href).length, 1);
  for (const c of ['nombre', 'frase', 'guia', 'resumen']) assert.doesNotMatch(registrada[c], /\bsegur[oa]\b|confiable|·/i);
});
