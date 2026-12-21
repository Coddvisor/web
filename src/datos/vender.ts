// «¿Cuánto debo vender?» (fichas C13 y C14): lo que puede cambiar y no es la cuenta, en UN solo lugar.
//
// Promete: los enlaces de la herramienta, su frase de «lo que no es», y los textos de lo que la persona
// comparte (la imagen «Meta del día» y el mensaje de WhatsApp). La página los toma de aquí, y le pasa
// al programa los que él escribe (window.CODDVISOR_VENDER): ni la página ni el programa repiten una
// dirección ni una frase. La cuenta, sus topes (31 días, 100 % de margen) y lo que dice de cada
// resultado viven en public/herramientas/cuanto-debo-vender-cuenta.js.
// Asume: «{meta}», «{mes}», «{n}» y «{enlace}» los llena la cuenta con lo que la persona calculó.
// Pruebas: pruebas/cuanto-debo-vender.test.mjs.

export const vender = {
  /** Dónde vive la herramienta, y lo que se le pega al enlace que se comparte para saber que vino de ahí. */
  href: '/herramientas/cuanto-debo-vender/',
  compartido: '?de=compartido',

  /** Las herramientas y guías a las que lleva. Se leen por dirección: si una cambia, cambia aquí. */
  enlaces: {
    precioYMargen: '/herramientas/precio-y-margen/',
    cuantoGano: '/herramientas/cuanto-gano-este-mes/',
    poner: '/blog/poner-precio/',
  },

  /** Lo que la herramienta no es. Va debajo del resultado, tal cual lo escribió la ficha 8. */
  noEs: 'Es una cuenta de arranque con lo que usted escribió. No incluye impuestos si usted no los puso, ni es un plan financiero.',

  /** La imagen «Meta del día», para pegar en el mostrador. Se lee de lejos: pocas palabras. */
  imagen: {
    rotulo: 'Meta del día',
    antes: 'Hoy, al menos, hay que vender',
    cubre: 'Con eso se pagan los gastos fijos.',
    promedio: 'Eso es {n} del tamaño promedio.',
    pie: 'Cuenta de arranque con lo que escribí. No es un plan financiero.',
    marca: '¿Cuánto debo vender? Haga la suya en',
    descripcion: 'Meta del día: vender {meta} cada día abierto, para pagar los gastos fijos del mes.',
    archivo: 'meta-del-dia.png',
  },

  /** El botón de WhatsApp: abre wa.me con el texto y sin número, para que la persona elija a quién. */
  whatsapp: {
    base: 'https://wa.me/',
    texto: 'Meta del día: vender {meta}. Es lo que hace falta cada día abierto para pagar los gastos fijos del mes ({mes}). Haga la cuenta del suyo: {enlace}',
  },
} as const;
