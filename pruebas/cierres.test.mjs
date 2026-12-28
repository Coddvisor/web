// Los cierres no presentan como disponible lo que Coddvisor todavía no tiene. El sistema está en
// construcción (así lo dice la portada): un cierre habla en futuro («Estamos construyendo Coddvisor
// para que…») y no dice «En Coddvisor, cada venta…» ni «Coddvisor registra…». Cuando una parte se
// publique, su cierre puede volver al presente y esta prueba se cambia en la misma solicitud.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const PROMESA = /\bEn Coddvisor\b|\bCoddvisor (registra|arma la|arma esta|guarda|lleva|calcula|emite|cobra|descuenta|hace|reúne)|\bPruebe Coddvisor\b\b/;

const textos = () => [
  ...readdirSync('src/articulos').filter((f) => f.endsWith('.md')).map((f) => [
    `src/articulos/${f}`,
    readFileSync(`src/articulos/${f}`, 'utf8').match(/^cierre:.*(?:\n[ \t]+.*)*/m)?.[0] ?? '',
  ]),
  ...readdirSync('src/pages/herramientas').filter((f) => f.endsWith('.astro')).map((f) => [
    `src/pages/herramientas/${f}`,
    (readFileSync(`src/pages/herramientas/${f}`, 'utf8').match(/<CierreFuerte\b[\s\S]*?\/>/g) ?? []).join('\n'),
  ]),
  ['src/pages/blog/index.astro', readFileSync('src/pages/blog/index.astro', 'utf8').match(/<div data-tema="oscuro" class="blog-fin">[\s\S]*?<\/div>/)?.[0] ?? ''],
];

// Lo que puede acompañar al nombre: en construcción, empezando, o lo que sí está publicado hoy.
const ESTADO = /Estamos construyendo|está empezando|para quien busca trabajo|son gratuitas|son gratis/;

test('el cierre que nombra a Coddvisor dice en qué estado está', () => {
  assert.deepEqual(textos().filter(([, t]) => t.includes('Coddvisor') && !ESTADO.test(t)).map(([f]) => f), []);
});

test('ningún cierre presenta como disponible lo que todavía se está construyendo', () => {
  const lista = textos();
  assert.ok(lista.filter(([, t]) => t).length > 50, 'no se encontraron los cierres');
  assert.deepEqual(lista.filter(([, t]) => PROMESA.test(t)).map(([f]) => f), []);
});

test('la prueba reconoce una promesa', () => {
  assert.match('En Coddvisor, cada venta queda en la caja.', PROMESA);
  assert.match('Coddvisor registra la asistencia.', PROMESA);
  assert.match('Pruebe Coddvisor.', PROMESA);
  assert.doesNotMatch('Estamos construyendo Coddvisor para que cada venta quede en la caja.', PROMESA);
});

// Las páginas de producto (/como-funciona/ y cada /rubros/…) cuentan lo que se está construyendo:
// lo dicen cerca del inicio y no vuelven a presentar el sistema como disponible.
const DE_PRODUCTO = [
  'src/pages/como-funciona.astro', 'src/pages/rubros/[rubro].astro', 'src/datos/rubros.ts', 'src/datos/caminos.ts',
  'src/components/Recorrido.astro', 'src/components/Flujo.astro', 'src/components/Modulos.astro', 'src/components/Conectado.astro',
];
const COMO_SI_YA = /ya funciona|Cada parte del sistema con un día|emite la boleta|Se registra una vez\. Llega|venta se registra una vez y llega|Cada venta (entra|descuenta) |Todo pasa por|usan los mismos datos|Usted ve |\b(Ve|Se registran) (cuánto|de un vistazo|en la venta)|<h3>(Venda|Cuadre la caja|Marque|Pague)/;
// Los comentarios no los lee nadie de fuera. Un comentario de bloque empieza tras un espacio, una llave o
// el inicio de línea: el «/*» de una ruta como '../../articulos/*.md' no lo es.
const sinComentarios = (t) => t.replace(/(?<=^|[\s{])\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/gm, '').replace(/^\s*\/\/.*$/gm, '');

test('las páginas de producto dicen que el sistema todavía no está disponible', async () => {
  const pagina = readFileSync('src/pages/como-funciona.astro', 'utf8');
  assert.match(pagina.match(/<p class="bajada">.*<\/p>/)?.[0] ?? '', /Todavía no está disponible/);
  const { rubros } = await import('../src/datos/rubros.ts');
  assert.ok(rubros.length > 0);
  assert.deepEqual(rubros.filter((r) => !r.bajada.includes('Todavía no está disponible')).map((r) => r.clave), []);
});

test('las páginas de producto no dicen que el sistema ya funciona', () => {
  assert.deepEqual(DE_PRODUCTO.filter((f) => COMO_SI_YA.test(sinComentarios(readFileSync(f, 'utf8')))), []);
  assert.match('<p class="rotulo">Lo que ya funciona</p>', COMO_SI_YA);
  assert.match('La caja cobra y emite la boleta electrónica.', COMO_SI_YA);
  assert.match(sinComentarios("glob('../../articulos/*.md')\n<p>Lo que ya funciona</p>\n<style>/* aire */</style>"), COMO_SI_YA);
  assert.doesNotMatch('Verá cuánto hay y se registrará una vez.', COMO_SI_YA);
});
