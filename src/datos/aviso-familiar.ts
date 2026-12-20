// «Aviso a un familiar antes de ir»: todo lo que la herramienta dice y asume, en UN solo lugar.
// De aquí salen la página (src/pages/herramientas/aviso-a-un-familiar.astro), el programa que arma el
// mensaje (public/herramientas/aviso-familiar-cuenta.js, que recibe `paraElNavegador` en
// window.CODDVISOR_AVISO) y las pruebas (pruebas/aviso-familiar.test.mjs). Ni la página ni el programa
// escriben a mano un texto, un nombre de día o de mes, la zona de Lima ni una dirección.
//
// (Importa con «.ts» para que Node lo cargue en las pruebas; Astro lo entiende igual.)
// Promete: lo que la persona escribe nunca se guarda ni se envía. El mensaje se arma en su navegador y
// se abre con https://wa.me/?text=, sin número: ella elige a quién se lo manda.
// Asume: la ficha 11 de «Herramientas que no le cuestan nada» (Talento, TAL-H-01), con tres cambios:
// - son SEIS comprobaciones (la ficha dice «seis» y enumera cinco): el depósito y el curso van separados;
// - la del «medio tiempo» e «invertir» no tiene alerta oficial leída: va como pregunta nuestra y no se
//   atribuye a ninguna autoridad;
// - el mensaje dice «Le escribo al llegar y al salir» como última línea, siempre.
// Las alertas son las que se leyeron el 15-dic-2026 (encabezados de esa ficha y de la guía «Señales de una
// oferta falsa»). No se cita ninguna de Indecopi ni del Ministerio del Interior, ni la de la Policía de
// 2023, cuya vigencia no se conoce. El texto de las alertas se revisa cada seis meses y antes de cada
// reuso: LEEME.md, «Calendario de revisión».
import { DIAS, MESES, fechaLarga } from './herramientas.ts';

/** Lima: UTC-5, sin horario de verano. El programa suma esto a la hora universal para saber qué hora es allá. */
export const zona = { nombre: 'Lima', minutosDesdeUtc: -300 };

/** Los nombres de la fecha y la hora, de nuestra tabla y no de Intl: la salida de Intl para «a. m.» cambia
    con la versión de ICU del navegador. Los días y los meses son los de src/datos/herramientas.ts. */
export const calendario = { dias: DIAS, meses: MESES, am: 'a. m.', pm: 'p. m.' };

/** Cuántas letras caben en cada campo. `enlace` es lo más que puede medir la dirección de WhatsApp ya
    armada y codificada: pasado ese largo, algunos teléfonos y navegadores no la abren. */
export const limites = { negocio: 80, direccion: 200, con: 40, aviso: 400, enlace: 2000, anioDesde: 2000, anioHasta: 2099 };

/** Si el enlace de WhatsApp no cabe, se acorta primero la dirección, hasta tener al menos esto; después se
    quita el enlace del aviso, y por último se acortan quien lo recibe y el negocio. Cuántas letras quedan. */
export const piso = { direccion: 20, con: 0, negocio: 20 };

export const whatsapp = { base: 'https://wa.me/?text=' };

/** El mensaje, línea por línea. `{…}` se llena con lo que la persona escribió. Sin «con quién» o sin el
    enlace del aviso, esa línea no sale. La última línea es siempre la de al llegar y al salir. */
export const mensaje = {
  apertura: 'Voy a una cita con un negocio que no conozco. Le dejo los datos:',
  negocio: 'Negocio: {negocio}',
  direccion: 'Dirección: {direccion}',
  cuando: 'Día y hora: {cuando}',
  con: 'Me recibe {con}',
  aviso: 'Aviso: {aviso}',
  cierre: 'Le escribo al llegar y al salir',
};

/** Lo que falta o hay que revisar, dicho como lo diría el dueño de un negocio (con su artículo). */
export const faltan = {
  negocio: 'el nombre del negocio',
  direccion: 'la dirección o una referencia',
  dia: 'el día',
  hora: 'la hora',
};
export const revisar = {
  dia: 'el día, que no existe',
  hora: 'la hora, que no es una hora',
};
/** Cómo se unen varias cosas en una frase: «a, b y c». */
export const conectores = { coma: ', ', y: ' y ' };

/** Lo que dice la hoja según el estado. `falta` y `revisar` llevan `{lista}` con lo que corresponda. */
export const estados = {
  vacio: { v: 'Escriba los datos de su cita', l: 'Con el negocio, la dirección y el día y la hora, aquí aparece el mensaje para su familiar.' },
  falta: { v: 'Falta un dato', l: 'Para armar el mensaje, falta {lista}.' },
  revisar: { v: 'Revise un dato', l: 'Para armar el mensaje, revise {lista}.' },
  listo: { v: 'El mensaje está listo', l: 'Léalo y envíeselo a una persona de su confianza. Usted elige a quién.' },
  copiado: 'Copiado. Ya puede pegarlo donde quiera.',
  noCopio: 'No se pudo copiar. Toque el mensaje, selecciónelo y cópielo.',
};

/** Los avisos que acompañan a un mensaje armado: no lo impiden. */
export const avisos = {
  pasada: 'Esa hora ya pasó. Revise el día y la hora.',
  recorte: {
    negocio: 'El nombre del negocio era muy largo y se acortó para que el enlace de WhatsApp funcione.',
    direccion: 'La dirección era muy larga y se acortó para que el enlace de WhatsApp funcione.',
    con: 'El nombre de quien lo recibe era muy largo y se acortó para que el enlace de WhatsApp funcione.',
  },
  enlaceMalo: 'El enlace del aviso debe empezar por https:// y no llevar espacios. No se puso en el mensaje.',
  enlaceLargo: 'El enlace del aviso es demasiado largo. No se puso en el mensaje.',
};

/** El caso de la ficha, para «Probar con un ejemplo». El día es el de mañana en Lima. */
export const ejemplo = {
  negocio: 'Tienda Las Flores',
  direccion: 'Jr. Lima 123, a una cuadra del paradero',
  hora: '09:30',
  con: 'Rosa',
  enlace: '',
};

/** Lo único que el navegador necesita para armar el mensaje. La página lo deja en window.CODDVISOR_AVISO. */
export const paraElNavegador = { zona, calendario, limites, piso, whatsapp, mensaje, faltan, revisar, conectores, estados, avisos, ejemplo };

/* ---------- Las seis comprobaciones antes de salir ---------- */

/** Las alertas oficiales leídas el 15-dic-2026, con su enlace. Solo estas se pueden citar. */
export type Fuente = { id: string; autoridad: string; titulo: string; url: string; fecha: string; lectura: string };
export const fuentes: Fuente[] = [
  {
    id: 'trabajo-10', autoridad: 'Ministerio de Trabajo', titulo: 'Alerta sobre señales de una falsa oferta de empleo (El Peruano)',
    url: 'https://elperuano.pe/noticia/310717', fecha: '2026-12-10', lectura: '2026-12-15',
  },
  {
    id: 'trabajo-11', autoridad: 'Ministerio de Trabajo', titulo: 'Cómo identificar convocatorias falsas (El Peruano)',
    url: 'https://elperuano.pe/noticia/310843', fecha: '2026-12-11', lectura: '2026-12-15',
  },
  {
    id: 'datos', autoridad: 'Autoridad Nacional de Protección de Datos Personales', titulo: 'Advertencia sobre falsas ofertas de empleo (El Peruano)',
    url: 'https://elperuano.pe/noticia/271304-atencion-autoridad-nacional-de-proteccion-de-datos-advierte-sobre-falsas-ofertas-de-empleo', fecha: '2025-05-28', lectura: '2026-12-15',
  },
  {
    id: 'sunafil', autoridad: 'SUNAFIL', titulo: 'Alerta sobre falsas ofertas y trabajo forzoso (El Peruano)',
    url: 'https://elperuano.pe/noticia/305493', fecha: '2026-09-25', lectura: '2026-12-15',
  },
];

/** «2026-12-10» y «2026-12-11» → «10 y 11 de diciembre de 2026»; fechas de otro mes o año se escriben completas. */
export function fechasJuntas(isos: string[]): string {
  const unicas = [...new Set(isos)].sort();
  const mismoMes = unicas.length > 1 && unicas.every((f) => f.slice(0, 7) === unicas[0].slice(0, 7));
  if (!mismoMes) return unicas.map(fechaLarga).join(' y ');
  const dias = unicas.map((f) => String(Number(f.slice(8))));
  const mesYAnio = fechaLarga(unicas[0]).replace(/^\d+ de /, '');
  return `${dias.slice(0, -1).join(', ')} y ${dias.at(-1)} de ${mesYAnio}`;
}

type Base = { id: string; texto: string; detalle: string };
export type Comprobacion = Base & { fuentes: string[]; autoridad?: string; cuando?: string; nota?: string };

// Cada comprobación es una pregunta cuya señal es un «sí». Su autoridad y su fecha salen de las fuentes.
function con(base: Base, ids: string[], nota?: string): Comprobacion {
  const de = ids.map((id) => fuentes.find((f) => f.id === id)!);
  const autoridades = [...new Set(de.map((f) => f.autoridad))];
  if (autoridades.length > 1) throw new Error(`${base.id}: una comprobación cita una sola autoridad`);
  return {
    ...base, fuentes: ids, ...(nota ? { nota } : {}),
    ...(de.length ? { autoridad: autoridades[0], cuando: fechasJuntas(de.map((f) => f.fecha)) } : {}),
  };
}

export const comprobaciones: Comprobacion[] = [
  con({
    id: 'deposito',
    texto: '¿Le piden un depósito o un pago para darle el puesto?',
    detalle: 'El Ministerio de Trabajo advierte que la señal principal de una oferta falsa es que pidan dinero para darle el puesto.',
  }, ['trabajo-10', 'trabajo-11']),
  con({
    id: 'curso',
    texto: '¿Le piden pagar un «curso» antes de contratarlo?',
    detalle: 'Se advirtió de quienes dicen ser una institución o un negocio conocido y cobran por un «curso obligatorio» antes de contratar.',
  }, ['datos']),
  con({
    id: 'datos',
    texto: '¿Le piden su DNI u otros datos por un enlace que usted no conoce?',
    detalle: 'El Ministerio de Trabajo avisa de pedidos de datos por enlaces sospechosos.',
  }, ['trabajo-10', 'trabajo-11']),
  con({
    id: 'puesto',
    texto: '¿Le cuesta saber qué negocio es o qué puesto le ofrecen?',
    detalle: 'El Ministerio de Trabajo avisa de convocatorias que no explican qué hará la persona.',
  }, ['trabajo-10', 'trabajo-11']),
  con({
    id: 'invertir',
    texto: 'Si el trabajo es de «medio tiempo», ¿termina en que usted tenga que «invertir» dinero?',
    detalle: 'Si es así, pregunte más antes de ir.',
  }, [], 'Esta pregunta es nuestra: no viene de una alerta de una autoridad.'),
  con({
    id: 'sueldo',
    texto: '¿Le ofrecen un sueldo muy alto sin pedirle experiencia, en un lugar lejos de su casa?',
    detalle: 'SUNAFIL avisa que un sueldo atractivo para quien no tiene experiencia puede ser el primer paso de una red de trabajo forzoso. Haga una pregunta más antes de ir.',
  }, ['sunafil']),
];

export const lista = {
  titulo: 'Seis comprobaciones antes de salir',
  bajada: 'Responda sí o no a cada una. Un «sí» no prueba nada, pero es una razón para preguntar más antes de ir.',
  fuente: 'Alerta del {autoridad}, {cuando}',
  nuestra: 'Pregunta de Coddvisor',
  pie: 'Fuentes de las alertas',
  pieNota: 'Las alertas se leyeron el {lectura}. Se revisan cada seis meses.',
};

/** Lo que esta lista no es. Va tal cual lo pide la ficha. */
export const loQueNoEs = 'Esta lista no dice si una oferta es buena o mala: solo le ayuda a hacer preguntas. Si algo no le cuadra, no vaya y avise a alguien.';

/* ---------- La invitación a Talento, apagada con su bandera ---------- */

/** Una sola invitación en toda la página, y solo cuando Talento abrió del todo (src/datos/talento.ts).
    `de` es lo que cuenta de dónde llegó la persona: «?de=herramienta». */
export const invitacionTalento = { texto: 'Busque avisos de su ciudad en Talento. No le cuesta nada.', de: 'herramienta' };

/** La invitación, o null si Talento todavía no abrió. Solo un `true` de verdad la prende. */
export function invitacion(talento: { abierto?: unknown; href?: string } | undefined): { texto: string; href: string } | null {
  if (!talento || talento.abierto !== true || !talento.href) return null;
  const enlace = new URL(talento.href);
  enlace.searchParams.set('de', invitacionTalento.de);
  return { texto: invitacionTalento.texto, href: enlace.href };
}
