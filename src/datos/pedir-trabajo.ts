// «Mensaje para pedir trabajo»: todo lo que la herramienta dice y asume, en UN solo lugar.
// De aquí salen la página (src/pages/herramientas/mensaje-para-pedir-trabajo.astro), la cuenta
// (public/herramientas/pedir-trabajo-cuenta.js, que recibe `paraElNavegador` en window.CODDVISOR_PEDIR)
// y las pruebas (pruebas/pedir-trabajo.test.mjs).
//
// El mensaje, los oficios y los consejos salen de la guía «Cómo pedir trabajo por WhatsApp» de Talento
// (TAL-G-01, arquitectura/talento/contenidos/guias/pedir-trabajo-por-whatsapp.md en Coddvisor/coddvisor).
// El saludo de la noche y los avisos sobre el DNI y la dirección son de la herramienta.
//
// Promete: lo que la persona escribe no se envía ni se guarda. WhatsApp se abre sin número: ella elige el chat.
// Nada marca su sexo y nada le pide DNI, edad, foto ni dirección.
//
// (Importa con «.ts» para que Node lo cargue en las pruebas; Astro lo entiende igual.)
import { zona, whatsapp, conectores } from './aviso-familiar.ts';

export const limites = { oficio: 60, distrito: 40, nombre: 40 };

/** Sugerencias del casillero del puesto (los oficios de la guía). La persona puede escribir otro. */
export const oficios = ['ayudante de cocina', 'ventas', 'atención de mesas', 'almacén', 'reparto', 'limpieza'] as const;

export const turnos = [
  { id: 'manana', etiqueta: 'En la mañana', frase: 'en la mañana' },
  { id: 'tarde', etiqueta: 'En la tarde', frase: 'en la tarde' },
  { id: 'noche', etiqueta: 'En la noche', frase: 'en la noche' },
  { id: 'fines', etiqueta: 'Fines de semana', frase: 'los fines de semana' },
  { id: 'completo', etiqueta: 'Todo el día (tiempo completo)', frase: 'a tiempo completo' },
  { id: 'cualquiera', etiqueta: 'En cualquier turno', frase: 'en cualquier turno' },
] as const;

/** Desde cuándo puede empezar. Es opcional. */
export const cuandos = [
  { id: 'semana', etiqueta: 'Esta semana', frase: 'esta semana' },
  { id: 'lunes', etiqueta: 'El lunes', frase: 'el lunes' },
  { id: 'proxima', etiqueta: 'La próxima semana', frase: 'la próxima semana' },
] as const;

/** El saludo según la hora de Lima: el primero cuya hora «antes de» todavía no llegó. */
export const saludos = [
  { antesDe: 12, texto: 'Buenos días.' },
  { antesDe: 19, texto: 'Buenas tardes.' },
  { antesDe: 24, texto: 'Buenas noches.' },
];
/** La guía aconseja escribir cuando el negocio está abierto. */
export const horaSugerida = { desde: 9, hasta: 17 };
export const consejoHora = 'Consejo: envíelo cuando el negocio esté abierto, por ejemplo entre las 9 de la mañana y las 5 de la tarde.';

export const mensaje = {
  nombre: 'Me llamo {nombre}.',
  conAviso: 'Vi su aviso de {oficio}.',
  sinAviso: 'Quisiera saber si tienen un puesto de {oficio}.',
  donde: 'Vivo en {distrito} y puedo trabajar {turno}.',
  cuando: 'Puedo empezar {cuando}.',
  primero: 'Es mi primer trabajo, pero aprendo rápido y llego puntual.',
  cierre: '¿Me indica cómo postular? Gracias.',
};

export const faltan = { oficio: 'el puesto', turno: 'el turno', distrito: 'el distrito' };

export const estados = {
  vacio: { v: 'Escriba tres datos', l: 'Con el puesto, el turno y el distrito, aquí aparece su mensaje.' },
  falta: { v: 'Falta un dato', l: 'Para armar el mensaje, falta {lista}.' },
  listo: { v: 'El mensaje está listo', l: 'Léalo. Si algo no es cierto, cámbielo antes de enviarlo.' },
  copiado: 'Copiado. Ya puede pegarlo en el chat.',
  noCopio: 'No se pudo copiar. Toque el mensaje, selecciónelo y cópielo.',
};

export const avisos = {
  numero: 'Hay un número largo en lo que escribió. No mande su DNI, sus claves ni datos de su cuenta.',
  direccion: 'Ponga solo el distrito. La dirección de su casa no hace falta.',
};

/** Señas de un número largo (DNI, cuenta) y de una dirección. Solo avisan: no impiden el mensaje. */
export const patrones = {
  numero: '\\d(?:[ .-]?\\d){7,}',
  direccion: '(^|[^a-záéíóúñ])(jr|jirón|jiron|av|avenida|calle|psje|mz|manzana|lote|lt)(?![a-záéíóúñ])|#',
};

/** Lo único que el navegador necesita para armar el mensaje. La página lo deja en window.CODDVISOR_PEDIR. */
export const paraElNavegador = {
  zona, whatsapp, conectores, limites, turnos, cuandos, saludos, horaSugerida, consejoHora, mensaje, faltan, estados, avisos, patrones,
};
