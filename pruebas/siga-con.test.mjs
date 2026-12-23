// «Siga con» y el orden del grupo de quien busca trabajo (fase 0 del plan de tráfico hacia Talento, 22-dic-2026).
// Quien llega por Google a una de las seis herramientas de quien busca trabajo la usa y, debajo del resultado,
// encuentra el paso que sigue. El orden vive como dato en src/datos/herramientas.ts (caminoDeLaBusqueda) y no
// en cada página. Lo que esta prueba cuida:
// - cada herramienta del grupo «Buscar trabajo» está en el camino, una sola vez, y enlaza al menos a otra;
// - /herramientas/ ordena el grupo por el momento de la búsqueda, y «Arme su aviso» va primero en el del dueño;
// - cada página lleva «Siga con» debajo de la herramienta, con la invitación a Talento (apagada) dentro y antes
//   de la guía; armada, enlaza dentro de <main> a otra herramienta del grupo.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { herramientas, caminoDeLaBusqueda, herramientasPorGrupo, sigaCon, grupoBuscarTrabajo } from '../src/datos/herramientas.ts';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const delGrupo = herramientas.filter((h) => h.categoria === 'Buscar trabajo').map((h) => h.href);
const paginaDe = (href) => `src/pages${href.replace(/\/$/, '')}.astro`;

test('cada herramienta de quien busca trabajo está en el camino, una sola vez, y nada más', () => {
  const enCamino = caminoDeLaBusqueda.map((p) => p.href);
  assert.deepEqual([...enCamino].sort(), [...delGrupo].sort());
  assert.equal(new Set(enCamino).size, enCamino.length, 'un paso repetido');
});

test('cada herramienta del grupo enlaza al menos a otra del grupo, con su porqué', () => {
  for (const p of caminoDeLaBusqueda) {
    assert.notEqual(p.siga, p.href, `${p.href} se sigue a sí misma`);
    assert.ok(delGrupo.includes(p.siga), `${p.href} sigue con ${p.siga}, que no es del grupo`);
    assert.ok(p.porque.length > 0 && p.porque.length <= 90, `${p.href}: el porqué es una línea corta`);
    const s = sigaCon(p.href);
    assert.equal(s.herramienta.href, p.siga);
  }
  assert.equal(sigaCon('/herramientas/igv/'), null, 'una herramienta del dueño no tiene «Siga con»');
});

test('/herramientas/ ordena el grupo por el momento de la búsqueda y pone «Arme su aviso» primero en el del dueño', () => {
  const grupos = herramientasPorGrupo();
  const busca = grupos.find((g) => g.id === grupoBuscarTrabajo);
  assert.deepEqual(busca.herramientas.map((h) => h.href), [
    '/herramientas/cv-sin-cuenta/',
    '/herramientas/mensaje-para-pedir-trabajo/',
    '/herramientas/revise-una-oferta/',
    '/herramientas/prepare-su-entrevista/',
    '/herramientas/aviso-a-un-familiar/',
    '/herramientas/me-conviene-ir-hasta-alla/',
    '/herramientas/compare-dos-ofertas/',
  ]);
  assert.equal(grupos.find((g) => g.id === 'su-equipo').herramientas[0].href, '/herramientas/arme-su-aviso/');
  // Ninguna herramienta se pierde ni se repite al ordenar.
  assert.equal(grupos.flatMap((g) => g.herramientas).length, herramientas.length);
  // El orden no cambia la lista de la que salen el menú y el pie.
  assert.equal(herramientas[0].href, '/herramientas/cierre-de-caja/');
});

test('/herramientas/ tiene el ancla #buscar-trabajo y un salto a ella arriba, visible también en el teléfono', () => {
  const indice = leer('src/pages/herramientas/index.astro');
  assert.match(indice, /id=\{g\.id\}/, 'cada grupo es un ancla con su id');
  assert.match(indice, /<nav class="blog-temas"[^>]*>[\s\S]*?href=\{'#' \+ g\.id\}/, 'los saltos van arriba');
  // Los saltos no se esconden en el teléfono.
  const estilos = leer('public/estilos.css');
  assert.doesNotMatch(estilos, /\.blog-temas[^{]*\{[^}]*display:\s*none/);
});

test('cada página lleva «Siga con» debajo de la herramienta, con la invitación dentro y antes de la guía', () => {
  for (const href of delGrupo) {
    const fuente = leer(paginaDe(href));
    assert.match(fuente, /import SigaCon from '\.\.\/\.\.\/components\/SigaCon\.astro';/, href);
    assert.match(fuente, /<SigaCon href=\{h\.href\}>\s*<InvitacionTalento \/>\s*<\/SigaCon>/, `${href}: la invitación va dentro de «Siga con»`);
    assert.equal((fuente.match(/<InvitacionTalento\b/g) ?? []).length, 1, `${href}: una sola invitación`);
    assert.equal((fuente.match(/<SigaCon\b/g) ?? []).length, 1, `${href}: un solo «Siga con»`);
    const herramienta = fuente.lastIndexOf('class="her-sec');
    assert.ok(herramienta >= 0 && herramienta < fuente.indexOf('<SigaCon'), `${href}: «Siga con» va después de la herramienta`);
    assert.ok(fuente.indexOf('<SigaCon') < fuente.indexOf('<article class="guia'), `${href}: y antes de la guía`);
  }
});

test('el componente no escribe ni el orden ni sus textos', () => {
  const c = leer('src/components/SigaCon.astro');
  assert.match(c, /sigaCon\(href\)/);
  assert.match(c, /sigaConTextos\.titulo/);
  assert.doesNotMatch(c.replace(/^\/\/.*$/gm, ''), /\/herramientas\/[a-z]|talento\.coddvisor\.com/, 'ninguna dirección escrita a mano');
});

const DIST = new URL('../dist/', import.meta.url);
const armada = (href) => new URL(`.${href}index.html`, DIST);
test('armada: cada página enlaza, dentro de su contenido, a otra herramienta del grupo y a /talento/', { skip: !existsSync(new URL('sitemap.xml', DIST)) && 'sin dist/: corra npm run build' }, () => {
  for (const href of delGrupo) {
    const html = readFileSync(armada(href), 'utf8');
    // Solo <main>: el menú y el pie ya enlazan a todas, y eso no cuenta como «Siga con».
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    const siga = main.slice(main.indexOf('class="siga-con'));
    const otras = delGrupo.filter((o) => o !== href && siga.includes(`href="${o}"`));
    assert.ok(otras.length >= 1, `${href} no enlaza a otra herramienta del grupo en «Siga con»`);
    assert.match(siga, /href="\/talento\/"/, `${href}: «Todo para buscar trabajo» lleva a /talento/`);
    assert.doesNotMatch(html, /talento\.coddvisor\.com/, `${href}: ningún enlace al subdominio con la bandera apagada`);
  }
});
