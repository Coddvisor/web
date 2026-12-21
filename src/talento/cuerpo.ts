// Cómo se arma el cuerpo de una guía de Talento (src/talento/guias/*.md). La pieza se copia del repositorio
// de Talento tal cual, con cosas que son para quien revisa y no para quien lee; el sitio las quita al armar:
// - el «# título» (el título lo pone la página);
// - desde «## Para quien revisa» hasta el final;
// - los comentarios HTML, salvo «invitacion:talento», que deja una marca (MARCA_INVITACION) donde la
//   página pinta la invitación, si la bandera de Talento está prendida (src/components/InvitacionTalento.astro);
// - la línea «Sin revisión externa todavía.» se vuelve un aviso con estilo, y se quita de una pieza que sí tiene revisión;
// - «[texto]{dato=clave}» queda en «texto» dentro de un <span data-dato="clave">;
// - un enlace a un destino que todavía no existe (src/datos/talento-pendientes.ts) queda como texto, sin enlace.
// Son dos pasos seguidos del procesador de markdown de astro.config.mjs: el primero quita y el segundo
// resuelve lo que queda, así el segundo no toca lo que el primero ya quitó. Solo actúan sobre una pieza con
// encabezado de Talento (un `codigo` que empieza con «TAL-»): los artículos del blog salen como siempre.
import { rotulos, seccion } from '../datos/talento-guias.ts';
import { destinosPendientes } from '../datos/talento-pendientes.ts';
import { rutaInterna } from './rutas.ts';

/** Donde la página pinta la invitación a Talento (o nada). Es un elemento vacío, no un comentario. */
export const MARCA_INVITACION = '<div data-marca-invitacion-talento></div>';

const esDeTalento = (ctx: any): boolean => /^TAL-/.test(String(ctx?.data?.astro?.frontmatter?.codigo ?? ''));
const escapar = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const sinPunto = (t: string) => t.trim().replace(/\.$/, '');

// Se visita en el orden del documento; cada paso es un recorrido aparte.
export const estructuraDeTalento = {
  name: 'talento-estructura',
  heading(nodo: any, ctx: any) {
    if (!esDeTalento(ctx)) return;
    if (nodo.depth === 1) return ctx.removeNode(nodo);
    if (nodo.depth === 2 && /^para quien revisa$/i.test(ctx.textContent(nodo).trim())) {
      const padre = ctx.parent(nodo);
      const desde = ctx.indexOf(nodo);
      for (const hermano of padre.children.slice(desde)) ctx.removeNode(hermano);
    }
  },
  html(nodo: any, ctx: any) {
    if (!esDeTalento(ctx) || !/^\s*<!--[\s\S]*-->\s*$/.test(nodo.value)) return;
    // Solo la primera invitación deja su marca; las demás, y todo otro comentario, se van.
    const invitacion = /^\s*<!--\s*invitacion:talento\b/.test(nodo.value);
    if (invitacion && !ctx.data.talentoInvitacionPuesta) {
      ctx.data.talentoInvitacionPuesta = true;
      return ctx.replaceNode(nodo, { type: 'html', value: MARCA_INVITACION });
    }
    ctx.removeNode(nodo);
  },
  paragraph(nodo: any, ctx: any) {
    if (!esDeTalento(ctx) || sinPunto(ctx.textContent(nodo)) !== sinPunto(rotulos.sinRevision)) return;
    const revision = ctx.data.astro?.frontmatter?.revision;
    if (revision && revision !== 'ninguna') return ctx.removeNode(nodo);
    ctx.replaceNode(nodo, { type: 'html', value: `<div class="talento-aviso" role="note">${escapar(rotulos.sinRevision)}</div>` });
  },
};

const DATO = /\[([^[\]]+)\]\{dato=([a-z][a-z0-9_]*)\}/g;
export const textoDeTalento = {
  name: 'talento-texto',
  text(nodo: any, ctx: any) {
    if (!esDeTalento(ctx)) return;
    const valor: string = nodo.value;
    const partes: any[] = [];
    let desde = 0;
    for (const m of valor.matchAll(DATO)) {
      if (m.index! > desde) partes.push({ type: 'text', value: valor.slice(desde, m.index) });
      partes.push({ type: 'html', value: `<span data-dato="${m[2]}">` }, { type: 'text', value: m[1] }, { type: 'html', value: '</span>' });
      desde = m.index! + m[0].length;
    }
    if (partes.length === 0) return;
    if (desde < valor.length) partes.push({ type: 'text', value: valor.slice(desde) });
    ctx.replaceNode(nodo, partes);
  },
  link(nodo: any, ctx: any) {
    if (!esDeTalento(ctx)) return;
    const destino = rutaInterna(nodo.url, ctx.data.astro?.frontmatter?.ruta ?? seccion.ruta);
    if (!destino || !destinosPendientes.includes(destino)) return;
    ctx.replaceNode(nodo, nodo.children);
  },
};

export const pluginsDeTalento = [estructuraDeTalento, textoDeTalento];
