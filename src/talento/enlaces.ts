// Lo que la bandera de Talento (src/datos/talento.ts) prende o apaga, como funciones puras: así una prueba
// puede prender la bandera sin tocar el archivo de datos. Las usan src/datos/navegacion.ts (el pie) y
// src/components/InvitacionTalento.astro (la invitación) y src/components/InvitacionPublicar.astro (el cierre del
// dueño en «Arme su aviso»). Los textos y las marcas ?de= viven en src/datos/talento-guias.ts.
import { marcas, rotulos } from '../datos/talento-guias.ts';

export type Bandera = { abierto: boolean; href: string };

/** Una dirección de Talento con la marca ?de= de dónde viene la visita. */
function conMarca(direccion: string, de: string): string {
  const url = new URL(direccion);
  url.searchParams.set('de', de);
  return url.href;
}

/** La entrada del pie: texto con la marca «En desarrollo» mientras Talento no abra; cuando abra, un enlace con ?de=sitio. */
export function entradaDelPie(t: Bandera): { texto: string; enDesarrollo: true } | { texto: string; href: string } {
  return t.abierto ? { texto: rotulos.pie.prendida, href: conMarca(t.href, marcas.sitio) } : { texto: rotulos.pie.apagada, enDesarrollo: true };
}

/** La invitación a Talento: nada mientras la bandera esté apagada; con ella prendida, su texto y su enlace con la marca ?de= de dónde viene la visita. */
export function invitacion(t: Bandera, de: string = rotulos.invitacion.de): { texto: string; enlace: string; href: string } | null {
  if (!t.abierto) return null;
  return { texto: rotulos.invitacion.texto, enlace: rotulos.invitacion.enlace, href: conMarca(t.href, de) };
}

/** El cierre del dueño en «Arme su aviso»: nada mientras la bandera esté apagada; prendida, publicar su aviso
    en Talento (/avisos/nuevo) con la marca ?de= de dónde viene. Ningún dato del aviso viaja en la dirección. */
export function invitacionPublicar(t: Bandera, de: string = rotulos.publicar.de): { texto: string; enlace: string; href: string } | null {
  if (!t.abierto) return null;
  return { texto: rotulos.publicar.texto, enlace: rotulos.publicar.enlace, href: conMarca(new URL(rotulos.publicar.ruta, t.href).href, de) };
}
