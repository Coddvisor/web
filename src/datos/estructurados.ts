// Los datos estructurados (JSON-LD de schema.org) que leen los buscadores: quién es Coddvisor (Organization),
// el sitio (WebSite), dónde está cada página (BreadcrumbList) y, en los artículos del blog y las guías para
// buscar trabajo, de qué se trata la lectura (Article). UN solo lugar.
//
// Cada página los arma con los mismos datos con que se pinta (el título, el resumen y las fechas de su
// encabezado), nunca con un texto copiado: así lo que dicen los datos y lo que ve la persona no se separan.
// src/layouts/Base.astro los escribe en <head>.
//
// Nunca se publica JobPosting en el sitio: un aviso de trabajo solo existe en Coddvisor Talento, y solo
// cuando es real (nunca en una guía, en «Arme su aviso» ni en un ejemplo). `tiposProhibidos` lo hace
// cumplir: estructurados() se niega a escribirlo, y pruebas/estructurados.test.mjs lo revisa en las
// páginas armadas.

/** Cómo se presenta Coddvisor ante los buscadores. */
export const marca = {
  nombre: 'Coddvisor',
  /** El ícono cuadrado del sitio (public/), que sirve de logotipo. */
  logo: '/apple-touch-icon.png',
  descripcion: 'Software de gestión en desarrollo para micro y pequeñas empresas del Perú.',
  idioma: 'es-PE',
  /** Quién firma los artículos y las guías (el mismo autor que muestra la página). */
  autor: 'Equipo Coddvisor',
} as const;

/** Lo que el sitio nunca publica como dato estructurado. */
export const tiposProhibidos: readonly string[] = ['JobPosting'];

type Nodo = Record<string, unknown> & { '@type': string };

const enSitio = (site: URL, ruta: string) => new URL(ruta, site).href;
const idDe = (site: URL, nombre: string) => enSitio(site, `/#${nombre}`);

export function organizacion(site: URL): Nodo {
  return {
    '@type': 'Organization',
    '@id': idDe(site, 'organizacion'),
    name: marca.nombre,
    url: enSitio(site, '/'),
    logo: enSitio(site, marca.logo),
    description: marca.descripcion,
  };
}

export function sitioWeb(site: URL): Nodo {
  return {
    '@type': 'WebSite',
    '@id': idDe(site, 'sitio'),
    name: marca.nombre,
    url: enSitio(site, '/'),
    inLanguage: marca.idioma,
    publisher: { '@id': idDe(site, 'organizacion') },
  };
}

/** Las migas de una página: la portada primero y después cada paso, el último es la página misma. */
export function migas(site: URL, pasos: { nombre: string; ruta: string }[]): Nodo {
  const todos = [{ nombre: marca.nombre, ruta: '/' }, ...pasos];
  return {
    '@type': 'BreadcrumbList',
    itemListElement: todos.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.nombre, item: enSitio(site, p.ruta) })),
  };
}

/** Un artículo o una guía: su título, su resumen, su dirección y sus fechas (AAAA-MM-DD), las de su encabezado. */
export function articulo(site: URL, a: { titulo: string; descripcion: string; ruta: string; publicada: string; modificada?: string }): Nodo {
  return {
    '@type': 'Article',
    headline: a.titulo,
    description: a.descripcion,
    url: enSitio(site, a.ruta),
    mainEntityOfPage: enSitio(site, a.ruta),
    datePublished: a.publicada,
    dateModified: a.modificada ?? a.publicada,
    inLanguage: marca.idioma,
    author: { '@type': 'Organization', name: marca.autor, url: enSitio(site, '/') },
    publisher: { '@id': idDe(site, 'organizacion') },
  };
}

/** El documento JSON-LD de una página. Se niega a escribir un tipo prohibido. */
export function estructurados(site: URL, nodos: Nodo[]): Record<string, unknown> {
  const prohibido = nodos.find((n) => tiposProhibidos.includes(n['@type']));
  if (prohibido) throw new Error(`El sitio no publica ${prohibido['@type']}: un aviso de trabajo solo vive en Coddvisor Talento.`);
  return { '@context': 'https://schema.org', '@graph': nodos };
}

/** El JSON-LD listo para ir dentro de <script type="application/ld+json">: sin «<», para que nada lo cierre antes. */
export function comoTexto(documento: Record<string, unknown>): string {
  return JSON.stringify(documento).replace(/</g, '\\u003c');
}
