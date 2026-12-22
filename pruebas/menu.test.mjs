// «Recursos» lista todas las herramientas, y cada una nueva lo alarga. La cabecera se queda pegada arriba:
// si el panel es más alto que la pantalla, lo de abajo no se puede tocar. En la computadora el panel tiene
// tope de altura y se desliza por dentro; en el celular va dentro del menú, que ya se desliza.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { herramientas, herramientasPorGrupo } from '../src/datos/herramientas.ts';

const css = readFileSync(new URL('../public/estilos.css', import.meta.url), 'utf8');
const reglas = [...css.matchAll(/^\s*\.menu-panel\s*\{([^}]*)\}/gm)].map((m) => m[1]);

test('el panel del menú no pasa del alto de la pantalla y se desliza por dentro', () => {
  assert.match(reglas[0], /max-height:\s*calc\(100vh - var\(--cab-h\)[^;]*\)/);
  assert.match(reglas[0], /overflow-y:\s*auto/);
});

// Las mismas herramientas sirven a quien tiene un negocio y a quien busca trabajo, y a este último nunca
// se le dice «gratis».
test('el menú, el pie y /herramientas/ no rotulan como «gratis» las herramientas de quien busca trabajo', () => {
  for (const ruta of ['src/datos/navegacion.ts', 'src/pages/herramientas/index.astro', 'src/pages/404.astro']) {
    const fuente = readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
    assert.doesNotMatch(fuente, /herramientas gratis['<.|]/i, ruta);
  }
});

test('cada herramienta está en un grupo de /herramientas/, y solo en uno', () => {
  const grupos = herramientasPorGrupo();
  const puestas = grupos.flatMap((g) => g.herramientas.map((h) => h.href));
  assert.deepEqual([...puestas].sort(), herramientas.map((h) => h.href).sort());
  assert.equal(grupos.find((g) => g.id === 'su-equipo').herramientas[0].href, '/herramientas/arme-su-aviso/', 'buscar personal va primero');
  assert.ok(grupos.find((g) => g.id === 'buscar-trabajo').herramientas.every((h) => h.categoria === 'Buscar trabajo'));
});

test('en el celular no hay un deslizado dentro de otro', () => {
  const celular = reglas.slice(1).join(' ');
  assert.match(celular, /max-height:\s*none/);
  assert.match(celular, /overflow:\s*visible/);
});
