// La sección /talento/guias/ (guías para quien busca trabajo). Las piezas viven en src/talento/guias/
// con el mismo encabezado que en el repositorio del sistema (arquitectura/talento/contenidos/): copiar
// una pieza es copiar el archivo, sin convertir. El sitio solo arma lo que su estado deja publicar.
//
// Lo que esta prueba cuida, de lo que no se puede dejar a la memoria de nadie:
// - un borrador no sale: sin pieza publicable no hay /talento/guias/ ni mapa de /talento/guias/. Con
//   TALENTO_VER_BORRADORES=1 se arman también, con «noindex» y su franja, para ver cómo quedan;
// - el cuerpo sale limpio: sin «# título», sin «Para quien revisa», sin comentarios, sin «[POR CONFIRMAR]»
//   ni «{dato=» sin resolver;
// - cada cifra de ley lleva su clave, cada clave declarada se usa y un mismo hecho se lee igual en todas;
// - la fecha de «cierto_hasta» no ha pasado (el armado de producción falla si pasó);
// - los enlaces internos llegan a algo que existe;
// - una consulta, una página;
// - la bandera de Talento (src/datos/talento.ts) apaga el enlace del pie y la invitación.
// Cada revisión trae primero un ejemplo, para que se vea qué atrapa y qué deja pasar. Prueban contra las
// piezas de verdad y contra pruebas/talento-guias/ (una pieza limpia y una «con trampas»).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  fechaIso, ciertoHastaTexto, normalizarEncabezado, fechasSinComillas, primeraFecha, vencida, verificarVigencia,
  esPublicable, motivoNoPublicable, grado, rutaDeSlug, problemasDeEncabezado, elegir,
  enlacesInternos, enlacesDelMarkdown, clavesUsadas, textosPorClave, problemasDeCuerpo, minutosDeLectura, frase, choquesDeConsulta,
  destinoConocido,
} from '../src/talento/reglas.ts';
import { entradaDelPie, invitacion, invitacionPublicar } from '../src/talento/enlaces.ts';
import { destinosPendientes } from '../src/datos/talento-pendientes.ts';
import { talento } from '../src/datos/talento.ts';
import { rotulos, marcas } from '../src/datos/talento-guias.ts';
import { articulos, armar, leerEncabezado, piezasDe, CARPETA_PIEZAS, CARPETA_FIXTURES, separar } from './talento-apoyo.mjs';

const SITIO = fileURLToPath(new URL('../', import.meta.url));
const DIST = join(SITIO, 'dist');
const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const fixture = (nombre) => readFileSync(new URL(nombre, CARPETA_FIXTURES), 'utf8');
const HOY = '2026-12-20';
const MARCA_INVITACION = /<div data-marca-invitacion-talento><\/div>/g;

const reales = await piezasDe(CARPETA_PIEZAS);
const fixtures = await piezasDe(CARPETA_FIXTURES);
const limpia = fixtures.find((p) => p.archivo === 'limpia.md');
const trampas = fixtures.find((p) => p.archivo === 'con-trampas.md');

// ---------- Las fechas del encabezado ----------

test('ejemplo: una fecha sin comillas es una fecha de YAML; con comillas es texto', () => {
  const sin = leerEncabezado('---\nredactado: 2026-12-15\n---\n');
  const con = leerEncabezado('---\nredactado: "2026-12-15"\n---\n');
  assert.ok(sin.redactado instanceof Date, 'YAML vuelve Date la fecha sin comillas');
  assert.equal(con.redactado, '2026-12-15');
  assert.equal(fechaIso(sin.redactado), '2026-12-15');
  assert.equal(fechaIso(con.redactado), '2026-12-15');
  assert.equal(fechaIso('2026-12-15T00:00:00.000Z'), '2026-12-15', 'así llega a la página una fecha sin comillas, ya pasada por JSON');
  assert.equal(fechaIso('2026-12-15T10:30:00.000Z'), undefined, 'una hora no es una fecha de encabezado');
  assert.equal(fechaIso('no es fecha'), undefined);
  assert.deepEqual(normalizarEncabezado(leerEncabezado('---\nredactado: 2026-12-15\nfuentes:\n  - fecha_lectura: 2026-12-16\n---\n')),
    { redactado: '2026-12-15', fuentes: [{ fecha_lectura: '2026-12-16' }] });
});

test('ejemplo: fechasSinComillas dice qué líneas del encabezado dejarían una fecha de YAML', () => {
  assert.deepEqual(fechasSinComillas('redactado: 2026-12-15\nfecha_norma: "2026-12-10"\ncierto_hasta: 2027-06-30, o antes si cambia\nurl: https://x.pe/2026-12-10'),
    ['redactado: 2026-12-15']);
  assert.deepEqual(fechasSinComillas(separar(fixture('limpia.md')).yaml), []);
  assert.ok(fechasSinComillas(separar(fixture('con-trampas.md')).yaml).length >= 5);
});

test('las fechas de una pieza llegan a la página como texto AAAA-MM-DD, nunca como Date', () => {
  for (const p of [...reales, ...fixtures]) {
    const e = normalizarEncabezado(p.encabezado);
    const fechas = [e.redactado, e.revisado, ...(e.datos ?? []).map((d) => d.vigente_desde),
      ...(e.fuentes ?? []).flatMap((f) => [f.fecha_norma, f.fecha_lectura])].filter((f) => f !== undefined);
    for (const f of fechas) assert.match(f, /^\d{4}-\d{2}-\d{2}$/, `${p.archivo}: ${f}`);
    assert.match(e.redactado, /^\d{4}-\d{2}-\d{2}$/, `${p.archivo}: redactado`);
  }
});

// Las piezas se copian del repositorio del sistema con una sola diferencia: en la copia, toda fecha del
// encabezado va entre comillas, para que ningún lector de YAML la vuelva Date. El sitio igual las
// normaliza (normalizarEncabezado), pero esta prueba es la barrera que detiene el armado si una copia
// nueva trae una fecha sin comillas.
test('las piezas traen todas sus fechas entre comillas', () => {
  const sin = reales.flatMap((p) => fechasSinComillas(separar(p.texto).yaml).map((l) => `${p.archivo}: ${l}`));
  assert.deepEqual(sin, []);
});

// ---------- cierto_hasta ----------

test('ejemplo: la primera fecha de «cierto_hasta» y el día en que vence', () => {
  assert.equal(primeraFecha('2027-06-30, o antes si salen nuevas alertas'), '2027-06-30');
  assert.equal(primeraFecha('hasta 2027-03-15 o 2027-01-01'), '2027-03-15');
  assert.equal(primeraFecha('cuando salga la norma'), undefined);
  assert.equal(ciertoHastaTexto({ cierto_hasta: '2027-06-30, o antes si salen nuevas alertas' }), '30 de junio de 2027, o antes si salen nuevas alertas');
  const e = { cierto_hasta: '2027-06-30, o antes si cambia' };
  assert.equal(vencida(e, '2027-06-30'), false, 'el último día todavía es cierto');
  assert.equal(vencida(e, '2027-07-01'), true);
  assert.equal(vencida({ cierto_hasta: 'sin fecha' }, HOY), true, 'sin fecha no hay quién vigile: cuenta como vencida');
});

test('el armado de producción falla si una pieza publicable ya pasó su «cierto_hasta»', () => {
  const publicable = { ...limpia.encabezado, cierto_hasta: '2026-12-19, o antes si cambia' };
  assert.throws(() => verificarVigencia({ archivo: 'x.md', encabezado: publicable }, HOY), /cierto_hasta/);
  assert.doesNotThrow(() => verificarVigencia({ archivo: 'x.md', encabezado: { ...publicable, cierto_hasta: '2026-12-20' } }, HOY));
  // Un borrador no se publica: su fecha vencida no corta el armado.
  assert.doesNotThrow(() => verificarVigencia({ archivo: 'x.md', encabezado: { ...publicable, estado: 'borrador' } }, HOY));
  assert.throws(() => elegir([{ archivo: 'x.md', encabezado: normalizarEncabezado(publicable), html: '<p>x</p>' }], { verBorradores: false, hoy: HOY }), /cierto_hasta/);
});

test('ninguna pieza publicable ha pasado su «cierto_hasta» ni se queda sin fecha', () => {
  for (const p of reales) {
    const e = normalizarEncabezado(p.encabezado);
    assert.ok(primeraFecha(e.cierto_hasta), `${p.archivo}: «cierto_hasta» no trae una fecha AAAA-MM-DD`);
    assert.doesNotThrow(() => verificarVigencia({ archivo: p.archivo, encabezado: e }, HOY));
  }
});

// ---------- Estado, revisión y publicación ----------

test('ejemplo: solo «verificado», «con revisor» y «publicado en www» se arman en producción', () => {
  const base = { revision: 'ninguna' };
  assert.equal(esPublicable({ ...base, estado: 'borrador' }), false);
  assert.equal(esPublicable({ ...base, estado: 'verificado' }), true);
  assert.equal(esPublicable({ estado: 'con revisor', revision: 'abogado', revisor: 'Ana Pérez', revisado: '2027-01-05' }), true);
  assert.equal(esPublicable({ estado: 'publicado en www', revision: 'abogado y contador', revisor: 'Ana Pérez y Luis Ríos', revisado: '2027-01-05' }), true);
  // Lo que pide abogado o contador no sale con solo «verificado»: la regla de Talento es que no se publica sin revisor.
  assert.equal(esPublicable({ estado: 'verificado', revision: 'abogado' }), false);
  assert.match(motivoNoPublicable({ estado: 'verificado', revision: 'abogado' }), /revisor/);
  assert.equal(esPublicable({ estado: 'con revisor', revision: 'abogado' }), false, 'un sello sin nombre ni fecha no vale');
  assert.equal(motivoNoPublicable({ estado: 'verificado', revision: 'ninguna' }), null);
});

test('ejemplo: la plantilla dice el grado de revisión que de verdad tiene la pieza', () => {
  assert.match(grado({ estado: 'verificado', revision: 'ninguna' }).texto, /Sin revisión externa todavía/);
  assert.equal(grado({ estado: 'verificado', revision: 'ninguna' }).externa, false);
  const con = grado({ estado: 'con revisor', revision: 'abogado', revisor: 'Ana Pérez', revisado: '2027-01-05' });
  assert.match(con.texto, /Ana Pérez/);
  assert.match(con.texto, /5 de enero de 2027/);
  assert.equal(con.externa, true);
  assert.doesNotMatch(con.texto, /Sin revisión externa/);
  assert.match(grado({ estado: 'borrador', revision: 'ninguna' }).texto, /Borrador/);
  for (const e of [{ estado: 'verificado', revision: 'ninguna' }, { estado: 'con revisor', revision: 'abogado', revisor: 'A', revisado: '2027-01-05' }]) {
    assert.doesNotMatch(grado(e).texto, /Verificada contra la norma/, 'esa frase es del blog, no de estas guías');
  }
});

test('una pieza sin fuentes no dice que alguien la leyó «contra las fuentes de abajo»: no hay ninguna', () => {
  const sin = grado({ estado: 'verificado', revision: 'ninguna', fuentes: [] });
  assert.match(sin.texto, /Sin revisión externa todavía/);
  assert.doesNotMatch(sin.texto, /fuentes/);
  assert.equal(sin.externa, false);
  const conFuentes = grado({ estado: 'verificado', revision: 'ninguna', fuentes: [{ titulo: 'x', url: 'https://www.gob.pe/x' }] });
  assert.match(conFuentes.texto, /contra las fuentes de abajo/);
});

test('la plantilla de la guía no dice «Verificada contra la norma» ni inventa un sello', () => {
  for (const ruta of ['src/pages/talento/guias/[slug].astro', 'src/pages/talento/guias/[...indice].astro', 'src/components/InvitacionTalento.astro']) {
    assert.doesNotMatch(leer(ruta), /Verificada contra la norma/, ruta);
  }
  assert.match(leer('src/pages/talento/guias/[slug].astro'), /grado\(/, 'el grado sale de grado(), según el estado y la revisión');
});

test('ninguna pieza de verdad pide revisor sin tenerlo y a la vez se publica', () => {
  for (const p of reales) {
    const e = normalizarEncabezado(p.encabezado);
    if (esPublicable(e)) assert.ok(e.revision === 'ninguna' || (e.revisor && e.revisado), `${p.archivo}`);
  }
});

// ---------- El encabezado ----------

test('ejemplo: los campos que faltan y la ruta que no es la dirección armada', () => {
  const e = normalizarEncabezado(limpia.encabezado);
  assert.deepEqual(problemasDeEncabezado(e, 'limpia.md'), []);
  assert.deepEqual(problemasDeEncabezado({ ...e, ruta: '/talento/guias/otra/' }, 'limpia.md'),
    [`«ruta» dice /talento/guias/otra/ y la dirección armada es ${rutaDeSlug('limpia')}`]);
  assert.match(problemasDeEncabezado({ ...e, estado: 'listo' }, 'limpia.md').join(), /estado/);
  assert.match(problemasDeEncabezado({ ...e, revision: 'notario' }, 'limpia.md').join(), /revision/);
  assert.match(problemasDeEncabezado({ ...e, publico: 'negocio' }, 'limpia.md').join(), /blog/);
  assert.match(problemasDeEncabezado({ ...e, titulo: undefined }, 'limpia.md').join(), /titulo/);
  assert.match(problemasDeEncabezado({ ...e, estado: 'con revisor', revision: 'abogado' }, 'limpia.md').join(), /revisor/);
  assert.match(problemasDeEncabezado({ ...e, estado: 'con revisor', revision: 'ninguna' }, 'limpia.md').join(), /ninguna/);
});

test('cada pieza trae su encabezado completo y su «ruta» es la dirección armada con su nombre de archivo', () => {
  assert.ok(reales.length > 0, 'no hay piezas en src/talento/guias/');
  for (const p of reales) {
    assert.deepEqual(problemasDeEncabezado(normalizarEncabezado(p.encabezado), p.archivo), [], p.archivo);
  }
});

test('el título no lleva cifras y la descripción cabe en lo que muestra Google', () => {
  for (const p of reales) {
    assert.ok(p.encabezado.titulo && !/\d/.test(p.encabezado.titulo), `${p.archivo}: el título debe sobrevivir a un cambio de cifra`);
    assert.ok(p.encabezado.descripcion.length <= 165, `${p.archivo}: la descripción tiene ${p.encabezado.descripcion.length} letras`);
  }
});

// ---------- El cuerpo ----------

test('ejemplo: el cuerpo sale limpio de la pieza «con trampas»', async () => {
  const html = await armar(fixture('con-trampas.md'));
  assert.doesNotMatch(html, /<h1/, 'el título lo pone la página');
  assert.doesNotMatch(html, /Para quien revisa|Un subtítulo de quien revisa|También se va/);
  assert.doesNotMatch(html, /<!--/, 'ningún comentario HTML');
  assert.doesNotMatch(html.replace(MARCA_INVITACION, ''), /invitacion/i, 'la invitación se resuelve en la página, no queda su rastro');
  assert.match(html, /<span data-dato="rmv">S\/ 1,130<\/span>/, 'la clave resuelta deja el texto y la marca data-dato');
  assert.doesNotMatch(html, /\{dato=rmv\}/);
  // Lo que el plugin no puede resolver queda a la vista, para que la prueba y el armado lo atrapen.
  assert.deepEqual(problemasDeCuerpo(html).sort(), ['«[POR CONFIRMAR]» a la vista', '«{dato=» sin resolver'].sort());
});

test('ejemplo: el cuerpo de la pieza limpia, tal cual debe quedar', async () => {
  const html = limpia.html;
  assert.deepEqual(problemasDeCuerpo(html.replace(MARCA_INVITACION, '')), []);
  assert.doesNotMatch(html, /<h1|Para quien revisa|<!--|POR CONFIRMAR|\{dato=/);
  assert.match(html, /<div class="talento-aviso"[^>]*>Sin revisión externa todavía\.<\/div>/, 'la línea se vuelve un aviso con estilo');
  assert.equal((html.match(/data-marca-invitacion-talento/g) ?? []).length, 1, 'una sola invitación aunque haya dos comentarios');
  assert.deepEqual(clavesUsadas(html), ['rmv']);
  assert.deepEqual([...textosPorClave(html)], [['rmv', new Set(['S/ 1,130'])]]);
});

test('la línea «Sin revisión externa todavía» solo sale en una pieza que de verdad no tiene revisión externa', async () => {
  const con = (revision) => fixture('limpia.md').replace('revision: ninguna', `revision: ${revision}`);
  assert.match(await armar(con('ninguna')), /Sin revisión externa todavía/);
  assert.doesNotMatch(await armar(con('abogado')), /Sin revisión externa todavía/, 'una pieza revisada no lo dice: lo dice su sello');
});

test('el plugin del cuerpo no toca los artículos del blog ni el markdown sin encabezado de Talento', async () => {
  const procesador = await (await import('../astro.config.mjs')).default.markdown.processor.createRenderer({ syntaxHighlight: false });
  const md = '# Un título\n\n<!-- un comentario -->\n\n[S/ 1]{dato=x}\n\n## Para quien revisa\n\nTexto.\n';
  const articulo = (await procesador.render(md, { frontmatter: { titulo: 'x' } })).code;
  assert.match(articulo, /<h1/);
  assert.match(articulo, /<!-- un comentario -->/);
  assert.match(articulo, /\{dato=x\}/);
  assert.match(articulo, /Para quien revisa/);
  const sin = (await procesador.render(md)).code;
  assert.match(sin, /<h1/, 'sin encabezado tampoco se transforma');
});

test('un enlace a un destino que todavía no existe sale como texto, sin enlace', async () => {
  const html = limpia.html;
  assert.match(html, /Una herramienta que aún no existe/);
  assert.doesNotMatch(html, /href="\/talento\/herramientas\/pida-su-certificado-de-trabajo\/"/);
  assert.match(html, /href="\.\.\/vecina\/"/, 'un enlace a una pieza queda como está');
});

test('el cuerpo armado de cada pieza de verdad no deja trampas', () => {
  for (const p of reales) {
    assert.deepEqual(problemasDeCuerpo(p.html.replace(MARCA_INVITACION, '')), [], p.archivo);
    assert.doesNotMatch(p.html, /<h1/, `${p.archivo}: dos títulos`);
    assert.doesNotMatch(p.html, /<!--/, p.archivo);
    assert.doesNotMatch(p.html, /Para quien revisa/, p.archivo);
    assert.ok((p.html.match(/data-marca-invitacion-talento/g) ?? []).length <= 1, `${p.archivo}: más de una invitación`);
  }
});

test('cada pieza tiene lectura, un solo h2 por tema y no pasa de un largo de lectura razonable', () => {
  for (const p of reales) {
    const minutos = minutosDeLectura(p.html);
    assert.ok(minutos >= 1 && minutos <= 15, `${p.archivo}: ${minutos} min`);
    assert.ok((p.html.match(/<h2[\s>]/g) ?? []).length >= 2, `${p.archivo}: el índice «En esta página» necesita al menos dos subtítulos`);
  }
});

// ---------- Las claves de los datos ----------

test('ejemplo: cada clave usada está declarada y cada declarada está usada', () => {
  const declaradas = (e) => (e.datos ?? []).map((d) => d.clave).sort();
  assert.deepEqual(clavesUsadas(limpia.html), declaradas(limpia.encabezado), 'la pieza limpia cumple');
  // La pieza con trampas declara jornada_maxima y no la usa bien («8 horas{dato=…}» sin corchetes), y usa «rmv».
  assert.deepEqual(declaradas(trampas.encabezado), ['jornada_maxima', 'rmv']);
  assert.deepEqual(clavesUsadas(trampas.html), ['rmv']);
});

test('cada clave de dato usada en una pieza está declarada, y cada declarada está usada', () => {
  for (const p of reales) {
    const declaradas = (p.encabezado.datos ?? []).map((d) => d.clave).sort();
    assert.deepEqual(clavesUsadas(p.html), declaradas, p.archivo);
  }
});

test('un mismo hecho (misma clave) se lee igual en todas las piezas', () => {
  const visto = new Map();
  for (const p of [...reales]) {
    for (const [clave, textos] of textosPorClave(p.html)) {
      for (const t of textos) {
        const antes = visto.get(clave);
        if (antes) assert.equal(frase(t), frase(antes.texto), `«${clave}» dice «${t}» en ${p.archivo} y «${antes.texto}» en ${antes.archivo}`);
        else visto.set(clave, { texto: t, archivo: p.archivo });
      }
    }
  }
});

test('ejemplo: dos piezas que dicen distinto un mismo hecho se atrapan', () => {
  const a = '<p><span data-dato="rmv">S/ 1,130</span></p>';
  const b = '<p><span data-dato="rmv">S/ 1,025</span></p>';
  const visibles = (...htmls) => [...new Set(htmls.flatMap((h) => [...(textosPorClave(h).get('rmv') ?? [])].map(frase)))];
  assert.equal(visibles(a, a).length, 1);
  assert.equal(visibles(a, b).length, 2);
});

// ---------- Una consulta, una página ----------

test('ejemplo: una frase repetida entre piezas o con un artículo se atrapa', () => {
  const piezas = [
    { archivo: 'a.md', encabezado: { busca: ['Cómo pedir trabajo por WhatsApp', 'mensaje para pedir trabajo'] } },
    { archivo: 'b.md', encabezado: { busca: ['como pedir trabajo por whatsapp'] } },
  ];
  assert.equal(choquesDeConsulta(piezas, []).length, 1, 'la misma frase en dos piezas, sin importar tildes ni mayúsculas');
  assert.equal(choquesDeConsulta([piezas[0]], [{ ruta: '/blog/x/', titulo: 'Mensaje para pedir trabajo: lo que escribe un dueño' }]).length, 1, 'una frase dentro del título de un artículo');
  assert.equal(choquesDeConsulta([piezas[0]], [{ ruta: '/blog/x/', titulo: 'Sueldo mínimo' }]).length, 0);
  assert.equal(frase('¿Cómo   pedir trabajo?'), 'como pedir trabajo');
});

test('ninguna frase de «busca» se repite entre piezas ni con un artículo del blog', () => {
  const choques = choquesDeConsulta(reales, articulos());
  assert.deepEqual(choques, []);
  for (const p of reales) assert.ok(Array.isArray(p.encabezado.busca) && p.encabezado.busca.length > 0, `${p.archivo}: «busca» vacía`);
});

// ---------- Enlaces internos ----------

const RUTAS_FIJAS = () => {
  const paginas = readdirSync(new URL('../src/pages/', import.meta.url), { recursive: true })
    .filter((n) => n.endsWith('.astro') && !n.includes('['))
    .map((n) => ('/' + n.replace(/\.astro$/, '').replace(/(^|\/)index$/, '') + '/').replace(/\/+/g, '/'));
  const herramientas = [...leer('src/datos/herramientas.ts').matchAll(/href: '(\/herramientas\/[^']+)'/g)].map((m) => m[1]);
  return new Set([...paginas, ...herramientas, ...articulos().map((a) => a.ruta)]);
};

test('ejemplo: los enlaces internos de un cuerpo, resueltos contra la ruta de la pieza', () => {
  const html = '<a href="../vecina/">a</a><a href="/talento/guias/otra/">b</a><a href="https://www.coddvisor.com/blog/sueldo-minimo/">c</a>'
    + '<a href="https://elperuano.pe/x">d</a><a href="#paso-1">e</a><a href="mailto:equipo@coddvisor.com">f</a><a href="/blog/x/#fin">g</a>';
  assert.deepEqual(enlacesInternos(html, '/talento/guias/esta/'),
    ['/talento/guias/vecina/', '/talento/guias/otra/', '/blog/sueldo-minimo/', '/blog/x/']);
  assert.equal(destinoConocido('/talento/guias/a/', { rutas: new Set(['/talento/guias/a/']), pendientes: [] }), true);
  assert.equal(destinoConocido('/talento/guias/b/', { rutas: new Set(), pendientes: ['/talento/guias/b/'] }), true);
  assert.equal(destinoConocido('/talento/guias/c/', { rutas: new Set(), pendientes: [] }), false);
});

test('cada enlace interno de cada pieza llega a una pieza, a una página que existe o a un destino de la lista de pendientes', async () => {
  const rutas = RUTAS_FIJAS();
  for (const p of reales) rutas.add(rutaDeSlug(p.archivo.replace(/\.md$/, '')));
  rutas.add('/talento/guias/');
  // Los enlaces se leen del texto armado SIN quitar los destinos pendientes: el plugin los deja como texto.
  for (const p of reales) {
    const crudo = enlacesDelMarkdown(separar(p.texto).cuerpo, rutaDeSlug(p.archivo.replace(/\.md$/, '')));
    for (const destino of crudo) {
      assert.ok(destinoConocido(destino, { rutas, pendientes: destinosPendientes }), `${p.archivo} enlaza a ${destino}, que no existe ni está en la lista de pendientes`);
    }
  }
});

test('la lista de destinos pendientes no guarda lo que ya existe', () => {
  const rutas = RUTAS_FIJAS();
  for (const p of reales) rutas.add(rutaDeSlug(p.archivo.replace(/\.md$/, '')));
  for (const d of destinosPendientes) {
    assert.match(d, /^\/[a-z0-9/-]+\/$/, d);
    assert.ok(!rutas.has(d), `${d} ya existe: sáquelo de src/datos/talento-pendientes.ts`);
  }
  assert.equal(new Set(destinosPendientes).size, destinosPendientes.length, 'hay un destino repetido');
});

const deArchivo = (archivo, estado, html = '<p>x</p>') => ({ archivo, encabezado: { ...normalizarEncabezado(limpia.encabezado), estado }, html });

test('una pieza que se publica solo enlaza a piezas que también se publican', () => {
  const a = deArchivo('a.md', 'verificado', '<a href="/talento/guias/b/">b</a> <a href="/talento/guias/">todas</a> <a href="/blog/sueldo-minimo/">c</a>');
  assert.throws(() => elegir([a, deArchivo('b.md', 'borrador')], { verBorradores: false, hoy: HOY }), /enlaza a \/talento\/guias\/b\//);
  assert.doesNotThrow(() => elegir([a, deArchivo('b.md', 'verificado')], { verBorradores: false, hoy: HOY }));
});

// ---------- Elegir qué se arma ----------

test('ejemplo: un borrador no se arma; con la vista previa sí, y no entra al mapa', () => {
  const cuenta = (r) => [r.armadas.length, r.publicables.length, r.indiceEnMapa];
  assert.deepEqual(cuenta(elegir([deArchivo('a.md', 'borrador')], { verBorradores: false, hoy: HOY })), [0, 0, false], 'ni índice ni páginas');
  assert.deepEqual(cuenta(elegir([deArchivo('a.md', 'borrador')], { verBorradores: true, hoy: HOY })), [1, 0, false], 'se arma, pero el mapa no lo ve');
  assert.deepEqual(cuenta(elegir([deArchivo('a.md', 'verificado')], { verBorradores: false, hoy: HOY })), [1, 1, true]);
  // Con la vista previa y una pieza publicable junto a un borrador, el índice lista un borrador: va con «noindex», fuera del mapa.
  assert.deepEqual(cuenta(elegir([deArchivo('a.md', 'verificado'), deArchivo('b.md', 'borrador')], { verBorradores: true, hoy: HOY })), [2, 1, false]);
  assert.equal(elegir([deArchivo('a.md', 'verificado')], { verBorradores: true, hoy: HOY }).armadas[0].ruta, '/talento/guias/a/');
});

// ---------- La bandera de Talento ----------

test('src/datos/talento.ts es solo la bandera, y está apagada', () => {
  assert.deepEqual(talento, { abierto: false, href: 'https://talento.coddvisor.com/' });
  assert.equal(leer('src/datos/talento.ts').trim(), "export const talento = { abierto: false, href: 'https://talento.coddvisor.com/' }");
});

test('el pie dice «En desarrollo» con la bandera apagada y es un enlace con ?de=sitio con la bandera prendida', () => {
  const apagada = entradaDelPie({ abierto: false, href: 'https://talento.coddvisor.com/' });
  assert.deepEqual(apagada, { texto: 'Talento', enDesarrollo: true });
  assert.ok(!('href' in apagada));
  const prendida = entradaDelPie({ abierto: true, href: 'https://talento.coddvisor.com/' });
  // Con la marca del pie, el menú y la portada: una sola, `sitio` (sin ella, la visita se contaría como otro sitio).
  assert.deepEqual(prendida, { texto: 'Coddvisor Talento', href: 'https://talento.coddvisor.com/?de=sitio' });
  // El pie de verdad usa esa función con la bandera de verdad.
  const nav = leer('src/datos/navegacion.ts');
  assert.match(nav, /entradaDelPie\(talento\)/);
  assert.doesNotMatch(nav, /texto: 'Talento'/, 'la entrada de Talento no se escribe a mano en la lista del pie');
});

test('la invitación no se pinta con la bandera apagada y aparece una vez, con ?de=herramienta, con la prendida', () => {
  assert.equal(invitacion({ abierto: false, href: 'https://talento.coddvisor.com/' }), null);
  const abierta = invitacion({ abierto: true, href: 'https://talento.coddvisor.com/' });
  assert.equal(abierta.href, 'https://talento.coddvisor.com/?de=herramienta');
  assert.match(abierta.texto, /Coddvisor Talento/);
  assert.equal(invitacion({ abierto: true, href: 'https://talento.coddvisor.com/' }, 'articulo').href, 'https://talento.coddvisor.com/?de=articulo');
  // El componente no tiene texto propio: lo toma de invitacion() y de src/datos/talento-guias.ts.
  const componente = leer('src/components/InvitacionTalento.astro');
  assert.match(componente, /invitacion\(talento/);
  assert.doesNotMatch(componente, /Coddvisor Talento|talento\.coddvisor\.com/, 'el texto y la dirección viven en un solo lugar');
  assert.match(componente, /\{inv && /, 'sin invitación no pinta nada');
  assert.ok(rotulos.invitacion.texto.length > 0);
});

test('las marcas ?de= del sitio son tres, una por lugar, y la guía nunca sale con la de las herramientas', () => {
  assert.deepEqual(marcas, { herramienta: 'herramienta', articulo: 'articulo', sitio: 'sitio' });
  assert.equal(rotulos.invitacion.de, marcas.herramienta, 'la invitación sin marca es la de las herramientas');
  const pagina = leer('src/pages/talento/guias/[slug].astro');
  const usos = [...pagina.matchAll(/<InvitacionTalento\b[^>]*\/>/g)].map((m) => m[0]);
  assert.ok(usos.length > 0, 'la guía usa la invitación');
  for (const u of usos) assert.match(u, /de=\{marcas\.articulo\}/, `la guía pasa ?de=articulo: ${u}`);
  assert.doesNotMatch(pagina, /de=["']herramienta|marcas\.herramienta/, 'la guía nunca dice herramienta');
  const prendida = { abierto: true, href: 'https://talento.coddvisor.com/' };
  assert.equal(invitacion(prendida, marcas.articulo).href, 'https://talento.coddvisor.com/?de=articulo');
  assert.doesNotMatch(invitacion(prendida, marcas.articulo).href, /herramienta/);
});

test('el cierre del dueño no se pinta con la bandera apagada; prendida, lleva a /avisos/nuevo?de=herramienta', () => {
  assert.equal(invitacionPublicar({ abierto: false, href: 'https://talento.coddvisor.com/' }), null);
  const p = invitacionPublicar({ abierto: true, href: 'https://talento.coddvisor.com/' });
  assert.equal(p.href, 'https://talento.coddvisor.com/avisos/nuevo?de=herramienta');
  assert.match(p.texto, /Coddvisor Talento/);
  assert.match(p.texto, /no le cuesta nada/i);
  assert.doesNotMatch(`${p.texto} ${p.enlace}`, /gratis|Postule/i, 'le habla al dueño, sin «gratis»');
  const componente = leer('src/components/InvitacionPublicar.astro');
  assert.match(componente, /invitacionPublicar\(talento\)/);
  assert.doesNotMatch(componente.replace(/^\/\/.*$/gm, ''), /Coddvisor Talento|talento\.coddvisor\.com|avisos\/nuevo/, 'el texto y la dirección viven en un solo lugar');
  assert.match(componente, /\{inv && /, 'sin bandera no pinta nada');
});

// ---------- La página armada ----------

const sinDist = !existsSync(join(DIST, 'sitemap.xml')) && 'sin dist/: corra npm run build';
const paginasHtml = (carpeta, base = '') => (existsSync(carpeta) ? readdirSync(carpeta, { withFileTypes: true }) : []).flatMap((e) =>
  e.isDirectory() ? paginasHtml(join(carpeta, e.name), base + e.name + '/') : e.name.endsWith('.html') ? [base + e.name] : []);

// /talento/ (la página del sitio con las herramientas y las guías, src/pages/talento/index.astro) sí existe desde la
// fase 0 del plan de tráfico (22-dic-2026): lo que no puede salir con puros borradores es /talento/guias/.
test('el armado normal (producción) no trae nada de /talento/guias/ si ninguna pieza se puede publicar', { skip: sinDist }, () => {
  const hayPublicables = reales.some((p) => esPublicable(normalizarEncabezado(p.encabezado)));
  if (hayPublicables) return; // con piezas publicables sí habrá páginas: lo prueba la vista previa y elegir()
  assert.equal(existsSync(join(DIST, 'talento', 'guias')), false, 'dist/talento/guias/ existe con puros borradores');
  assert.deepEqual(paginasHtml(join(DIST, 'talento')), ['index.html'], 'bajo /talento/ solo está su página');
  const mapa = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
  assert.doesNotMatch(mapa, /\/talento\/guias\//);
  assert.match(mapa, /<loc>https:\/\/www\.coddvisor\.com\/talento\/<\/loc>/, '/talento/ entra al mapa');
  for (const p of reales) assert.doesNotMatch(mapa, new RegExp(p.archivo.replace(/\.md$/, '')));
});

test('con la bandera apagada, ninguna página armada enlaza a Talento ni lo invita; el pie dice «En desarrollo»', { skip: sinDist }, () => {
  for (const archivo of paginasHtml(DIST)) {
    const html = readFileSync(join(DIST, archivo), 'utf8');
    assert.doesNotMatch(html, /talento\.coddvisor\.com/, archivo);
    // Se mira lo pintado (la etiqueta y las frases), no el nombre de la clase: una página que usa el
    // componente (hoy, «Aviso a un familiar antes de ir») lleva su CSS en el <style> aunque no pinte nada.
    assert.doesNotMatch(html, /data-marca-invitacion-talento|<aside\b[^>]*\btalento-invitacion/, archivo);
    assert.ok(!html.includes(rotulos.invitacion.texto) && !html.includes(rotulos.invitacion.enlace), `${archivo}: trae la frase de la invitación`);
  }
  const portada = readFileSync(join(DIST, 'index.html'), 'utf8');
  assert.match(portada, /Talento <span class="menu-etq">En desarrollo<\/span>/);
});

test('con TALENTO_VER_BORRADORES=1 se arman todas las guías: un borrador lleva su franja y «noindex» y no entra al mapa', { skip: sinDist, timeout: 240000 }, () => {
  const salida = mkdtempSync(join(tmpdir(), 'talento-vista-'));
  try {
    const r = spawnSync(process.execPath, [join(SITIO, 'node_modules/astro/bin/astro.mjs'), 'build', '--outDir', salida],
      { cwd: SITIO, env: { ...process.env, TALENTO_VER_BORRADORES: '1' }, encoding: 'utf8' });
    assert.equal(r.status, 0, (r.stdout + r.stderr).slice(-1500));
    const guias = paginasHtml(join(salida, 'talento'));
    assert.ok(guias.includes('guias/index.html'), 'falta el índice');
    for (const p of reales) {
      const slug = p.archivo.replace(/\.md$/, '');
      assert.ok(guias.includes(`guias/${slug}/index.html`), `falta la página de ${slug}`);
      const html = readFileSync(join(salida, 'talento', 'guias', slug, 'index.html'), 'utf8');
      // «ruta» del encabezado = dirección armada = canonical.
      assert.match(html, new RegExp(`<link rel="canonical" href="https://www\\.coddvisor\\.com${p.encabezado.ruta}">`));
      // Según su estado: lo de un borrador, solo en un borrador.
      const sale = esPublicable(p.encabezado);
      assert.equal(/<meta name="robots" content="noindex, nofollow">/.test(html), !sale, `${slug}: «noindex» solo en un borrador`);
      assert.equal(/Borrador: no publicar/.test(html), !sale, `${slug}: la franja solo en un borrador`);
      assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, `${slug}: un solo h1`);
      assert.doesNotMatch(html, /POR CONFIRMAR|\{dato=|<!--\s*invitacion|Para quien revisa|Verificada contra la norma/, slug);
      assert.doesNotMatch(html, /data-marca-invitacion-talento|talento\.coddvisor\.com/, `${slug}: con la bandera apagada no hay invitación`);
      assert.match(html, /Cierto hasta/);
      assert.match(html, /Sin revisión externa todavía/);
      // Nada que cargue de otro sitio: solo enlaces.
      assert.doesNotMatch(html, /<(script|img|iframe|link|source|video|audio)\b[^>]*\b(src|href)="https?:\/\/(?!www\.coddvisor\.com\/)/, `${slug}: carga algo de otro sitio`);
    }
    const indice = readFileSync(join(salida, 'talento', 'guias', 'index.html'), 'utf8');
    // El índice se esconde mientras quede un borrador a la vista.
    const todasSalen = reales.every((p) => esPublicable(p.encabezado));
    assert.equal(/<meta name="robots" content="noindex, nofollow">/.test(indice), !todasSalen, 'índice');
    assert.equal((indice.match(/<h1[\s>]/g) ?? []).length, 1);
    for (const p of reales) assert.match(indice, new RegExp(`href="${p.encabezado.ruta}"`));
    const mapa = readFileSync(join(salida, 'sitemap.xml'), 'utf8');
    for (const p of reales) assert.equal(mapa.includes(`${p.encabezado.ruta}<`), esPublicable(p.encabezado), `${p.archivo}: al mapa entra lo publicado y no un borrador`);
    if (!reales.some((p) => esPublicable(p.encabezado))) assert.doesNotMatch(mapa, /\/talento\/guias\//, 'sin nada publicado, tampoco el índice');
    // /talento/ las lista marcadas «Borrador» en la vista previa.
    const centro = readFileSync(join(salida, 'talento', 'index.html'), 'utf8');
    for (const p of reales) assert.match(centro, new RegExp(`href="${p.encabezado.ruta}"`));
  } finally {
    rmSync(salida, { recursive: true, force: true });
  }
});

test('las tablas de las guías son de frases: ninguna columna sale a la derecha ni en letra de cifras', () => {
  const plantilla = readFileSync(join(SITIO, 'src/pages/talento/guias/[slug].astro'), 'utf8');
  assert.match(plantilla, /\.guia-cuerpo\.art-cuerpo th:not\(:first-child\) \{ text-align:left; \}/);
  assert.match(plantilla, /\.guia-cuerpo\.art-cuerpo td:not\(:first-child\) \{ text-align:left; font-family:inherit; \}/);
});
