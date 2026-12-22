// «Arme su CV sin cuenta» (/herramientas/cv-sin-cuenta/): la cuenta (public/herramientas/cv-cuenta.js), que
// guarda lo que la persona toca, arma el documento y escribe el PDF, con todo lo que dice en un solo lugar
// (src/datos/cv.ts). La pantalla y la página están en cv-pagina.test.mjs.
//
// Lo que se cuida (RF-TAL-29 de Coddvisor/coddvisor, para no contradecir el CV de Talento):
// - nada entra al CV si la persona no lo tocó o lo escribió;
// - hasta 3 trabajos, 6 tareas cada uno y 2 escritas con sus palabras, de 120 letras como máximo;
// - «No tengo experiencia» no lleva estudios ni trabajos;
// - el PDF es de una hoja y una columna, con texto que se selecciona, y no lleva foto, edad, DNI, estado
//   civil ni sexo;
// - lo guardado en el teléfono se lee con desconfianza: algo roto no rompe la herramienta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cargar } from './pagina-falsa.mjs';
import * as datos from '../src/datos/cv.ts';

const { paraElNavegador, topes, oficios, hechos, ejemplo, pdf: rotulos } = datos;
const plano = (x) => JSON.parse(JSON.stringify(x));
const A = cargar(['cv-cuenta.js'], { CODDVISOR_CV: plano(paraElNavegador) }).CoddvisorCv;

const cocina = oficios.find((o) => o.codigo === 'cocina');
const [c0, c1] = cocina.tareas;

/** Aplica cambios en orden; cada uno debe salir bien. */
function armar(...pasos) {
  let cv = A.nuevo();
  for (const [f, ...args] of pasos) {
    const r = A[f](cv, ...args);
    assert.ok(!r.motivo, `${f}(${args.join(', ')}): ${r.motivo}`);
    cv = r.cv;
  }
  return cv;
}
const BASE = [['poner', 'nombre', 'Rosa Quispe'], ['poner', 'distrito', 'Comas']];
const CON_TRABAJO = [...BASE, ['poner', 'respuesta', 'si'], ['agregarTrabajo'], ['ponerTrabajo', 0, 'oficio', 'cocina']];
const doc = (cv) => plano(A.documento(cv));

/* ---------- Un PDF leído aquí mismo, sin librería ---------- */
const WIN = { 0x95: '•', 0x96: '–', 0x97: '—', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x80: '€', 0x85: '…' };
const latin = (bytes) => Buffer.from(Array.from(bytes)).toString('latin1');
/** Los textos que el PDF dibuja, en orden, como los lee una persona. */
function renglones(bytes) {
  return [...latin(bytes).matchAll(/Tm \(((?:\\.|[^\\)])*)\) Tj/g)].map((m) =>
    m[1].replace(/\\([0-7]{3})|\\(.)/g, (_, o, c) => (o ? (WIN[parseInt(o, 8)] ?? String.fromCharCode(parseInt(o, 8))) : c)));
}
const escrito = (bytes) => renglones(bytes).join('\n');
const pdfDe = (cv) => A.pdf(A.documento(cv));

/** El CV más largo que la herramienta deja armar. */
function elMasLargo() {
  const frase = (n) => `${'Preparé, serví y ordené con mucho cuidado todo lo que me pidieron en el negocio '.repeat(3)}`.slice(0, topes.letrasPorPropia - 2) + n;
  const pasos = [['poner', 'nombre', 'M'.repeat(topes.letrasDelNombre)], ['poner', 'distrito', 'W'.repeat(topes.letrasDelDistrito)],
    ['poner', 'celular', '+51 999 999 999'], ['poner', 'respuesta', 'si'], ['poner', 'estudios', 'universitario_curso_terminado']];
  for (const o of oficios) pasos.push(['marcar', 'oficios', o.codigo, true]);
  for (const h of datos.horarios) pasos.push(['marcar', 'horarios', h.codigo, true]);
  const caja = oficios.find((o) => o.codigo === 'caja');
  for (let i = 0; i < topes.trabajos; i += 1) {
    pasos.push(['agregarTrabajo'], ['ponerTrabajo', i, 'oficio', 'caja'], ['ponerTrabajo', i, 'lugar', 'W'.repeat(topes.letrasDelLugar)], ['ponerTrabajo', i, 'tiempo', 'n_6_meses_1']);
    for (let p = 0; p < topes.propiasPorTrabajo; p += 1) pasos.push(['agregarPropia', i, frase(p)]);
    for (const t of caja.tareas.slice(0, topes.tareasPorTrabajo - topes.propiasPorTrabajo)) pasos.push(['marcarTarea', i, t.codigo, true]);
  }
  return armar(...pasos);
}

/* ---------- Los datos ---------- */

test('los datos traen los nueve oficios de Talento y «Otro», cada tarjeta con su código, sin marcar sexo', () => {
  assert.deepEqual(oficios.map((o) => o.codigo), ['tienda', 'cocina', 'mesas', 'caja', 'reparto', 'almacen', 'limpieza', 'panaderia', 'ventas', 'otro']);
  for (const o of oficios) {
    assert.ok(o.tareas.length >= 6, o.codigo);
    assert.equal(new Set(o.tareas.map((t) => t.codigo)).size, o.tareas.length, `${o.codigo}: códigos repetidos`);
    assert.doesNotMatch(o.nombre, /\b(cociner|moz|vendedor|cajer|repartidor|almacener|panader[oa])\w*|\/a\b|\(a\)/i, o.nombre);
  }
  assert.deepEqual(hechos.map((h) => h.codigo), ['vender', 'atender', 'organizar', 'preparar']);
  assert.deepEqual([topes.trabajos, topes.tareasPorTrabajo, topes.propiasPorTrabajo, topes.letrasPorPropia], [3, 6, 2, 120]);
});

test('nada de lo que dice la herramienta pide datos vetados, dice «gratis», «seguro» ni usa punto medio', () => {
  const todo = JSON.stringify(paraElNavegador);
  assert.doesNotMatch(todo, /\bDNI\b|\bfoto|nacimiento|estado civil|\bsexo\b|gratis|gratuit|\bsegur[oa]s?\b|confiable|\u00b7/i);
});

test('sin sus datos, la cuenta no se registra a medias', () => {
  assert.equal(cargar(['cv-cuenta.js'], {}).CoddvisorCv, undefined);
});

/* ---------- El documento: solo lo tocado o escrito ---------- */

test('un CV vacío está vacío y dice que faltan el nombre y el distrito', () => {
  const d = doc(A.nuevo());
  assert.equal(d.vacio, true);
  assert.deepEqual(d.problemas.map((p) => [p.campo, p.motivo]), [['nombre', 'falta_nombre'], ['distrito', 'falta_distrito']]);
});

test('con nombre y distrito alcanza; el celular y todo lo demás van solo si se escriben o se tocan', () => {
  const d = doc(armar(...BASE));
  assert.equal(d.vacio, false);
  assert.deepEqual(d.problemas, []);
  assert.equal(d.celular, undefined);
  assert.equal(d.estudios, undefined);
  assert.deepEqual([d.busca, d.horarios, d.trabajos, d.primerTrabajo], [[], [], [], []]);
});

test('los oficios y los horarios salen con sus nombres y en el orden de la lista, no en el que se tocaron', () => {
  const d = doc(armar(...BASE, ['marcar', 'oficios', 'ventas', true], ['marcar', 'oficios', 'cocina', true], ['marcar', 'horarios', 'fines_semana', true], ['marcar', 'horarios', 'mananas', true]));
  assert.deepEqual(d.busca, ['Cocina', 'Ventas']);
  assert.deepEqual(d.horarios, ['Mañanas', 'Fines de semana']);
  const sin = doc(armar(...BASE, ['marcar', 'oficios', 'cocina', true], ['marcar', 'oficios', 'cocina', false], ['marcar', 'oficios', 'no_existe', true]));
  assert.deepEqual(sin.busca, []);
});

test('un trabajo lleva su oficio, lugar, tiempo y las tareas tocadas y propias; cambiar de oficio quita las tocadas', () => {
  const cv = armar(...CON_TRABAJO, ['ponerTrabajo', 0, 'lugar', '  Menú   de barrio '], ['ponerTrabajo', 0, 'tiempo', 'n_1_3_anos'],
    ['marcarTarea', 0, c1.codigo, true], ['marcarTarea', 0, c0.codigo, true], ['agregarPropia', 0, ' Hice\nrefrescos ']);
  assert.deepEqual(doc(cv).trabajos, [{ oficio: 'Cocina', lugar: 'Menú de barrio', tiempo: 'De 1 a 3 años', tareas: [c0.texto, c1.texto, 'Hice refrescos'] }]);
  const otro = A.ponerTrabajo(cv, 0, 'oficio', 'mesas').cv;
  assert.deepEqual(doc(otro).trabajos[0].tareas, ['Hice refrescos'], 'las tarjetas eran de cocina; lo escrito se queda');
});

test('un trabajo en blanco no sale en el CV', () => {
  assert.deepEqual(doc(armar(...BASE, ['poner', 'respuesta', 'si'], ['agregarTrabajo'])).trabajos, []);
});

test('los topes: 3 trabajos, 6 tareas, 2 propias de 120 letras', () => {
  let cv = armar(...CON_TRABAJO);
  for (let i = 1; i < 3; i += 1) cv = A.agregarTrabajo(cv).cv;
  assert.equal(A.agregarTrabajo(cv).motivo, 'tope_de_trabajos');
  for (const t of cocina.tareas.slice(0, 6)) cv = A.marcarTarea(cv, 0, t.codigo, true).cv;
  assert.equal(A.marcarTarea(cv, 0, cocina.tareas[6].codigo, true).motivo, 'tope_de_tareas');
  assert.equal(A.agregarPropia(cv, 0, 'una más').motivo, 'tope_de_tareas');
  cv = A.marcarTarea(cv, 0, c0.codigo, false).cv;
  assert.ok(!A.marcarTarea(cv, 0, cocina.tareas[6].codigo, true).motivo);
  let dos = armar(...CON_TRABAJO, ['agregarPropia', 0, 'uno'], ['agregarPropia', 0, 'dos']);
  assert.equal(A.agregarPropia(dos, 0, 'tres').motivo, 'tope_de_propias');
  assert.equal(A.agregarPropia(dos, 1, 'x').motivo, 'trabajo_inexistente');
  assert.equal(A.agregarPropia(cv, 1, '   ').motivo, 'propia_vacia');
  assert.equal(A.agregarPropia(cv, 1, 'ñ'.repeat(121)).motivo, 'propia_muy_larga');
  assert.ok(!A.agregarPropia(cv, 1, 'ñ'.repeat(120)).motivo);
  dos = A.quitarPropia(dos, 0, 0).cv;
  assert.deepEqual(doc(dos).trabajos[0].tareas, ['dos']);
  assert.equal(A.frase('tope_de_tareas'), 'Ya lleva 6. Quite una para elegir otra.');
  assert.equal(A.frase('propia_muy_larga'), 'Esa frase es muy larga. Use hasta 120 letras.');
});

test('quitar un trabajo quita solo ese', () => {
  let cv = armar(...CON_TRABAJO, ['agregarTrabajo'], ['ponerTrabajo', 1, 'oficio', 'ventas']);
  cv = A.quitarTrabajo(cv, 0).cv;
  assert.deepEqual(doc(cv).trabajos.map((t) => t.oficio), ['Ventas']);
});

test('«No tengo experiencia»: salen las tareas de cada «sí», sin trabajos ni estudios; cambiar de camino no borra nada', () => {
  const [vender, atender] = hechos;
  let cv = armar(...CON_TRABAJO, ['marcarTarea', 0, c0.codigo, true], ['poner', 'estudios', 'secundaria_completa']);
  assert.equal(doc(cv).estudios, 'Secundaria completa');
  cv = A.poner(cv, 'respuesta', 'todavia').cv;
  cv = A.responder(cv, 'vender', 'si').cv;
  cv = A.marcarHecho(cv, 'vender', vender.tareas[0].codigo, true).cv;
  cv = A.marcarHecho(cv, 'atender', atender.tareas[0].codigo, true).cv;
  cv = A.agregarPropia(cv, 'primer', 'Ayudé en la feria').cv;
  let d = doc(cv);
  assert.deepEqual(d.primerTrabajo, [vender.tareas[0].texto, atender.tareas[0].texto, 'Ayudé en la feria']);
  assert.deepEqual(d.trabajos, []);
  assert.equal(d.estudios, undefined);
  d = doc(A.responder(cv, 'atender', 'no').cv);
  assert.ok(!d.primerTrabajo.includes(atender.tareas[0].texto), 'con «no», sus tarjetas no salen');
  const vuelta = doc(A.poner(cv, 'respuesta', 'si').cv);
  assert.equal(vuelta.trabajos.length, 1);
  assert.equal(vuelta.estudios, 'Secundaria completa');
  assert.deepEqual(vuelta.primerTrabajo, []);
});

test('«No tengo experiencia» también tiene tope de 6 en total', () => {
  let cv = armar(['poner', 'respuesta', 'todavia']);
  for (const t of hechos[0].tareas) cv = A.marcarHecho(cv, 'vender', t.codigo, true).cv;
  assert.equal(A.marcarHecho(cv, 'atender', hechos[1].tareas[0].codigo, true).motivo, 'tope_de_tareas');
  assert.equal(A.agregarPropia(cv, 'primer', 'otra').motivo, 'tope_de_tareas');
});

test('el celular: se revisa sin cambiar lo escrito', () => {
  const con = (celular) => doc(armar(...BASE, ['poner', 'celular', celular]));
  assert.equal(con('999 888 777').celular, '999 888 777');
  assert.equal(con('+51 999-888-777').celular, '+51 999-888-777');
  for (const [malo, motivo] of [['999abc', 'celular_invalido'], ['999.888.777', 'celular_invalido'], ['1'.repeat(16), 'celular_largo']]) {
    const d = con(malo);
    assert.equal(d.celular, undefined, malo);
    assert.deepEqual(d.problemas.map((p) => [p.campo, p.motivo]), [['celular', motivo]], malo);
  }
  const corto = con('99988');
  assert.deepEqual(corto.problemas, [], 'no frena');
  assert.equal(corto.celular, '99988');
  assert.ok(corto.avisos.some((a) => /Celular con WhatsApp/.test(a) && /faltan/.test(a)), corto.avisos.join(' | '));
});

test('las letras que el PDF no tiene se avisan con el nombre del casillero', () => {
  const d = doc(armar(['poner', 'nombre', 'Rosa 😀 Quispe'], ['poner', 'distrito', 'Comas']));
  assert.equal(d.nombre, 'Rosa Quispe');
  assert.ok(d.avisos.some((a) => a.includes('«Nombre y apellidos»') && a.includes('😀')), d.avisos.join(' | '));
  const solo = doc(armar(['poner', 'nombre', '😀'], ['poner', 'distrito', 'Comas']));
  assert.deepEqual(solo.problemas.map((p) => p.motivo), ['letras_nombre'], 'está escrito: no se le dice que está vacío');
  assert.deepEqual(solo.avisos, [], 'ya lo dice el problema');
});

/* ---------- El PDF ---------- */

test('el PDF: cabecera, una sola hoja A4, índice con sus posiciones y el texto que se selecciona', () => {
  const bytes = pdfDe(armar(...CON_TRABAJO, ['poner', 'nombre', 'María Ñahui Gómez'], ['poner', 'celular', '999 888 777'],
    ['marcar', 'oficios', 'cocina', true], ['marcar', 'horarios', 'tardes', true], ['marcarTarea', 0, c0.codigo, true], ['poner', 'estudios', 'primaria']));
  const s = latin(bytes);
  assert.ok(s.startsWith('%PDF-1.4\n'));
  assert.ok(s.endsWith('%%EOF\n'));
  assert.match(s, /\/Count 1 /);
  assert.match(s, /\/MediaBox \[0 0 595\.28 841\.89\]/);
  assert.match(s, /\/Lang \(es-PE\)/);
  assert.match(s, /\/BaseFont \/Helvetica-Bold \/Encoding \/WinAnsiEncoding/);
  assert.ok(Array.from(bytes).every((b) => b < 128), 'todo ASCII: el largo es el largo en bytes');
  const xref = Number(/startxref\n(\d+)\n/.exec(s)[1]);
  assert.ok(s.slice(xref).startsWith('xref\n'));
  const posiciones = [...s.slice(xref).matchAll(/^(\d{10}) 00000 n /gm)].map((m) => Number(m[1]));
  posiciones.forEach((p, i) => assert.ok(s.slice(p).startsWith(`${i + 1} 0 obj`), `objeto ${i + 1}`));
  const largo = /\/Length (\d+) >>\nstream\n([\s\S]*?)endstream/.exec(s);
  assert.equal(largo[2].length, Number(largo[1]));
  assert.deepEqual(renglones(bytes), ['María Ñahui Gómez', 'Comas', 'Celular: 999 888 777', rotulos.busca, 'Cocina',
    rotulos.horarios, 'Tardes', rotulos.experiencia, 'Cocina', '•', c0.texto, rotulos.estudios, 'Primaria']);
  assert.ok(bytes.length < 5000, `${bytes.length} bytes: liviano`);
});

test('lo escrito no rompe el PDF: paréntesis y barras salen tal cual', () => {
  const sucio = 'Ana) Tj ET (\\ %%EOF';
  const bytes = pdfDe(armar(['poner', 'nombre', sucio], ['poner', 'distrito', 'Comas']));
  assert.equal(renglones(bytes)[0], sucio);
});

test('el CV más largo cabe en una hoja y sigue liviano; todo renglón queda dentro de los márgenes', () => {
  const cv = elMasLargo();
  assert.deepEqual(doc(cv).problemas, []);
  const bytes = pdfDe(cv);
  const puestos = [...latin(bytes).matchAll(/1 0 0 1 ([\d.]+) ([\d.]+) Tm/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.ok(puestos.every(([x, y]) => x >= 50 && x < 545 && y >= 50 && y < 842));
  assert.ok(bytes.length < 20000, `${bytes.length} bytes`);
});

test('el PDF no lleva foto, DNI, fecha de nacimiento, estado civil ni sexo, ni imágenes ni enlaces', () => {
  const s = latin(pdfDe(elMasLargo()));
  assert.doesNotMatch(s, /\/Image|\/XObject|\/URI|\/JavaScript|\/JS\b/);
  assert.doesNotMatch(s, /DNI|nacimiento|estado civil|\bsexo\b|\bedad\b/i);
});

test('un lector de verdad abre el PDF, cuenta una hoja y lee las tildes', (t) => {
  const hay = (p) => { try { execFileSync(p, ['-v'], { stdio: 'ignore' }); return true; } catch { return false; } };
  if (!hay('pdfinfo') || !hay('pdftotext')) return t.skip('sin pdfinfo ni pdftotext en esta computadora');
  const carpeta = mkdtempSync(join(tmpdir(), 'cv-'));
  try {
    const archivo = join(carpeta, 'cv.pdf');
    writeFileSync(archivo, pdfDe(armar(['poner', 'nombre', 'María Ñahui'], ['poner', 'distrito', 'San Martín de Porres'], ['poner', 'respuesta', 'todavia'], ['marcarHecho', 'vender', 'vendi_comida_postres', true])));
    const info = execFileSync('pdfinfo', [archivo], { encoding: 'utf8' });
    assert.match(info, /^Pages:\s+1$/m);
    assert.match(info, /^Title:\s+CV de María Ñahui$/m);
    const texto = execFileSync('pdftotext', ['-enc', 'UTF-8', archivo, '-'], { encoding: 'utf8' });
    for (const x of ['María Ñahui', 'San Martín de Porres', rotulos.primerTrabajo, 'Vendí comida o postres']) assert.ok(texto.includes(x), x);
  } finally { rmSync(carpeta, { recursive: true, force: true }); }
});

test('el nombre del archivo: «CV nombre oficio.pdf», sin letras que un teléfono no acepta', () => {
  const nombre = (cv) => A.nombreDeArchivo(A.documento(cv));
  assert.equal(nombre(armar(...BASE, ['marcar', 'oficios', 'cocina', true])), 'CV Rosa Quispe Cocina.pdf');
  assert.equal(nombre(armar(...BASE)), 'CV Rosa Quispe.pdf');
  assert.equal(nombre(armar(['poner', 'nombre', '../a/b:c*d?"e<f>g|h\\i.'])), 'CV a b c d e f g h i.pdf');
  assert.ok(nombre(armar(['poner', 'nombre', 'x'.repeat(120)])).length <= 90);
});

/* ---------- Lo guardado ---------- */

test('lo guardado vuelve igual', () => {
  const cv = elMasLargo();
  assert.deepEqual(plano(A.leer(JSON.stringify(cv))), plano(cv));
});

test('lo guardado roto o ajeno no rompe nada y respeta los topes', () => {
  for (const malo of ['', 'null', '{', '[]', '5', '"x"']) assert.equal(A.leer(malo), null, malo);
  const cv = A.leer(JSON.stringify({ nombre: 'n'.repeat(500), distrito: 7, celular: {}, respuesta: 'quizá', oficios: ['cocina', 'x', 'cocina'],
    horarios: 'tardes', estudios: 'ninguno', trabajos: [{ oficio: 'x', tareas: 'x', propias: ['a', 'b', 'c'] }, null, {}, {}, {}],
    primer: { respuestas: { vender: 'si', x: 'si' }, tareas: { vender: ['x'] }, propias: 'no' }, extra: 1 }));
  assert.equal(cv.nombre.length, topes.letrasDelNombre);
  assert.deepEqual(plano([cv.distrito, cv.celular, cv.respuesta, cv.oficios, cv.horarios, cv.estudios]), ['', '', '', ['cocina'], [], '']);
  assert.ok(cv.trabajos.length <= topes.trabajos);
  assert.deepEqual(plano(cv.trabajos[0].propias), ['a', 'b']);
  assert.deepEqual(plano(cv.primer), { respuestas: { vender: 'si' }, tareas: {}, propias: [] });
});

test('el ejemplo es de una persona inventada, sin experiencia y sin celular', () => {
  const d = doc(A.ejemplo());
  assert.deepEqual(d.problemas, []);
  assert.equal(d.celular, undefined);
  assert.match(d.nombre, /ejemplo/);
  assert.equal(d.primerTrabajo.length, 4);
  assert.equal(ejemplo.respuesta, 'todavia');
});

test('el programa de la cuenta no trae textos, oficios ni topes escritos a mano', () => {
  const fuente = readFileSync(new URL('../public/herramientas/cv-cuenta.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const duro of ['Cocina', 'Atendí', 'Celular con', "'Celular'", "'Experiencia'", 'Comas', 'Ya puso', 'fines_semana', 'https://']) assert.ok(!fuente.includes(duro), duro);
});
