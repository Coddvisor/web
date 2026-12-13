// Las tasas del IGV por año: UN solo lugar.
// La calculadora del IGV las lee de aquí, tanto el texto de su página como la cuenta del navegador: la
// página escribe sus frases con estas cifras al armarse y se las pasa a igv-cuenta.js con define:vars
// (window.CODDVISOR_TASAS_IGV). Cuando cambie la norma, se cambia esta tabla y nada más.
//
// Tasas en centésimas de punto (18 % = 1800), para que la cuenta sea de números enteros. Comparadas
// contra la norma el 13-dic-2026:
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
