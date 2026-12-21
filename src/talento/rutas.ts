// De un enlace escrito en una pieza a la dirección interna a la que lleva, o null si es de otro sitio, un ancla,
// un correo o un teléfono. Lo comparten el armado del cuerpo (src/talento/cuerpo.ts) y las reglas (src/talento/reglas.ts).
export const SITIO = 'https://www.coddvisor.com';

export function rutaInterna(href: string, rutaDeLaPieza: string): string | null {
  if (/^(#|mailto:|tel:)/.test(href)) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) && !href.startsWith(SITIO + '/')) return null;
  if (href.startsWith('//')) return null;
  try { return new URL(href, SITIO + rutaDeLaPieza).pathname; } catch { return null; }
}
