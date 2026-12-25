// «Costo de un plato»: lo que puede cambiar y no es la cuenta, en UN solo lugar.
//
// Promete: las unidades en que se compra y se usa un ingrediente (y cómo se pasan de una a otra), los
// topes de cada casillero, la dirección de la calculadora del IGV a la que lleva el aviso del precio y el
// ejemplo de la guía. La página los escribe desde aquí y se los pasa al programa en
// window.CODDVISOR_PLATO: ni la página ni el programa repiten una unidad, un tope ni una dirección.
// La cuenta vive en public/herramientas/costo-de-un-plato-cuenta.js y la pantalla en costo-de-un-plato.js.
// Asume: no hay cifras de ley ni de mercado. La merma la mide cada negocio con su balanza; aquí no se
// sugiere ningún porcentaje.
// Pruebas: pruebas/costo-de-un-plato.test.mjs.

export type Unidad = {
  /** Lo que se guarda y se elige. */
  id: string;
  /** Cómo se escribe junto a la cifra. */
  nombre: string;
  /** Solo se pasan entre sí las del mismo tipo: kg con g, l con ml. */
  tipo: 'peso' | 'volumen' | 'unidad';
  /** Cuántas de la unidad más chica de su tipo tiene una: 1 kg son 1000 g. */
  base: number;
};

export const plato = {
  href: '/herramientas/costo-de-un-plato/',

  unidades: [
    { id: 'kg', nombre: 'kg', tipo: 'peso', base: 1000 },
    { id: 'g', nombre: 'g', tipo: 'peso', base: 1 },
    { id: 'l', nombre: 'l', tipo: 'volumen', base: 1000 },
    { id: 'ml', nombre: 'ml', tipo: 'volumen', base: 1 },
    { id: 'unidad', nombre: 'unidad', tipo: 'unidad', base: 1 },
  ] as Unidad[],

  /** Cómo se nombra cada tipo cuando las unidades no se pueden pasar de una a otra. */
  tipos: { peso: 'de peso (kg o g)', volumen: 'de volumen (l o ml)', unidad: 'por unidad' },

  topes: {
    /** La merma va de 0 a este %: con 100 % no queda nada para la receta. */
    merma: 90,
    /** Porciones de una receta, en números enteros. */
    porciones: 1000,
    /** Lo más que se escribe en una cantidad (compró o usa). */
    cantidad: 100000,
    /** Lo más que se escribe en un monto, en soles. */
    monto: 1000000,
    /** Cuántos ingredientes caben en una receta. */
    ingredientes: 30,
  },

  /** A dónde lleva el aviso del precio con IGV, y las otras herramientas que enlaza la guía. */
  enlaces: {
    igv: '/herramientas/igv/',
    precioYMargen: '/herramientas/precio-y-margen/',
    cuantoDeboVender: '/herramientas/cuanto-debo-vender/',
    poner: '/blog/poner-precio/',
  },

  /** El ejemplo de la guía, el mismo que sale con «Probar con un ejemplo». Inventado, con cifras redondas. */
  ejemplo: {
    plato: 'Arroz con pollo',
    porciones: '4',
    otros: '0.50',
    precio: '12',
    ingredientes: [
      { nombre: 'Pollo', compra: '2', uc: 'kg', pago: '20', usa: '1', uu: 'kg', merma: '25' },
      { nombre: 'Arroz', compra: '1', uc: 'kg', pago: '4', usa: '400', uu: 'g', merma: '' },
      { nombre: 'Arvejas', compra: '1', uc: 'kg', pago: '8', usa: '250', uu: 'g', merma: '' },
      { nombre: 'Zanahoria', compra: '1', uc: 'kg', pago: '3', usa: '250', uu: 'g', merma: '20' },
      { nombre: 'Culantro', compra: '1', uc: 'unidad', pago: '1', usa: '1', uu: 'unidad', merma: '' },
    ],
  },
};
