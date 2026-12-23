// «¿Me conviene ir hasta allá?» (/herramientas/me-conviene-ir-hasta-alla/): lo que puede variar, en UN solo
// lugar. La página lo escribe en su texto y se lo pasa al programa (window.CODDVISOR_IR); la cuenta
// (public/herramientas/ir-hasta-alla-cuenta.js) no trae ninguna cifra de aquí escrita a mano. Sin este dato,
// la cuenta no se registra y la pantalla dice «No cargó la cuenta».
//
// Las semanas del mes (52 ÷ 12) no se repiten aquí: son las mismas de «Compare dos ofertas de trabajo» y se
// toman de src/datos/ofertas.ts, para que las dos herramientas midan con la misma vara.
// El sueldo mínimo que la página muestra como referencia sale de src/datos/laboral.ts (minimaVigente), no
// de este archivo.

import { ofertas } from './ofertas.ts';

export const irHastaAlla = {
  /** Las semanas que tiene un mes: `semanas` ÷ `meses`. Es la de «Compare dos ofertas». */
  convencion: ofertas.convencion,
  /** Los dos trabajos, con la letra que se ve en la pantalla. El segundo es opcional. */
  trabajos: ['a', 'b'],
  /**
   * Lo más que cabe en cada casillero. Más que esto es un error de escritura, no un dato. Los montos van en soles.
   * `horasDia`: lo más que suman las horas de trabajo y de viaje de un día.
   * `cifras`: cuántas cifras enteras se leen antes de decir «demasiado grande».
   * `decimales`: cuántos decimales se leen en un monto, en los días y en las horas.
   */
  maximo: { sueldo: 1_000_000, pasaje: 1_000, diasSemana: 7, horasDia: 24, cifras: 12, decimales: 2 },
  /** Cómo se comparte: nada pasa por nuestro servidor, la persona elige el contacto en WhatsApp. */
  compartir: { abre: 'https://wa.me/?text=', parametro: 'de', alCompartir: 'compartido' },
  /** «Probar con un ejemplo»: los dos trabajos de la guía de la página. */
  ejemplo: [
    { sueldo: '1400', pasaje: '8', dias: '6', horas: '8', viaje: '3' },
    { sueldo: '1250', pasaje: '0', dias: '6', horas: '8', viaje: '0.5' },
  ],
} as const;

/** La dirección de la herramienta con «?de=…»: de dónde viene quien llega. */
export function conOrigen(direccion: string, origen: string): string {
  const url = new URL(direccion);
  url.searchParams.set(irHastaAlla.compartir.parametro, origen);
  return url.href;
}
