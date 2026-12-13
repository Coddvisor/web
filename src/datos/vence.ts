// Cuándo un tema con fecha de fin (el `vence` de un artículo, AAAA-MM-DD) ya terminó. Una sola regla
// para todo el sitio: el aviso del artículo (src/pages/blog/[slug].astro), la marca «Terminó» de su
// tarjeta (src/pages/blog/index.astro) y la fecha del mapa del sitio (src/pages/sitemap.xml.ts).
// Se compara con el día en que se arma el sitio: vence el día siguiente a su fecha de fin.

/** El día de hoy, AAAA-MM-DD. */
export const hoyISO = () => new Date().toISOString().slice(0, 10);

/** Si un tema con fecha de fin ya terminó. Sin fecha de fin, nunca termina. */
export const yaVencio = (vence: string | undefined, hoy: string = hoyISO()): boolean => !!vence && hoy > vence;
