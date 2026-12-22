// «Revise una oferta antes de responder»: todo lo que la herramienta dice y asume, en UN solo lugar.
// De aquí salen la página (src/pages/herramientas/revise-una-oferta.astro), la cuenta
// (public/herramientas/revise-oferta-cuenta.js, que recibe `paraElNavegador` en window.CODDVISOR_REVISE)
// y las pruebas (pruebas/revise-oferta.test.mjs).
//
// Las siete preguntas y sus señales son las de la guía «Señales de una oferta de trabajo falsa» de Talento
// (TAL-G-02, arquitectura/talento/contenidos/guias/senales-de-una-oferta-falsa.md en Coddvisor/coddvisor).
// No se suma ninguna señal que no esté ahí. Las alertas oficiales que cita son las mismas de «Aviso a un
// familiar»: sus fuentes se toman de ese archivo y no se copian. La del nombre del negocio no sale de una
// alerta: se dice que es nuestra.
//
// Promete: nunca dice que una oferta es buena. El mensaje que la persona pega no se envía, no se guarda y
// no se repite en la pantalla: de él solo salen las palabras de esta lista.
// Las alertas se revisan antes del 31-mar-2027 (el `cierto_hasta` de la guía), o antes si sale una nueva.
//
// (Importa con «.ts» para que Node lo cargue en las pruebas; Astro lo entiende igual.)
import { fuentes, fechasJuntas, lista, whatsapp } from './aviso-familiar.ts';
import { ofertas, conOrigen } from './ofertas.ts';

export const limites = { mensaje: 4000 };

export type Pregunta = {
  id: string;
  /** La pregunta, donde «sí» es la señal. */
  texto: string;
  /** Cómo se nombra en el resultado. */
  corta: string;
  detalle: string;
  /** Los ids de las fuentes de aviso-familiar.ts. Sin ninguna, la pregunta es nuestra. */
  fuentes: string[];
  /** Palabras de la guía que se buscan en el mensaje pegado, sin importar tildes, mayúsculas, plural (-s o
      -es) ni las «letras» en negrita o cursiva que se usan en redes. */
  palabras: string[];
};

export const preguntas: Pregunta[] = [
  {
    id: 'dinero',
    texto: '¿Le piden dinero para darle el puesto?',
    corta: 'Le piden dinero',
    detalle: 'El Ministerio de Trabajo advierte que una de las principales señales es que pidan depósitos de dinero para darle el puesto. La Autoridad Nacional de Protección de Datos Personales advierte de cobros por un «curso obligatorio» antes de contratar. Puede llamarse depósito, inscripción, curso, uniforme, trámite o una suma para «invertir».',
    fuentes: ['trabajo-10', 'trabajo-11', 'datos'],
    palabras: ['depósito', 'depositar', 'deposite', 'deposita', 'depositen', 'transferencia', 'transferir', 'transfiera', 'Yape', 'yapear', 'yapee', 'yapéame', 'yapéanos', 'Plin', 'inscripción', 'curso', 'uniforme', 'trámite', 'invertir', 'invierta', 'inversión', 'pago previo'],
  },
  {
    id: 'funciones',
    texto: '¿Promete trabajo, pero no dice qué haría usted?',
    corta: 'No dice qué haría usted',
    detalle: 'El Ministerio de Trabajo avisa de convocatorias que no explican qué hará la persona. Por ejemplo (ejemplos nuestros): «trabajo fácil», «solo con celular» o «personal para varias áreas».',
    fuentes: ['trabajo-10', 'trabajo-11'],
    palabras: ['trabajo fácil', 'solo con celular', 'solo con tu celular', 'solo con su celular', 'varias áreas'],
  },
  {
    id: 'negocio',
    texto: '¿Falta el nombre del negocio, su dirección o una persona que responda por él?',
    corta: 'Falta saber qué negocio es',
    detalle: 'Pida el nombre del negocio y dónde queda. Si no se lo dan, marque «sí».',
    fuentes: [],
    palabras: [],
  },
  {
    id: 'datos',
    texto: '¿Le piden datos personales o del banco por un enlace o formulario que usted no conoce?',
    corta: 'Piden sus datos por un enlace que no conoce',
    detalle: 'El Ministerio de Trabajo avisa de pedidos de datos por enlaces sospechosos. Por ejemplo (ejemplos nuestros): su DNI, su domicilio o los datos de su cuenta.',
    fuentes: ['trabajo-10', 'trabajo-11'],
    palabras: ['DNI', 'número de cuenta', 'cuenta bancaria', 'datos de su cuenta', 'datos de tu cuenta', 'CCI', 'formulario'],
  },
  {
    id: 'conocido',
    texto: '¿Dice ser de un negocio o institución conocida, pero escribe desde una cuenta o enlace que usted no pudo comprobar?',
    corta: 'Dice ser conocido y no lo pudo comprobar',
    detalle: 'La Autoridad Nacional de Protección de Datos Personales advierte de quienes se hacen pasar por una institución o un negocio conocido y piden dinero por un «curso obligatorio».',
    fuentes: ['datos'],
    palabras: [],
  },
  {
    id: 'sueldo',
    texto: '¿Promete un sueldo muy alto a quien no tiene experiencia?',
    corta: 'Sueldo muy alto sin experiencia',
    detalle: 'SUNAFIL, la entidad del Estado que fiscaliza el cumplimiento de las normas de trabajo, avisa que un sueldo atractivo para quien no tiene experiencia puede ser el primer paso de una red de trabajo forzoso. Trabajo forzoso es que lo obliguen a trabajar y no lo dejen irse.',
    fuentes: ['sunafil'],
    palabras: ['sin experiencia', 'no necesita experiencia', 'no requiere experiencia', 'no se necesita experiencia', 'no se requiere experiencia'],
  },
  {
    id: 'documentos',
    texto: '¿Le piden dejar sus documentos originales, o le dicen que ya debe dinero por pasaje, alojamiento o adelanto?',
    corta: 'Sus documentos o una deuda',
    detalle: 'SUNAFIL señala que quedarse con sus documentos y cobrarle deudas inventadas son señales de trabajo forzoso. Los ejemplos de pasaje, alojamiento o adelanto son nuestros.',
    fuentes: ['sunafil'],
    palabras: ['documentos originales', 'DNI original', 'alojamiento', 'hospedaje', 'adelanto', 'deuda'],
  },
];

/** Un enlace dentro del mensaje: se avisa que lo hay, sin repetirlo. */
export const enlaces = { patron: '(https?://|www\\.|bit\\.ly/|forms\\.gle/|wa\\.link/|t\\.me/)', palabra: 'un enlace', pregunta: 'datos' };

/** De dónde sale una pregunta: cada autoridad con sus fechas, o «Pregunta de Coddvisor». */
export function fuenteDe(p: Pregunta): string {
  const de = p.fuentes.map((id) => fuentes.find((f) => f.id === id)!);
  if (!de.length) return lista.nuestra;
  return [...new Set(de.map((f) => f.autoridad))]
    .map((autoridad) => lista.fuente
      .replace('{autoridad}', autoridad)
      .replace('{cuando}', fechasJuntas(de.filter((f) => f.autoridad === autoridad).map((f) => f.fecha))))
    .join('. ');
}

export const estados = {
  vacio: { v: 'Responda las siete preguntas', l: 'Hágalo con el mensaje o el aviso a la vista. Cada «sí» es una señal de alerta.' },
  alerta: { v: '{n} señales de alerta', una: '1 señal de alerta', l: 'No pague y no envíe nada hasta comprobar la oferta.' },
  mirar: {
    v: 'Mire estas palabras del mensaje',
    l: 'Son palabras que aparecen en las señales de alerta. Lea qué le piden y conteste las preguntas.',
    /** Cuando ya respondió que no a todas. */
    contestadas: 'Son palabras que aparecen en las señales de alerta. Usted respondió que no a las siete preguntas: lea de nuevo lo que le piden y compruébelo antes de responder.',
  },
  faltan: { v: 'Falta revisar', l: 'Quedan {n} preguntas por responder.', una: 'Queda 1 pregunta por responder.' },
  sin: { v: 'No vimos estas señales', l: 'Eso no quiere decir que la oferta sea buena. Siga preguntando y cuídese.' },
  conPalabras: 'Una palabra sola no prueba nada: un aviso puede decir que no cobra o que le entrega el uniforme.',
  sinPalabras: 'No encontramos esas palabras en el mensaje. Eso no quiere decir que la oferta sea buena: la búsqueda solo mira palabras. Responda las preguntas.',
  hallazgo: '«{palabra}»: mire la pregunta {numero}, «{corta}».',
};

/** Qué hacer si algo salió «sí» (de la misma guía). `propio` marca lo que es consejo de Coddvisor. */
export const queHacer = [
  { titulo: 'No pague y no envíe nada.', texto: 'Ni foto de su DNI ni su dirección. Un negocio de verdad puede esperar un día.', propio: true },
  { titulo: 'Compruebe por otro camino.', texto: 'Busque usted al negocio, en un mapa o preguntando en la zona. No use el teléfono ni el enlace del mensaje.', propio: false },
  { titulo: 'Si no puede comprobar que el local existe, no vaya.', texto: 'Si existe y decide ir, que sea de día, a un local abierto al público. Avise a alguien dónde estará y a qué hora. No suba a un vehículo que le ofrezcan.', propio: true },
  { titulo: 'Guarde capturas.', texto: 'Del aviso, del número y de lo que le pidieron. Sirven si luego denuncia.', propio: false },
];

export const compartir = { texto: 'Antes de responder una oferta de trabajo, revise estas señales de alerta:' };

/** El enlace de WhatsApp para pasar la herramienta: sin número y sin nada de lo que la persona escribió. */
export function enlaceParaPasar(direccion: string): string {
  return whatsapp.base + encodeURIComponent(`${compartir.texto} ${conOrigen(direccion, ofertas.compartir.alCompartir)}`);
}

/** Lo único que el navegador necesita. La página lo deja en window.CODDVISOR_REVISE. */
export const paraElNavegador = {
  limites,
  enlaces,
  estados,
  preguntas: preguntas.map(({ id, corta, palabras }) => ({ id, corta, palabras })),
};
