// Cuándo un tema con fecha de fin (el `vence` de un artículo, AAAA-MM-DD) ya terminó. Una sola regla
// para todo el sitio: el aviso del artículo (src/pages/blog/[slug].astro), la marca «Terminó» de su
// tarjeta (src/pages/blog/index.astro) y la fecha del mapa del sitio (src/pages/sitemap.xml.ts).
// Se compara con el día en que se arma el sitio: vence el día siguiente a su fecha de fin.

/**
 * La zona horaria del sitio. El día de hoy es el de aquí, no el de la hora universal: desde las 19:00
 * de Lima la hora universal ya va en el día siguiente, y un sitio armado esa noche diría que un plazo
 * venció cuando todavía se puede cumplir (vence.js, en el navegador, usa el día de quien visita).
 */
export const ZONA = 'America/Lima';

/** El día de hoy en la zona del sitio, AAAA-MM-DD. */
export const hoyISO = (zona: string = ZONA) => new Intl.DateTimeFormat('en-CA', { timeZone: zona }).format(new Date());

/** Si un tema con fecha de fin ya terminó. Sin fecha de fin, nunca termina. */
export const yaVencio = (vence: string | undefined, hoy: string = hoyISO()): boolean => !!vence && hoy > vence;

/**
 * El último día en que cambió una página, AAAA-MM-DD: el más nuevo entre el día en que se publicó,
 * el día en que se verificó contra la norma y, si ya terminó, su fecha de fin (desde ahí la página
 * muestra el aviso de que terminó). Sin ninguna fecha, nada: el mapa del sitio no inventa una.
 */
export function ultimoCambio(
  p: { publicada?: string; verificada?: string; vence?: string },
  hoy: string = hoyISO(),
): string | undefined {
  return [p.publicada, p.verificada, yaVencio(p.vence, hoy) ? p.vence : undefined]
    .filter((f): f is string => !!f)
    .sort()
    .pop();
}
