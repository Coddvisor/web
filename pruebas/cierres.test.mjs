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
