// Destinos que las guías de Talento enlazan y que todavía no se construyen. Mientras estén aquí, el enlace
// sale como texto sin enlace (src/talento/cuerpo.ts) y las pruebas no lo cuentan como roto
// (pruebas/talento-guias.test.mjs). Cuando una página se construya, se saca de esta lista: la prueba falla
// si una dirección de aquí ya existe. /talento/ salió de la lista el 22-dic-2026, al construirse su página
// (src/pages/talento/index.astro). /talento/herramientas/ se queda: las herramientas viven en /herramientas/.
export const destinosPendientes: string[] = [
  '/talento/herramientas/',
  '/talento/herramientas/pida-su-certificado-de-trabajo/',
  '/blog/su-primer-trabajador/',
  '/blog/sueldo-de-su-aviso/',
];
