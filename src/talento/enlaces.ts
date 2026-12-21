// Lo que la bandera de Talento (src/datos/talento.ts) prende o apaga, como funciones puras: así una prueba
// puede prender la bandera sin tocar el archivo de datos. Las usan src/datos/navegacion.ts (el pie) y
// src/components/InvitacionTalento.astro (la invitación). Los textos viven en src/datos/talento-guias.ts.
import { rotulos } from '../datos/talento-guias.ts';

export type Bandera = { abierto: boolean; href: string };

/** La entrada del pie: texto con la marca «En desarrollo» mientras Talento no abra; un enlace cuando abra. */
export function entradaDelPie(t: Bandera): { texto: string; enDesarrollo: true } | { texto: string; href: string } {
  return t.abierto ? { texto: rotulos.pie.prendida, href: t.href } : { texto: rotulos.pie.apagada, enDesarrollo: true };
}

/** La invitación a Talento: nada mientras la bandera esté apagada; con ella prendida, su texto y su enlace con la marca ?de= de dónde viene la visita. */
export function invitacion(t: Bandera, de: string = rotulos.invitacion.de): { texto: string; enlace: string; href: string } | null {
  if (!t.abierto) return null;
  const url = new URL(t.href);
  url.searchParams.set('de', de);
  return { texto: rotulos.invitacion.texto, enlace: rotulos.invitacion.enlace, href: url.href };
}
