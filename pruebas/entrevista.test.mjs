// «Practique su entrevista»: lo que dice (src/datos/entrevista.ts), su cuenta
// (public/herramientas/entrevista-cuenta.js) y su pantalla (public/herramientas/entrevista.js).
// La página está en entrevista-pagina.test.mjs.
//
// Lo que se cuida:
// - cada puesto tiene sus preguntas, y cada pregunta su pista y su ejemplo, con y sin experiencia;
// - no hay puntajes, ni se califica a la persona, ni se promete trabajo;
// - las preguntas salen una a la vez, y la pista solo cuando la persona la pide;
// - «hábleme de usted» se arma con tres elecciones, y el aviso dice cuál falta;
// - nada se guarda si la persona no toca «Guardar en este teléfono», «Borrar» borra, y nada se envía.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar, paginaFalsa, guardadoFalso, faltanEnLaPagina } from './pagina-falsa.mjs';
import { entrevista } from '../src/datos/entrevista.ts';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const CUENTA = 'entrevista-cuenta.js';
const PANTALLA = 'entrevista.js';
const PAGINA = 'prepare-su-entrevista.astro';
const plano = (x) => JSON.parse(JSON.stringify(x));
const C = cargar([CUENTA], { CODDVISOR_ENTREVISTA: plano(entrevista) }).CoddvisorEntrevista;
const EXPERIENCIAS = ['con', 'sin'];
const PUESTOS = entrevista.oficios.map((o) => o.id);

/** Todo lo que los datos le dicen a la persona, en un solo texto. */
function textos(x) {
  if (typeof x === 'string') return [x];
  if (Array.isArray(x)) return x.flatMap(textos);
  if (x && typeof x === 'object') return Object.values(x).flatMap(textos);
  return [];
}

/* ---------- Lo que dicen los datos ---------- */

test('están los seis puestos de la guía y uno para cualquier otro', () => {
  assert.deepEqual(entrevista.oficios.map((o) => o.nombre), [
    'Ayudante de cocina', 'Ventas', 'Atención de mesas', 'Almacén', 'Reparto', 'Limpieza', 'Otro puesto',
  ]);
  for (const o of entrevista.oficios) {
    assert.equal(o.preguntas.length, 5, o.id);
    assert.ok(o.ropa && o.propia, `${o.id}: qué ponerse y una pregunta propia`);
  }
});

test('cada pregunta, en cada puesto y con o sin experiencia, trae pista y ejemplo, y sus códigos no se repiten', () => {
  for (const oficio of PUESTOS) {
    for (const exp of EXPERIENCIAS) {
      const pasos = C.pasos(oficio, exp);
      const ids = plano(pasos.map((p) => p.id));
      assert.equal(new Set(ids).size, ids.length, `${oficio} ${exp}`);
      for (const p of pasos) {
        for (const campo of ['pregunta', 'pista', 'ejemplo']) {
          assert.equal(typeof p[campo], 'string', `${oficio} ${exp} ${p.id}: ${campo}`);
          assert.ok(p[campo].trim().length > 10, `${oficio} ${exp} ${p.id}: ${campo}`);
        }
      }
    }
  }
});

test('no califica a nadie, no promete trabajo, no cita normas y no marca el sexo de nadie', () => {
  const todo = textos(entrevista).join('\n');
  assert.doesNotMatch(todo, /puntaje|puntos|calific|aprob|correct[ao]\b|nota de \d/i);
  assert.doesNotMatch(todo, /gratis|gratuit|\bsegur[ao]\b|confiable|garantiz|conseguirá|contratarán/i);
  assert.doesNotMatch(todo, /SUNAFIL|\bLey\b|decreto|resolución|Ministerio/);
  assert.doesNotMatch(todo, /empleado|vacante|\bempleo\b|salario|\bempresa\b/i);
  assert.doesNotMatch(todo, /buen[o] o buen[a]|\bo\/a\b|\(a\)|encargado\b|señorita|vendedor[a]?\b|mozo|azafata|repartidor|cociner[ao]/i);
  assert.doesNotMatch(todo, /\u00b7/);
  assert.doesNotMatch(todo, /foto de usted|fecha de nacimiento|su edad es|cámara|micrófono|grábese/i);
});

/* ---------- La cuenta ---------- */

test('el orden: «hábleme de usted», las cinco del puesto y después las que hacen en casi todos', () => {
  const ids = plano(C.pasos('cocina', 'con').map((p) => p.id));
  assert.equal(ids[0], entrevista.hableme.id);
  assert.deepEqual(ids.slice(1, 6), entrevista.oficios[0].preguntas.map((p) => p.id));
  assert.deepEqual(ids.slice(6), entrevista.comunes.map((p) => p.id));
  assert.equal(C.pasos('cocina', 'con')[0].hableme, true);
});

test('sin experiencia no se pregunta por el último trabajo, y el ejemplo cambia', () => {
  const con = plano(C.pasos('ventas', 'con'));
  const sin = plano(C.pasos('ventas', 'sin'));
  assert.ok(con.some((p) => /último trabajo/.test(p.pregunta)));
  assert.ok(!sin.some((p) => /último trabajo/.test(p.pregunta)));
  const cobro = (l) => l.find((p) => p.id === 'ventas-cobro').ejemplo;
  assert.notEqual(cobro(con), cobro(sin), '«¿sabe cobrar?» no se contesta igual');
});

test('un puesto o una experiencia que no existen no dan preguntas', () => {
  for (const [o, e] of [['astronauta', 'con'], ['cocina', 'tal vez'], [null, null], [undefined, 'con'], ['__proto__', 'con']]) {
    assert.deepEqual(plano(C.pasos(o, e)), [], `${o} ${e}`);
  }
});

test('«hábleme de usted» se arma con las tres elecciones, en orden, y deja el nombre y el distrito en blanco', () => {
  const op = (g) => C.opciones(g, 'cocina', 'con');
  const elegidas = { como: op('como')[0].id, hice: op('hice')[0].id, busco: op('busco')[0].id };
  const r = C.presentacion('cocina', 'con', elegidas);
  assert.deepEqual(plano(r.faltan), []);
  assert.equal(r.texto, [entrevista.hableme.apertura, op('como')[0].texto, op('hice')[0].texto, op('busco')[0].texto].join(' '));
  assert.match(r.texto, /^Me llamo ___ y vivo en ___\./);
});

test('si falta una elección, dice cuál revisar y no arma nada', () => {
  const r = C.presentacion('cocina', 'sin', { como: C.opciones('como', 'cocina', 'sin')[0].id });
  assert.equal(r.texto, '');
  assert.deepEqual(plano(r.faltan), [entrevista.campos.hice, entrevista.campos.busco]);
  // Una elección de otro puesto o de la otra experiencia no vale.
  const ajena = C.presentacion('limpieza', 'sin', { como: 'puntual', hice: C.opciones('hice', 'cocina', 'con')[0].id, busco: 'estable' });
  assert.deepEqual(plano(ajena.faltan), [entrevista.campos.hice]);
});

test('las opciones cambian con el puesto y la experiencia, y siempre hay una para escribir lo propio', () => {
  for (const oficio of PUESTOS) {
    for (const exp of EXPERIENCIAS) {
      for (const grupo of ['como', 'hice', 'busco']) {
        const ops = C.opciones(grupo, oficio, exp);
        assert.ok(ops.length >= 3, `${oficio} ${exp} ${grupo}`);
        assert.equal(new Set(ops.map((o) => o.id)).size, ops.length, `${oficio} ${exp} ${grupo}`);
      }
      assert.ok(C.opciones('hice', oficio, exp).some((o) => o.texto.includes('___')), 'una en blanco, para lo que no está en la lista');
    }
    assert.notDeepEqual(plano(C.opciones('hice', oficio, 'con')), plano(C.opciones('hice', oficio, 'sin')));
  }
});

test('lo guardado que no sirve se descarta, y una nota muy larga se corta al tope', () => {
  const sucio = {
    oficio: 'cocina', experiencia: 'con', paso: 999, vista: 'otra',
    notas: { [entrevista.hableme.id]: 'x'.repeat(5000), inventada: 'no', 'cocina-limpio': 7 },
    elecciones: { como: 'puntual', hice: '<img>', busco: null },
  };
  const e = C.limpiar(sucio);
  assert.equal(e.oficio, 'cocina');
  assert.equal(e.paso, C.pasos('cocina', 'con').length - 1);
  assert.equal(e.vista, 'practica');
  assert.deepEqual(Object.keys(e.notas), [entrevista.hableme.id]);
  assert.equal(e.notas[entrevista.hableme.id].length, entrevista.topes.nota);
  assert.deepEqual(plano(e.elecciones), { como: 'puntual' });
  for (const basura of [null, 'texto', 7, [], {}, { oficio: 'nada' }]) {
    const v = C.limpiar(basura);
    assert.equal(v.oficio, null, JSON.stringify(basura));
    assert.equal(v.vista, 'inicio');
    assert.equal(v.paso, 0);
  }
});

test('la hoja para copiar lleva el puesto, la presentación, las notas, qué llevar y qué preguntar', () => {
  const t = C.textoHoja({ oficio: 'limpieza', experiencia: 'sin', notas: { 'limpieza-donde': 'En mi casa.' }, elecciones: { como: 'puntual', hice: C.opciones('hice', 'limpieza', 'sin')[0].id, busco: 'estable' } });
  const limpieza = entrevista.oficios.find((o) => o.id === 'limpieza');
  for (const parte of ['Limpieza', 'Me llamo ___', 'En mi casa.', limpieza.preguntas[0].pregunta, entrevista.llevar[0], limpieza.ropa, limpieza.propia, entrevista.preguntar[0]]) {
    assert.ok(t.includes(parte), parte);
  }
  assert.doesNotMatch(t, /undefined|null|\[object/);
});

test('el programa de la cuenta no trae textos escritos a mano, y sin sus datos no se registra', () => {
  const fuente = leer(`public/herramientas/${CUENTA}`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const dura of ['Me llamo', 'cocina', 'Ventas', 'Qué llevar', 'DNI', 'https://']) assert.ok(!fuente.includes(dura), dura);
  assert.equal(cargar([CUENTA], {}).CoddvisorEntrevista, undefined);
});

/* ---------- La pantalla ---------- */

function abrir(extra = {}) {
  return paginaFalsa({
    archivos: [CUENTA, PANTALLA], formulario: 'entrevista', campos: { nota: '', como: '', hice: '', busco: '' },
    elegidos: {}, ventana: { CODDVISOR_ENTREVISTA: plano(entrevista) },
    ocultos: ['[data-r="error"]', '[data-r="practica"]', '[data-r="hoja"]'], ...extra,
  });
}
const tocar = (p, s) => (p.de(s).oyentes.click || []).forEach((f) => f({ preventDefault() {} }));
const accion = (p, a) => tocar(p, `[data-accion="${a}"]`);
function empezar(p, oficio = 'cocina', experiencia = 'sin') {
  p.elegir({ oficio, experiencia });
  accion(p, 'empezar');
}
const vista = (p) => ['inicio', 'practica', 'hoja'].filter((v) => !p.de(`[data-r="${v}"]`).hidden);

test('al abrir pide el puesto, y no ha guardado nada', () => {
  const p = abrir();
  assert.deepEqual(vista(p), ['inicio']);
  assert.deepEqual(p.guardado.datos, {});
  assert.equal(p.de('[data-r="error"]').hidden, true);
});

test('empezar sin elegir dice qué revisar', () => {
  const p = abrir();
  accion(p, 'empezar');
  assert.deepEqual(vista(p), ['inicio']);
  assert.equal(p.r('error'), entrevista.textos.faltaOficio.replace('{campo}', entrevista.campos.oficio));
  assert.equal(p.de('[data-r="error"]').hidden, false);
  assert.equal(p.de('[data-r="g-oficio"]').getAttribute('aria-invalid'), 'true');
  p.elegir({ oficio: 'ventas' });
  accion(p, 'empezar');
  assert.equal(p.r('error'), entrevista.textos.faltaExperiencia.replace('{campo}', entrevista.campos.experiencia));
  assert.equal(p.de('[data-r="g-experiencia"]').getAttribute('aria-invalid'), 'true');
  assert.equal(p.de('[data-r="g-oficio"]').getAttribute('aria-invalid'), 'false');
});

test('muestra una pregunta a la vez, y la pista con su ejemplo solo cuando se piden', () => {
  const p = abrir();
  empezar(p);
  const pasos = C.pasos('cocina', 'sin');
  assert.deepEqual(vista(p), ['practica']);
  assert.equal(p.r('progreso'), `Pregunta 1 de ${pasos.length}`);
  assert.equal(p.r('pregunta'), pasos[0].pregunta);
  accion(p, 'siguiente');
  assert.equal(p.r('pregunta'), pasos[1].pregunta);
  assert.equal(p.de('[data-r="ayuda"]').hidden, true);
  accion(p, 'pista');
  assert.equal(p.de('[data-r="ayuda"]').hidden, false);
  assert.equal(p.r('pista'), pasos[1].pista);
  assert.equal(p.r('ejemplo'), pasos[1].ejemplo);
  accion(p, 'siguiente');
  assert.equal(p.de('[data-r="ayuda"]').hidden, true, 'la pregunta nueva empieza sin pista');
  accion(p, 'anterior');
  assert.equal(p.r('pregunta'), pasos[1].pregunta);
});

test('un doble toque en «Siguiente» avanza una sola pregunta', () => {
  const p = abrir();
  empezar(p);
  const toque = (datos) => p.de('[data-accion="siguiente"]').oyentes.click.forEach((f) => f({ preventDefault() {}, ...datos }));
  toque({ detail: 1, timeStamp: 1000 });
  toque({ detail: 2, timeStamp: 1150 });
  assert.match(p.r('progreso'), /^Pregunta 2 /);
  toque({ detail: 1, timeStamp: 1250 });
  assert.match(p.r('progreso'), /^Pregunta 2 /, 'en el teléfono, dos toques casi seguidos');
  toque({ detail: 1, timeStamp: 2000 });
  assert.match(p.r('progreso'), /^Pregunta 3 /);
});

test('lo que anota se queda con su pregunta', () => {
  const p = abrir();
  empezar(p);
  accion(p, 'siguiente');
  p.escribir({ nota: 'En la feria serví platos.' });
  accion(p, 'siguiente');
  assert.equal(p.form.elements.nota.value, '');
  accion(p, 'anterior');
  assert.equal(p.form.elements.nota.value, 'En la feria serví platos.');
  accion(p, 'hoja');
  assert.ok(p.r('hoja-notas').includes('En la feria serví platos.'));
  assert.ok(p.r('hoja-notas').includes(C.pasos('cocina', 'sin')[1].pregunta));
});

test('en «hábleme de usted» aparecen las tres elecciones y la respuesta se arma sola', () => {
  const p = abrir();
  empezar(p);
  assert.equal(p.de('[data-r="elecciones"]').hidden, false);
  assert.ok(p.form.elements.hice.innerHTML.includes(C.opciones('hice', 'cocina', 'sin')[0].texto));
  assert.ok(p.r('presentacion').includes(entrevista.campos.como), 'dice qué falta elegir');
  p.escribir({ como: 'puntual', hice: C.opciones('hice', 'cocina', 'sin')[0].id, busco: 'estable' });
  p.evento('change', p.form);
  assert.ok(p.r('presentacion').startsWith(entrevista.hableme.apertura));
  accion(p, 'siguiente');
  assert.equal(p.de('[data-r="elecciones"]').hidden, true);
  accion(p, 'hoja');
  assert.ok(p.r('hoja-presentacion').startsWith(entrevista.hableme.apertura));
});

test('de la última pregunta se pasa a la hoja, con la ropa y la pregunta propia del puesto', () => {
  const p = abrir();
  empezar(p, 'limpieza', 'con');
  const total = C.pasos('limpieza', 'con').length;
  for (let i = 1; i < total; i += 1) accion(p, 'siguiente');
  assert.equal(p.r('progreso'), `Pregunta ${total} de ${total}`);
  assert.equal(p.de('[data-accion="siguiente"]').textContent, entrevista.textos.verHoja);
  accion(p, 'siguiente');
  assert.deepEqual(vista(p), ['hoja']);
  const limpieza = entrevista.oficios.find((o) => o.id === 'limpieza');
  assert.equal(p.r('hoja-ropa'), limpieza.ropa);
  assert.equal(p.r('hoja-propia'), limpieza.propia);
  accion(p, 'volver');
  assert.deepEqual(vista(p), ['practica']);
  accion(p, 'cambiar');
  assert.deepEqual(vista(p), ['inicio']);
});

/* ---------- Guardar, recuperar y borrar ---------- */

test('nada se guarda hasta que la persona toca «Guardar en este teléfono»', () => {
  const p = abrir();
  empezar(p);
  p.escribir({ nota: 'algo mío' });
  accion(p, 'siguiente');
  accion(p, 'hoja');
  assert.deepEqual(p.guardado.datos, {});
  accion(p, 'guardar');
  assert.deepEqual(Object.keys(p.guardado.datos), [entrevista.clave]);
  assert.ok(p.guardado.datos[entrevista.clave].includes('algo mío'));
  assert.equal(p.r('guardado'), entrevista.textos.guardado);
});

test('lo guardado vuelve al abrir otra vez, y «Borrar» lo quita', () => {
  const guardado = guardadoFalso();
  const uno = abrir({ guardado });
  empezar(uno, 'reparto', 'con');
  accion(uno, 'siguiente');
  uno.escribir({ nota: 'Conozco la zona norte.' });
  accion(uno, 'guardar');

  const dos = abrir({ guardado });
  assert.deepEqual(vista(dos), ['practica']);
  assert.equal(dos.r('pregunta'), C.pasos('reparto', 'con')[1].pregunta);
  assert.equal(dos.form.elements.nota.value, 'Conozco la zona norte.');
  assert.equal(dos.r('guardado'), entrevista.textos.recuperado);

  accion(dos, 'borrar');
  assert.deepEqual(guardado.datos, {});
  assert.deepEqual(vista(dos), ['inicio']);
  assert.equal(dos.form.elements.nota.value, '');
  accion(dos, 'empezar');
  assert.equal(dos.r('error'), entrevista.textos.faltaOficio.replace('{campo}', entrevista.campos.oficio), 'no quedó el puesto de antes');
});

test('si la persona dice que no al confirmar, «Borrar» no borra', () => {
  const p = abrir({ ventana: { CODDVISOR_ENTREVISTA: plano(entrevista), confirm: () => false } });
  empezar(p);
  accion(p, 'guardar');
  accion(p, 'borrar');
  assert.equal(Object.keys(p.guardado.datos).length, 1);
  assert.deepEqual(vista(p), ['practica']);
});

test('un guardado roto o un navegador que no deja guardar no rompen la práctica', () => {
  const roto = abrir({ guardado: guardadoFalso({ [entrevista.clave]: '{no es json' }) });
  assert.deepEqual(vista(roto), ['inicio']);
  const no = abrir({ guardado: { datos: {}, getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() { throw new Error('no'); } } });
  empezar(no);
  accion(no, 'guardar');
  assert.equal(no.r('guardado'), entrevista.textos.noGuarda);
  accion(no, 'borrar');
  assert.deepEqual(vista(no), ['inicio']);
});

/* ---------- Copiar y silencio ---------- */

test('«Copiar mi hoja» deja la hoja en el portapapeles', async () => {
  const p = abrir();
  empezar(p, 'ventas', 'con');
  accion(p, 'hoja');
  const copiado = await p.copiar();
  assert.ok(copiado.includes(entrevista.llevar[0]));
  assert.ok(copiado.includes('Ventas'));
});

test('prueba de silencio: usar todo no llama a ninguna dirección, y lo que pide el programa existe en la página', async () => {
  const llamadas = [];
  const espia = (nombre) => function () { llamadas.push(nombre); return Promise.resolve({}); };
  const p = abrir({ globales: { fetch: espia('fetch'), XMLHttpRequest: espia('xhr'), Image: espia('imagen'), WebSocket: espia('ws'), navigator: { sendBeacon: espia('beacon') } } });
  accion(p, 'empezar');
  empezar(p);
  p.escribir({ como: 'puntual', busco: 'estable', nota: 'secreto' });
  accion(p, 'pista');
  accion(p, 'siguiente');
  accion(p, 'anterior');
  accion(p, 'hoja');
  accion(p, 'volver');
  accion(p, 'guardar');
  await p.copiar();
  accion(p, 'cambiar');
  accion(p, 'borrar');
  assert.deepEqual(llamadas, []);
  // Las tres elecciones las arma la página con «name={g}».
  assert.deepEqual(faltanEnLaPagina(p.pedidos, PAGINA, { name: ['como', 'hice', 'busco'] }), []);
  const programas = [CUENTA, PANTALLA].map((a) => leer(`public/herramientas/${a}`).replace(/\/\*[\s\S]*?\*\//g, '')).join('\n');
  assert.doesNotMatch(programas, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|new Image|document\.cookie|sessionStorage|getUserMedia|https?:\/\//);
});
