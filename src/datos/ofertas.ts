// «Compare dos ofertas de trabajo» (/herramientas/compare-dos-ofertas/): lo que puede variar, en UN solo
// lugar. La página lo escribe en su texto y se lo pasa al programa (window.CODDVISOR_OFERTAS); la cuenta
// (public/herramientas/ofertas-cuenta.js) no trae ninguna cifra de aquí escrita a mano. Sin este dato,
// la cuenta no se registra y la pantalla dice «No cargó la cuenta».
//
// La convención de las semanas del mes: un mes tiene 52 ÷ 12 semanas (4.33). Es nuestra, no de una ley:
// se dice en la página, con su nombre, y vive solo aquí. Si cambia, cambia aquí y en nada más.

export const ofertas = {
  /** Las semanas que tiene un mes: `semanas` ÷ `meses` (52 semanas del año entre 12 meses). */
  convencion: { semanas: 52, meses: 12 },
  /** Los minutos de una hora: el viaje se escribe en minutos y se cuenta en horas. */
  minutosPorHora: 60,
  /** Hasta cuántas ofertas se comparan. */
  cuantas: 3,
  /**
   * Lo más que cabe en cada casillero. Más que esto es un error de escritura, no un dato. Los montos van en soles.
   * El aviso de la pantalla dice estas mismas cifras: se arma desde aquí, no las trae escritas.
   * `cifras`: cuántas cifras enteras se leen antes de decir «demasiado grande» sin ni siquiera calcularlo.
   * `decimales`: cuántos decimales se leen en un monto, en los días y en las horas.
   */
  maximo: { dineroMes: 1_000_000, dineroDia: 1_000, diasSemana: 7, horasSemana: 168, minutosDia: 1_440, cifras: 12, decimales: 2 },
  /** Cómo se comparte: nada pasa por nuestro servidor, la persona elige el contacto en WhatsApp. */
  compartir: { abre: 'https://wa.me/?text=', parametro: 'de', alCompartir: 'compartido', alTalento: 'herramienta' },
  /** «Probar con un ejemplo»: las ofertas A y B de la guía de la página. */
  ejemplo: [
    { sueldo: '1500', dias: '6', horas: '48', pasaje: '6', viaje: '90', comida: '8', otros: '' },
    { sueldo: '1300', dias: '5', horas: '40', pasaje: '3', viaje: '30', comida: '', otros: '' },
  ],
} as const;

/** Un valor de la dirección «?de=…»: de dónde viene quien llega o quien se va. */
export function conOrigen(direccion: string, origen: string): string {
  const url = new URL(direccion);
  url.searchParams.set(ofertas.compartir.parametro, origen);
  return url.href;
}

/**
 * La invitación a Talento al final de la página. Con Talento cerrado (`abierto: false`, la decisión 5 de
 * la fundadora) no hay invitación: ni texto, ni enlace. Con Talento abierto, una sola, con `?de=herramienta`.
 * La bandera y la dirección viven en src/datos/talento.ts; aquí solo se leen.
 */
export function invitacionTalento(talento: { abierto: boolean; href: string }) {
  if (!talento.abierto) return null;
  return {
    titulo: 'Busque avisos de su ciudad en Talento.',
    texto: 'No le cuesta nada.',
    enlace: 'Ver avisos de mi ciudad',
    href: conOrigen(talento.href, ofertas.compartir.alTalento),
  };
}
