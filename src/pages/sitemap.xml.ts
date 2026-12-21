// El mapa del sitio para los buscadores (/sitemap.xml). Se arma al publicar, con las mismas fuentes que
// arman las páginas, así que una página nueva entra sola y ninguna se escribe aquí a mano:
// - las páginas fijas y las herramientas: cada archivo .astro de src/pages que usa el molde Base sin
//   `sinIndice` ni `noEncontrada` (las mismas dos propiedades con que Base pide «noindex»). Así quedan
//   fuera /pregunta/, la página de error y lo que todavía no se muestra, como el inventario por talla y
//   color. El panel del equipo (/equipo/) usa su propio molde, que no es Base: tampoco entra;
// - cada artículo de src/articulos (el mismo que arma /blog/<nombre>/);
// - cada rubro de src/datos/rubros.ts;
// - las guías de Talento que se publican y su índice (src/talento/piezas.ts). Un borrador no entra, ni siquiera
//   con TALENTO_VER_BORRADORES=1: esas páginas llevan «noindex». Sin guías publicables no hay nada de /talento/.
// La fecha de cada página (<lastmod>) es la más nueva entre la publicada y la verificada contra la
// norma: la del encabezado del artículo o la de src/datos/herramientas.ts. Si el artículo trae fecha
// de fin (vence) y ya pasó, cuenta también: desde ese día la página muestra el aviso de que terminó, y
// el buscador tiene que volver a leerla (src/datos/vence.ts). Una página sin fecha va sin <lastmod>:
// una fecha inventada (la del día en que se publica el sitio) haría que los buscadores dejen de
// creerle a todas.
// Cada dirección es la misma que su canonical: completa y con barra final.
// pruebas/mapa-del-sitio.test.mjs compara este mapa con las páginas armadas.
import type { APIRoute } from 'astro';
import { herramientas } from '../datos/herramientas';
import { rubros, hrefDeRubro } from '../datos/rubros';
import { ultimoCambio } from '../datos/vence';
import { seccion } from '../datos/talento-guias';
import { cargarPiezas } from '../talento/piezas';

type Entrada = { ruta: string; fecha?: string };

// «./herramientas/cts.astro» → «/herramientas/cts/»; «./index.astro» → «/».
const rutaDe = (archivo: string) =>
  ('/' + archivo.replace(/^\.\//, '').replace(/\.astro$/, '').replace(/(^|\/)index$/, '') + '/').replace(/\/+/g, '/');

// El molde Base con alguna de las propiedades que lo dejan fuera de los buscadores.
const FUERA = /<Base\b[^>]*?\b(sinIndice|noEncontrada)\b/;
const USA_BASE = /<Base\b/;

const fuentes = import.meta.glob('./**/*.astro', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const fijas: Entrada[] = Object.entries(fuentes)
  // Las páginas con [corchetes] se arman con su lista (artículos, rubros y guías de Talento), más abajo.
  .filter(([archivo, fuente]) => !archivo.includes('[') && USA_BASE.test(fuente) && !FUERA.test(fuente))
  .map(([archivo]) => {
    const ruta = rutaDe(archivo);
    const h = herramientas.find((x) => x.href === ruta);
    return { ruta, fecha: h && ultimoCambio(h) };
  });

const md = import.meta.glob('../articulos/*.md', { eager: true }) as Record<string, { frontmatter: Record<string, string> }>;
const articulos: Entrada[] = Object.entries(md).map(([archivo, { frontmatter: a }]) => ({
  ruta: '/blog/' + archivo.split('/').pop()!.replace(/\.md$/, '') + '/',
  fecha: ultimoCambio(a),
}));

const deRubros: Entrada[] = rubros.map((r) => ({ ruta: hrefDeRubro(r) }));

// Las guías de Talento: solo las que se publican, con la fecha en que se redactó o se revisó por última vez.
async function deTalento(): Promise<Entrada[]> {
  const { armadas, indiceEnMapa } = await cargarPiezas();
  const publicadas = armadas.filter((p) => p.publicable).map((p) => ({
    ruta: p.ruta,
    fecha: ultimoCambio({ publicada: p.encabezado.redactado, verificada: p.encabezado.revisado }),
  }));
  return indiceEnMapa ? [{ ruta: seccion.ruta, fecha: publicadas.map((p) => p.fecha).filter(Boolean).sort().pop() }, ...publicadas] : publicadas;
}

const escapar = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async ({ site }) => {
  const entradas = [...fijas, ...articulos, ...deRubros, ...(await deTalento())].sort((x, y) => x.ruta.localeCompare(y.ruta));
  const urls = entradas.map((e) => {
    const loc = escapar(new URL(e.ruta, site).href);
    return e.fecha ? `  <url><loc>${loc}</loc><lastmod>${e.fecha}</lastmod></url>` : `  <url><loc>${loc}</loc></url>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
