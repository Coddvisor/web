// «Mensajes de WhatsApp para su negocio»: todo lo que la herramienta dice y asume, en UN solo lugar.
// De aquí salen la página (src/pages/herramientas/mensajes-de-whatsapp-para-su-negocio.astro), la cuenta
// (public/herramientas/mensajes-whatsapp-cuenta.js, que recibe `paraElNavegador` en
// window.CODDVISOR_MENSAJES) y las pruebas (pruebas/mensajes-whatsapp.test.mjs).
//
// Promete: cada texto que la persona copia sale de `plantillas`, por su clave; la cuenta solo cambia las
// {variables} por lo que ella escribió. Trato de usted y nunca el punto medio. Lo que va entre corchetes
// («[producto]») lo completa ella en cada chat. Nada se guarda ni se envía: el enlace y el código QR se
// arman en su navegador.
//
// Norma: los precios en soles (Ley 29571, arts. 5, 6 y 7) y los mensajes masivos (art. 58.1 e), texto de
// la Ley 32323). Se leyeron el 23-dic-2026 en el texto actualizado al 12-feb-2026 que publica El Peruano.
// Ninguna cambia en enero de 2027.
//
// (Importa con «.ts» para que Node lo cargue en las pruebas; Astro lo entiende igual.)
import { conectores } from './aviso-familiar.ts';

export const href = '/herramientas/mensajes-de-whatsapp-para-su-negocio/';

export const limites = { negocio: 60, direccion: 100, zona: 80, politica: 160, celular: 24 };

/** El rubro solo cambia la pregunta de la bienvenida. */
export const rubros = [
  { id: 'bodega', etiqueta: 'Bodega', pregunta: '¿Qué le enviamos hoy?' },
  { id: 'restaurante', etiqueta: 'Restaurante', pregunta: '¿Qué le preparamos hoy?' },
  { id: 'tienda', etiqueta: 'Tienda', pregunta: '¿Qué producto busca?' },
  { id: 'taller', etiqueta: 'Taller', pregunta: '¿Qué trabajo necesita?' },
  { id: 'otro', etiqueta: 'Otro', pregunta: '¿En qué le podemos ayudar?' },
] as const;

/** La semana, de lunes a domingo. `desde` y `hasta` son los que trae la página al abrir. */
export const dias = [
  { id: 'lun', nombre: 'lunes', corto: 'Lun', abre: true, desde: '08:00', hasta: '20:00' },
  { id: 'mar', nombre: 'martes', corto: 'Mar', abre: true, desde: '08:00', hasta: '20:00' },
  { id: 'mie', nombre: 'miércoles', corto: 'Mié', abre: true, desde: '08:00', hasta: '20:00' },
  { id: 'jue', nombre: 'jueves', corto: 'Jue', abre: true, desde: '08:00', hasta: '20:00' },
  { id: 'vie', nombre: 'viernes', corto: 'Vie', abre: true, desde: '08:00', hasta: '20:00' },
  { id: 'sab', nombre: 'sábado', corto: 'Sáb', abre: true, desde: '08:00', hasta: '20:00' },
  { id: 'dom', nombre: 'domingo', corto: 'Dom', abre: false, desde: '09:00', hasta: '13:00' },
] as const;

/** Cómo se dice una hora y un tramo de días. */
export const horas = {
  am: 'a. m.',
  pm: 'p. m.',
  mediodia: '12 del mediodía',
  medianoche: '12 de la noche',
  tramo: 'de {desde} a {hasta}',
  unDia: 'el {dia}',
  dosDias: '{a} y {b}',
  variosDias: 'de {a} a {b}',
};

export const medios = [
  { id: 'efectivo', etiqueta: 'Efectivo', frase: 'efectivo' },
  { id: 'yape', etiqueta: 'Yape', frase: 'Yape' },
  { id: 'plin', etiqueta: 'Plin', frase: 'Plin' },
  { id: 'transferencia', etiqueta: 'Transferencia', frase: 'transferencia bancaria' },
  { id: 'tarjeta', etiqueta: 'Tarjeta', frase: 'tarjeta' },
] as const;

/** El celular. WhatsApp pide el número completo, con el código del país y solo con dígitos.
    Un número de 9 dígitos se toma como del Perú y se le pone el 51 delante. */
export const celular = {
  codigoPais: '51',
  largoLocal: 9,
  empiezaCon: '9',
  maximo: 15,
  prefijoInternacional: '00',
};

/** El enlace: https://wa.me/ + el número solo con dígitos + ?text= + el mensaje codificado. */
export const whatsapp = { base: 'https://wa.me/', texto: '?text=' };

/** El QR: su margen claro (4 cuadritos, lo que pide la norma), el nombre de la imagen y cuántos puntos mide
    cada cuadrito en ella. Sus colores son los de `--qr` y `--qr-fondo` (public/colores.css), que no cambian
    con el modo oscuro; `oscuro` y `claro` son el respaldo, negro sobre blanco, si la hoja de colores no
    cargó. */
export const qr = { oscuro: '#000000', claro: '#ffffff', borde: 4, imagen: 'qr-whatsapp.png', pixeles: 12 };

/** Cómo se lee cada {variable} en el dibujo de la guía. */
export const variables: Record<string, string> = {
  negocio: 'su negocio',
  pregunta: 'la pregunta de su rubro',
  horario: 'su horario',
};

/** Las plantillas. {negocio}, {pregunta}, {horario}, {direccion}, {zona}, {medios}, {numero}, {politica}:
    lo que escribió la persona. `requiere` dice cuándo sale una respuesta: con delivery o con Yape. */
export const plantillas = {
  bienvenida: 'Hola, gracias por escribir a {negocio}. {pregunta} Atendemos {horario}.',
  ausencia: 'Hola, gracias por escribir a {negocio}. En este momento estamos fuera de horario: atendemos {horario}. Déjenos su mensaje y le respondemos apenas abramos.',
  respuestas: [
    { id: 'precio', titulo: 'Precio', texto: 'Gracias por su consulta. El precio de [producto] es S/ [monto]. ¿Se lo separamos?' },
    { id: 'horario', titulo: 'Horario', texto: 'Atendemos {horario}. Será un gusto atenderle.' },
    { id: 'direccion', titulo: 'Dirección', texto: 'Estamos en {direccion}. Le esperamos.' },
    { id: 'delivery', titulo: 'Delivery', requiere: 'delivery', texto: 'Sí, hacemos delivery en {zona}. Envíenos su pedido, su dirección y una referencia, y le confirmamos el costo del envío.' },
    { id: 'medios', titulo: 'Medios de pago', texto: 'Puede pagar con {medios}.' },
    { id: 'yape', titulo: 'Cómo pagar con Yape', requiere: 'yape', texto: 'Para pagar con Yape: abra su aplicación, toque «Yapear», escriba el número {numero} y el monto en soles. Antes de confirmar, revise que salga el nombre [nombre del titular]. Luego envíenos aquí la captura del pago. Gracias.' },
    { id: 'entrega', titulo: 'Tiempo de entrega', requiere: 'delivery', texto: 'Su pedido llega en [tiempo] aproximadamente, según la zona. Le avisamos cuando salga.' },
    { id: 'cambios', titulo: 'Cambios', texto: 'Nuestra política de cambios: {politica} Si tiene alguna duda, escríbanos.' },
    { id: 'recibido', titulo: 'Pedido recibido', texto: 'Recibimos su pedido. Ya lo estamos preparando y le avisamos cuando esté listo. Gracias por elegir {negocio}.' },
    { id: 'camino', titulo: 'Pedido en camino', requiere: 'delivery', texto: 'Su pedido ya está en camino. Le avisamos cuando llegue. Gracias por su compra.' },
  ],
  resena: 'Gracias por comprar en {negocio}. ¿Nos cuenta cómo le fue? Su opinión nos ayuda a mejorar: [enlace para dejar su opinión]. Y si algo no salió bien, escríbanos por aquí y lo vemos.',
  primerMensaje: 'Hola, {negocio}. Quisiera hacer una consulta.',
  /** Lo que se pone cuando la persona dejó vacío un dato que no hace falta. */
  sinDireccion: '[su dirección y una referencia]',
  sinPolitica: '[escriba aquí su política de cambios].',
  sinNumero: '[su número de Yape]',
};

/** Los títulos de lo que sale, en la pantalla. */
export const titulos = {
  respuestas: 'Respuestas rápidas',
  cartel: 'Escríbanos por WhatsApp',
  bienvenida: 'Bienvenida',
  ausencia: 'Fuera de horario',
  resena: 'Pedir su opinión después de la compra',
  primerMensaje: 'Primer mensaje del enlace',
};

/** Lo que se dice del enlace y del QR mientras falta el celular. */
export const sinEnlace = 'Escriba su celular con el código del país y aquí sale su enlace con su código QR.';

export const faltan = {
  negocio: 'el nombre del negocio',
  rubro: 'el rubro',
  dias: 'un día de atención',
  medios: 'un medio de pago',
  zona: 'la zona del delivery',
  celular: 'el celular',
};

export const estados = {
  vacio: { v: 'Escriba sus datos', l: 'Con el nombre, el rubro, el horario y los medios de pago, aquí salen sus mensajes.' },
  falta: { v: 'Falta un dato', l: 'Para armar los mensajes, falta {lista}.' },
  listo: { v: 'Sus mensajes están listos', l: 'Léalos antes de usarlos. Lo que está entre corchetes lo cambia usted en cada chat.' },
  copiado: 'Copiado. Ya puede pegarlo en WhatsApp.',
  noCopio: 'No se pudo copiar. Toque el texto, selecciónelo y cópielo.',
};

export const avisos = {
  corto: 'El celular tiene menos de 9 dígitos. Revíselo: sin el número completo no se arma el enlace.',
  largo: 'El celular tiene más de 15 dígitos. Revíselo: sin el número correcto no se arma el enlace.',
  peru: 'Después del 51, un celular del Perú tiene 9 dígitos. Revíselo: así no se arma el enlace.',
  noCelular: 'Los celulares del Perú empiezan con 9. Revise que sea el número donde tiene WhatsApp.',
  agregado: 'Le pusimos el 51 del Perú delante. Si su celular es de otro país, escriba su código.',
  horario: 'Revise el horario del {dia}: la hora de cierre es igual a la de apertura.',
};

/** Lo que dice la norma, con su fecha de lectura. La página lo muestra junto a las respuestas. */
export const norma = {
  leida: '2026-12-23',
  texto: 'Al dar un precio, escríbalo en soles. Si también lo da en dólares, va en soles con letra igual y con el tipo de cambio; y si cobra distinto con tarjeta, avíselo antes.',
  cita: 'Código de Protección y Defensa del Consumidor (Ley 29571), arts. 5, 6 y 7',
  enlace: 'https://diariooficial.elperuano.pe/Normas/obtenerDocumento?idNorma=17',
};

/** Un ejemplo inventado para «Probar con un ejemplo». */
export const ejemplo = {
  negocio: 'Bodega Doña Rosa',
  rubro: 'bodega',
  direccion: 'Av. Los Álamos 120, Comas, frente al parque',
  medios: ['efectivo', 'yape', 'plin'],
  delivery: 'si',
  zona: 'Comas y Carabayllo',
  politica: 'puede cambiar un producto cerrado hasta 7 días después, con su boleta.',
  celular: '+51 987 654 321',
};

/** Lo único que el navegador necesita. La página lo deja en window.CODDVISOR_MENSAJES. */
export const paraElNavegador = {
  conectores, limites, rubros, dias, horas, medios, celular, whatsapp, qr, plantillas, titulos, sinEnlace, faltan, estados, avisos, ejemplo,
};
