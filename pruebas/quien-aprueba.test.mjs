// Quién aprueba (arquitectura/bases/06-antes-de-unir.md de Coddvisor/coddvisor,
// «Quién aprueba»): cualquier administrador del repositorio, también quien abrió
// la solicitud. Desde el 2-dic-2026; antes aprobaba solo el fundador. Las bases
// de Coddvisor/coddvisor valen también aquí (CLAUDE.md).
//
// Esta prueba revisa los documentos del sitio que dicen la regla: si uno vuelve a
// darle a una sola persona lo que ahora aprueba cualquier administrador, falla. Las
// notas con fecha («aprobado por la fundadora el...») son historia y no cuentan.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');

// Los que dicen la regla.
const QUE_DICEN_LA_REGLA = ['CLAUDE.md', 'README.md', 'LEEME.md', '.github/pull_request_template.md'];

// Lo que le daría a una sola persona algo que aprueba cualquier administrador.
// Se lee sin saltos de línea, porque una frase puede partirse entre dos.
const SOLO_DEL_FUNDADOR = [
  /\b(aprueba|aprueban|apruebe|une|unen|maneja|confirma|decide|cambia)\s+(solo\s+)?(el|la)\s+fundadora?\b/i,
  /\baprobaci[oó]n\s+(del|de\s+la)\s+fundadora?\b/i,
  /\bes\s+(del|de\s+la)\s+fundadora?\b/i,
  /\b(el|la)\s+fundadora?\s+(lo|la|los|las)\s+(aprueba|aprueben?|pide|pida|decide|une|una)\b/i,
  /\b(el|la)\s+fundadora?\s+(decida|apruebe|revise)\b/i,
  /\bsin\s+que\s+(él|ella)\s+lo\s+pida\b/i,
  /\brevisad[ao]\s+con\s+(el|la)\s+fundadora?\b/i,
  /\bqu[eé]\s+decide\s+(el|la)\s+fundadora?\b/i,
  /\bapruebas\s+tú\b/i,
];

describe('quién aprueba', () => {
  test('CLAUDE.md dice que aprueba cualquier administrador y manda a «Quién aprueba» de Coddvisor/coddvisor', () => {
    const texto = leer('CLAUDE.md').replace(/\s+/g, ' ');
    assert.match(texto, /aprueba cualquier administrador del repositorio, también quien la abrió/);
    assert.match(texto, /06-antes-de-unir\.md` de Coddvisor\/coddvisor, «Quién aprueba»/);
  });

  for (const ruta of QUE_DICEN_LA_REGLA) {
    test(`${ruta} no le da a una sola persona lo que aprueba cualquier administrador`, () => {
      const texto = leer(ruta).replace(/\s+/g, ' ');
      for (const patron of SOLO_DEL_FUNDADOR) {
        const hallado = texto.match(patron)?.[0] ?? null;
        assert.equal(hallado, null, `${ruta} dice «${hallado}». Desde el 2-dic-2026 lo aprueba un administrador del repositorio (06-antes-de-unir.md de Coddvisor/coddvisor, «Quién aprueba»).`);
      }
    });
  }
});
