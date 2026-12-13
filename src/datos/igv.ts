// Las tasas del IGV por año: UN solo lugar.
// La calculadora del IGV las lee de aquí, tanto el texto de su página como la cuenta del navegador: la
// página escribe sus frases con estas cifras al armarse y se las pasa a igv-cuenta.js con define:vars
// (window.CODDVISOR_TASAS_IGV). Cuando cambie la norma, se cambia esta tabla y nada más.
//
// Tasas en centésimas de punto (18 % = 1800), para que la cuenta sea de números enteros. Son las
// que ya decía la guía, comparadas contra la norma el 29-nov-2026 (src/datos/herramientas.ts, «verificada»):
// - General: 18 % en total. Desde 2026 se reparte entre el IGV y el Impuesto de Promoción Municipal,
//   y el reparto cambia cada año (Ley 32387): 2026, 15.5 % + 2.5 %; 2027, 15 % + 3 %; 2028,
//   14.5 % + 3.5 %; 2029, 14 % + 4 %.
// - Tasa especial de restaurantes, hoteles y alojamientos turísticos mype (Ley 31556, modificada por la
//   Ley 32219): 2026, 10.5 % (8 % + 2.5 %); 2027, 15 % (12 % + 3 %). Termina el 31-dic-2027: desde
//   2028 se paga la general. Un año sin `especial` es un año sin tasa especial.
// Un año que no está en la tabla no se adivina: la cuenta usa el último y la página avisa.

export type Reparto = {
  /** El IGV propiamente dicho, en centésimas de punto. */
  igv: number;
  /** El Impuesto de Promoción Municipal, en centésimas de punto. */
  ipm: number;
};

export type TasasDelAnio = {
  general: Reparto;
  /** La tasa especial de restaurantes, hoteles y alojamientos turísticos mype, si ese año existe. */
  especial?: Reparto;
};

export const tasasIgv: Record<number, TasasDelAnio> = {
  2026: { general: { igv: 1550, ipm: 250 }, especial: { igv: 800, ipm: 250 } },
  2027: { general: { igv: 1500, ipm: 300 }, especial: { igv: 1200, ipm: 300 } },
  2028: { general: { igv: 1450, ipm: 350 } },
  2029: { general: { igv: 1400, ipm: 400 } },
};

// ---------- Las frases de la página, escritas con la tabla ----------
// La página las arma al publicarse, con el año en que se publica. Cada frase nombra su año, así que
// sigue siendo cierta cuando el año cambia y nadie volvió a publicar.

const anios = (): number[] => Object.keys(tasasIgv).map(Number).sort((a, b) => a - b);

/** El primer y el último año de la tabla. */
export const primerAnio = (): number => anios()[0];
export const ultimoAnio = (): number => anios()[anios().length - 1];

/** El último año con tasa especial: el 31 de diciembre de ese año termina. */
export const finEspecial = (): number | null => {
  const con = anios().filter((a) => tasasIgv[a].especial);
  return con.length ? con[con.length - 1] : null;
};

/** 1550 → «15.5 %». La misma regla que I.pct de igv-cuenta.js (lo revisa pruebas/igv.test.mjs). */
export const pct = (p: number): string => String(p / 100).replace(/\.0+$/, '') + ' %';

/** Entre cuánto se divide un precio con IGV: 1050 → «1.105». La misma regla que I.divisor. */
export const divisor = (p: number): string => String(1 + p / 10000).replace(/0+$/, '').replace(/\.$/, '');

/** 5000 → «S/ 50»; 4525 → «S/ 45.25». Solo para los ejemplos cortos de la guía (sin miles). */
const solesCortos = (c: number): string => 'S/ ' + (c % 100 ? (c / 100).toFixed(2) : String(c / 100));

/** Los años de la tabla desde `desde`. Si `desde` ya pasó el último, el último: la página no se queda
    sin cifras, y la calculadora avisa que el año no está en la tabla. */
const aniosDesde = (desde: number): number[] => anios().filter((a) => a >= Math.min(desde, ultimoAnio()));

/** El reparto del 18 % por año, desde `desde`: «en 2026, 15.5 % de IGV y 2.5 % municipal; en 2027,
    15 % y 3 %; …». `cuantos` corta la lista. */
export function repartoPorAnio(desde: number, cuantos = Infinity): string {
  const partes = aniosDesde(desde).slice(0, cuantos).map((a, i) => {
    const { igv, ipm } = tasasIgv[a].general;
    return i === 0 ? `en ${a}, ${pct(igv)} de IGV y ${pct(ipm)} municipal` : `en ${a}, ${pct(igv)} y ${pct(ipm)}`;
  });
  return partes.length > 1 ? partes.slice(0, -1).join('; ') + '; y ' + partes[partes.length - 1] : partes.join('');
}

/** Lo que el IGV general dice en el sistema de una tienda, desde `desde`: «15.5 % o 15 %». */
export function igvPorAnio(desde: number, cuantos = 2): string {
  const partes = aniosDesde(desde).slice(0, cuantos).map((a) => pct(tasasIgv[a].general.igv));
  return partes.length > 1 ? partes.slice(0, -1).join(', ') + ' o ' + partes[partes.length - 1] : partes.join('');
}

export type Especial = {
  anio: number;
  /** «10.5 %», «8 %», «2.5 %». */
  total: string;
  igv: string;
  ipm: string;
  /** Un menú de S/ 50 con esa tasa: la cuenta escrita como en la guía. */
  menu: { precio: string; divisor: string; base: string; impuesto: string };
};

/** Precio con IGV → valor de venta e impuesto, en céntimos, redondeando una sola vez, como I.cuenta
    de igv-cuenta.js (pruebas/igv.test.mjs compara las dos en cada precio de S/ 0.01 a S/ 2,000). */
export function sinIgv(precio: number, tasa: number): { base: number; impuesto: number } {
  const base = Math.round(precio * 10000 / (10000 + tasa));
  return { base, impuesto: precio - base };
}

/** La tasa especial de cada año desde `desde`, con el ejemplo del menú. Vacía si ya terminó. */
export function especialesDesde(desde: number, menu = 5000): Especial[] {
  return anios().filter((a) => a >= desde && tasasIgv[a].especial).map((a) => {
    const { igv, ipm } = tasasIgv[a].especial!;
    const { base, impuesto } = sinIgv(menu, igv + ipm);
    return {
      anio: a, total: pct(igv + ipm), igv: pct(igv), ipm: pct(ipm),
      menu: { precio: solesCortos(menu), divisor: divisor(igv + ipm), base: solesCortos(base), impuesto: solesCortos(impuesto) },
    };
  });
}

/** Lo que la guía dice de la tasa especial desde `desde`: «En 2026 es 10.5 % (8 % de IGV + 2.5 %
    municipal); desde el 1 de enero de 2027, 15 % (12 % + 3 %). Termina el 31 de diciembre de 2027:
    desde 2028, se paga la tasa general de 18 %.» */
export function fraseEspecial(desde: number): string {
  const tramos = especialesDesde(desde).map((e, i) => i === 0
    ? `En ${e.anio} es ${e.total} (${e.igv} de IGV + ${e.ipm} municipal)`
    : `desde el 1 de enero de ${e.anio}, ${e.total} (${e.igv} + ${e.ipm})`);
  const fin = finEspecial();
  const cierre = fin === null ? '' : `${tramos.length ? 'Termina' : 'Terminó'} el 31 de diciembre de ${fin}: desde ${fin + 1}, se paga la tasa general de 18 %.`;
  return [tramos.length ? tramos.join('; ') + '.' : '', cierre].filter(Boolean).join(' ');
}

/** El ejemplo del menú de S/ 50, uno por cada año con tasa especial desde `desde`: «En 2026, con
    10.5 %, se divide entre 1.105. Un menú de S/ 50: valor de venta S/ 50 ÷ 1.105 = S/ 45.25, e IGV =
    S/ 4.75.» */
export function ejemplosMenu(desde: number): string[] {
  return especialesDesde(desde).map((e, i) => `${i === 0 ? 'En' : 'Desde el 1 de enero de'} ${e.anio}, con ${e.total}, se divide entre ${e.menu.divisor}. ` +
    `Un menú de ${e.menu.precio}: valor de venta ${e.menu.precio} ÷ ${e.menu.divisor} = ${e.menu.base}, e IGV = ${e.menu.impuesto}.`);
}
