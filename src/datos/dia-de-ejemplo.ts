// El día de ejemplo de la portada, en un solo lugar: maquetas con datos inventados.
// Lo leen las pantallas de «Qué hace», el teléfono, el panel de la portada y «Se registra una vez».
// Montos en céntimos, para que las sumas cuadren exactas.

/** Las tres sedes: lo que llevan vendido a la hora de «ahora». */
export const horaAhora = 17;

type SedeDelDia = { id: 'centro' | 'norte' | 'sur'; nombre: string; centimos: number };
// Suman S/ 4,320.50, la venta del día que muestra el panel de la portada.
export const sedesDelDia: SedeDelDia[] = [
  { id: 'centro', nombre: 'Sede Centro', centimos: 210590 },
  { id: 'norte', nombre: 'Sede Norte', centimos: 128460 },
  { id: 'sur', nombre: 'Sede Sur', centimos: 93000 },
];

/** La venta de todas las sedes a la hora de «ahora» y la meta del día, como en el panel de la portada. */
export const ventaDelDia = sedesDelDia.reduce((a, s) => a + s.centimos, 0);
export const metaDelDia = 500000;
/** Cuánto de la meta lleva, en entero (el panel y el teléfono lo muestran igual). */
export const avanceDeLaMeta = Math.floor((ventaDelDia * 100) / metaDelDia);

export const centimosDeSede = (id: SedeDelDia['id']) => sedesDelDia.find((s) => s.id === id)!.centimos;

/** La venta de la pantalla «Vender» y su boleta. */
export const ventaEjemplo = {
  sede: 'Sede Centro',
  serie: 'B001-000284',
  hora: '10:42',
  medio: 'Yape',
  lineas: [
    { producto: 'Blusa Emma', talla: 'M', centimos: 8990 },
    { producto: 'Casaca denim', talla: 'L', centimos: 15990 },
  ],
};

export const totalVenta = ventaEjemplo.lineas.reduce((a, l) => a + l.centimos, 0);

/** Las ventas de «Se registra una vez». Se muestra la primera, quieta. */
type VentaDelRecorrido = { producto: string; talla: string; sede: string; medio: string; centimos: number; stockAntes: number };
export const ventasDelRecorrido: VentaDelRecorrido[] = [
  { producto: 'Blusa Emma', talla: 'M', sede: 'Sede Centro', medio: 'Yape', centimos: 8990, stockAntes: 5 },
  { producto: 'Casaca denim', talla: 'L', sede: 'Sede Norte', medio: 'Efectivo', centimos: 15990, stockAntes: 3 },
  { producto: 'Pantalón recto', talla: 'S', sede: 'Sede Sur', medio: 'Plin', centimos: 11990, stockAntes: 7 },
  { producto: 'Polo básico', talla: 'M', sede: 'Sede Centro', medio: 'Tarjeta', centimos: 4990, stockAntes: 12 },
];
/** Lo que muestra cada uno de los cuatro pasos con una venta: [qué, cuánto]. */
export const pasosDeLaVenta = (v: VentaDelRecorrido): [string, string][] => [
  [`${v.producto}, talla ${v.talla}`, soles(v.centimos)],
  [`Talla ${v.talla} en ${v.sede}`, `${v.stockAntes} → ${v.stockAntes - 1}`],
  [`Caja de ${v.sede}, ${v.medio}`, `+ ${soles(v.centimos)}`],
  [`Ventas del mes, ${v.sede}`, 'Al día'],
];

/** La pantalla «Inventario»: un producto, sus tallas y dónde está cada una. */
export const stockDeEjemplo = {
  producto: 'Casaca denim azul',
  tallas: ['S', 'M', 'L', 'XL'],
  filas: [
    { donde: 'En piso', cantidades: [3, 5, 4, 0] },
    { donde: 'Almacén', cantidades: [6, 8, 2, 1] },
    { donde: 'Otra sede', cantidades: [2, 4, 3, 5] },
  ],
};

/** El código que cambia en la pantalla de la sede, para marcar la asistencia. */
export const codigoDeEjemplo = '48 21';

/** La pantalla «Planilla»: las marcaciones de hoy en una sede, con su hora de ingreso. */
export const marcacionesDeEjemplo = [
  { hora: '8:58', aTiempo: true },
  { hora: '9:01', aTiempo: true },
  { hora: '9:17', aTiempo: false },
];

export const soles = (c: number) =>
  'S/ ' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
