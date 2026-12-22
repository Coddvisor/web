// «Arme su aviso» (/herramientas/arme-su-aviso/): lo que puede variar y todo lo que la herramienta dice,
// en UN solo lugar. De aquí salen la página, el programa que arma el aviso
// (public/herramientas/arme-su-aviso-cuenta.js, que recibe `paraElNavegador` en
// window.CODDVISOR_AVISO_TRABAJO) y las pruebas (pruebas/arme-su-aviso.test.mjs).
//
// El sueldo mínimo NO está aquí: es el del sitio (src/datos/laboral.ts), que la página deja en
// window.CODDVISOR_MINIMAS con su fecha y su norma. Ninguna cifra suya se escribe en esta herramienta.
//
// Lo que se avisa al pedir sexo, edad, apariencia o estado civil se apoya en la guía «Cómo escribir un
// aviso de trabajo» (TAL-N-01, arquitectura/talento/contenidos/negocios/ de Coddvisor/coddvisor) y en
// las dos notas de SUNAFIL de `fuentes`. Las notas dicen del sexo en el aviso, y de la edad y el estado
// civil en la entrevista: cada frase dice lo que dicen y no más. Avisa; nunca bloquea.
//
// (Importa con «.ts» para que Node lo cargue en las pruebas; Astro lo entiende igual.)
import { calendario, whatsapp, conectores } from './aviso-familiar.ts';
import { ofertas, conOrigen } from './ofertas.ts';
import { jornadaLegal } from './laboral.ts';

export const href = '/herramientas/arme-su-aviso/';

/** Cuántas letras, líneas y cifras caben. Pasado el tope de una tarea, se corta y se dice. */
export const limites = {
  negocio: 60, puesto: 50, distrito: 40, extra: 60, venir: 70, tarea: 60, tareas: 4,
  /** Lo que cabe en el casillero de las tareas, con sus saltos de línea. */
  textoTareas: 400,
  /** Lo que cabe en el casillero del número, con sus espacios; y cuántas cifras debe tener. */
  telefono: 24, telefonoMin: 7, telefonoMax: 15,
  /** El sueldo más alto que se lee, en céntimos. Más que esto es un error de escritura. */
  sueldoMax: 100_000_000,
};

/** La jornada. Solo en la que `comparaMinimo` se avisa si el sueldo del mes queda bajo el mínimo. */
export const jornadas = [
  { id: 'completa', etiqueta: 'Tiempo completo', enElAviso: 'tiempo completo', enElCartel: 'Tiempo completo', comparaMinimo: true },
  { id: 'parcial', etiqueta: 'Medio tiempo', enElAviso: 'medio tiempo', enElCartel: 'Medio tiempo', comparaMinimo: false },
];

/** Cada cuánto se paga el monto escrito. Solo el del mes se compara con el mínimo, que es mensual. */
export const unidades = [
  { id: 'mes', etiqueta: 'Al mes', enElAviso: 'al mes', comparaMinimo: true },
  { id: 'quincena', etiqueta: 'A la quincena', enElAviso: 'a la quincena', comparaMinimo: false },
  { id: 'semana', etiqueta: 'A la semana', enElAviso: 'a la semana', comparaMinimo: false },
  { id: 'dia', etiqueta: 'Al día', enElAviso: 'al día', comparaMinimo: false },
  { id: 'hora', etiqueta: 'Por hora', enElAviso: 'por hora', comparaMinimo: false },
  { id: 'turno', etiqueta: 'Por turno', enElAviso: 'por turno', comparaMinimo: false },
];

/** La semana empieza el lunes. El número es el del navegador (0 es domingo). */
export const ordenDias = [1, 2, 3, 4, 5, 6, 0];

/** Sugerencias del casillero «puesto u oficio», escritas para cualquier persona. */
export const puestos = [
  'Personal de ventas', 'Personal de caja', 'Ayudante de cocina', 'Personal de cocina',
  'Atención de mesas', 'Personal de almacén', 'Personal de reparto', 'Personal de limpieza',
];

/** Un puesto escrito con sexo y la forma que sirve para cualquier persona. */
export const puestosConSexo = [
  { palabras: 'vendedor(?:a|es|as)?', forma: 'Personal de ventas' },
  { palabras: 'cajer[oa]s?', forma: 'Personal de caja' },
  { palabras: '(?:meser[oa]|moz[oa])s?', forma: 'Atención de mesas' },
  { palabras: 'cociner[oa]s?', forma: 'Personal de cocina' },
  { palabras: 'almacener[oa]s?', forma: 'Personal de almacén' },
  { palabras: 'repartidor(?:a|es|as)?', forma: 'Personal de reparto' },
  { palabras: 'azafat[oa]s?|anfitrion(?:a|es|as)?', forma: 'Personal de atención' },
];

/* ---------- Las palabras que avisan ----------
   Cada patrón es una expresión regular escrita en español normal: el programa compara sin mayúsculas ni
   tildes, palabra entera. `neutro` se quita antes de buscar: lo que un negocio vende o limpia («ropa de
   damas»), a quién atiende y la mayoría de edad no son un requisito de la persona. */

const QUIEN = '(?:damas?|caballeros?|mujer(?:es)?|hombres?|varon(?:es)?|señoritas?|niñ[oa]s?|jóvenes)';
const COSA = '(?:ropa|calzado|zapatos|zapatillas|prendas|moda|accesorios|productos|artículos|perfumes|cosméticos|cortes?|peinados?|baños?|servicios higiénicos|vestuarios?|lencería|relojes|carteras|bolsos|uniformes?|peluquería|barbería|boutique|tienda)';
const VARIOS = `${QUIEN}(?: ?(?:,|y|e|o|/) ?(?:(?:de|para|a) )?${QUIEN})*`;

export const neutro = [
  `${COSA} (?:de|para) ${VARIOS}`,
  `(?:atender|atención) (?:a |de |para )?${VARIOS}`,
  'tercera edad',
  'mayor(?:es)? de edad',
  'mayor(?:es)? de 18(?: años)?',
  // Decir que NO se pide un dato no es pedirlo: «no pedimos DNI ni foto».
  'no (?:se )?(?:pedimos|pide|piden|envíe|envíen|mande|manden|adjunte|adjunten|traiga|traigan|necesitamos|necesita|requiere|hace falta) (?:(?:enviar|mandar|adjuntar|traer) )?(?:(?:su|una|el|la|copia de|copia del|copia de su) )?(?:dni|foto|fecha de nacimiento)(?:(?: ni| y| o|,) (?:(?:su|una|la) )?(?:dni|foto|fecha de nacimiento))*',
];

export const alertas = [
  {
    id: 'sexo',
    palabras: ['señoritas?', 'varón|varones', 'damas?', 'caballeros?', 'mujer(?:es)?', 'hombres?', 'chic[oa]s?', 'muchach[oa]s?', 'femenin[oa]s?', 'masculin[oa]s?', 'sexo'],
    dice: 'El aviso pide un sexo. SUNAFIL dice que un aviso así es discriminatorio si el puesto no lo necesita. Diga lo que la persona hará.',
  },
  {
    id: 'edad',
    palabras: ['\\d{2} ?(?:a|-|y|al|hasta) ?(?:los )?\\d{2} años', '(?:menor|mayor)(?:es)? (?:de|a) (?:19|[2-9]\\d)', '(?:hasta|máximo|máximo de|no más de) (?:los )?(?:19|[2-9]\\d) años', 'edad', 'joven(?:es)?'],
    dice: 'El aviso pide una edad. SUNAFIL recomienda no preguntarla en la entrevista. Escriba lo que la persona debe saber hacer.',
  },
  {
    id: 'apariencia',
    palabras: ['(?:buena|excelente) presencia', '(?:buena |excelente )?apariencia', 'buen físico', 'estatura', 'contextura', 'tez', 'bien parecid[oa]s?', 'bien presentad[oa]s?', 'agraciad[oa]s?', '(?:persona|señorita|chic[oa]|joven|muchach[oa]) (?:muy )?(?:atractiv|bonit|guap)[oa]'],
    dice: 'El aviso habla de la apariencia. SUNAFIL pide que los requisitos tengan que ver con lo esencial del puesto. Escriba lo que sí importa, por ejemplo «trato amable con clientes».',
  },
  {
    id: 'estadoCivil',
    palabras: ['solter[oa]s?', 'casad[oa]s?', 'estado civil', '(?:sin|con) hijos', 'sin carga familiar', 'embaraz(?:o|ada)s?'],
    dice: 'El aviso habla del estado civil o de los hijos. SUNAFIL recomienda no preguntarlo en la entrevista: no dice si alguien sabe hacer el trabajo.',
  },
  {
    id: 'datos',
    palabras: ['dni', 'fecha de nacimiento', '(?:envíe|envíen|enviar|mande|manden|mandar|adjunte|adjuntar|traiga|traer) (?:su |una )?foto(?:grafía)?', '(?:cv|currículum|hoja de vida) con foto', 'foto (?:carnet|reciente|tamaño|de cuerpo)'],
    dice: 'El aviso pide un dato que no hace falta para preguntar por un puesto. Basta el nombre y la experiencia. No pida DNI, foto ni fecha de nacimiento en el aviso.',
  },
];

/** Lo que delata una dirección en el casillero del distrito (el aviso nunca lleva la dirección exacta). */
export const direccion = '\\b(?:jr|jirón|av|avda|avenida|calle|ca|psje|pasaje|mz|manzana|lote|lt|urb|urbanización|cdra|cuadra|km)\\b|#|n[°º]|\\d{3,}';

/** Cómo se arma el texto para WhatsApp, línea por línea. Las líneas sin dato no salen. */
const texto = {
  titulo: 'Se necesita personal: {puesto}',
  negocio: '{negocio}, distrito de {distrito}',
  distrito: 'Distrito: {distrito}',
  jornada: 'Jornada: {jornada}',
  dias: 'Días: {dias}',
  horario: 'Horario: de {entrada} a {salida}',
  sueldo: 'Sueldo: {monto} {unidad}',
  extra: 'Además: {extra}',
  tareas: 'Lo que hará:',
  tarea: '- {tarea}',
  postular: 'Para postular:',
  whatsapp: 'Escriba por WhatsApp al {numero} con su nombre y su experiencia.',
  persona: 'Pregunte en persona: {venir}',
  oPersona: 'O pregunte en persona: {venir}',
  pie: 'Aviso escrito con «Arme su aviso»: {enlace}',
};

/** El cartel para la puerta. No lleva la zona: quien lo lee ya está ahí. */
export const cartel = {
  titulo: 'Se necesita personal',
  sueldo: '{monto} {unidad}',
  persona: 'Pregunte aquí: {venir}',
  whatsapp: 'Escriba por WhatsApp al {numero}',
  oWhatsapp: 'O escriba por WhatsApp al {numero}',
  pie: 'Cartel hecho en {sitio}',
};

/** Cómo se nombra cada casillero cuando falta o hay que revisarlo. */
const faltan = {
  puesto: 'el puesto u oficio',
  distrito: 'el distrito',
  dias: 'los días de trabajo',
  entrada: 'la hora de entrada',
  salida: 'la hora de salida',
  sueldo: 'el sueldo',
  responder: 'cómo responder (un número de WhatsApp o cuándo preguntar en persona)',
};
const revisar = {
  distrito: 'el distrito: parece una dirección, escriba solo el distrito',
  entrada: 'la hora de entrada',
  salida: 'la hora de salida: no puede ser igual a la de entrada',
  sueldo: 'el sueldo: escriba solo el monto, como 1300 o 1,300.50',
  telefono: `el número de WhatsApp: solo cifras, entre ${limites.telefonoMin} y ${limites.telefonoMax}`,
};

const estados = {
  vacio: { v: 'Escriba su aviso', l: 'Con el puesto, el distrito, los días, el sueldo y cómo responder, aquí aparecen el texto para WhatsApp y el cartel.' },
  falta: { v: 'Falta un dato', l: 'Para armar su aviso, falta {lista}.' },
  revisar: { v: 'Revise un casillero', l: 'Revise {lista}.' },
  listo: { v: 'Su aviso está listo', l: 'Léalo. Si está bien, compártalo por WhatsApp o imprima el cartel.' },
  copiado: 'Copiado. Ya puede pegarlo donde quiera.',
  noCopio: 'No se pudo copiar. Toque el texto, selecciónelo y cópielo.',
  guardado: 'Guardado en este teléfono. Si cambia algo, vuelva a tocar «Guardar en este teléfono».',
  noGuardo: 'Este navegador no deja guardar. El aviso se arma igual.',
  recuperado: 'Recuperamos lo que guardó en este teléfono.',
  confirmarBorrar: '¿Borrar todo lo escrito y lo guardado en este teléfono?',
  confirmarEjemplo: '¿Reemplazar lo escrito con un ejemplo?',
};

/** Los avisos sobre el sueldo mínimo. `{rmv}`, `{desde}` y `{norma}` salen del dato del sitio. */
const sueldo = {
  bajo: 'El sueldo está por debajo del sueldo mínimo para tiempo completo: {rmv} al mes, desde el {desde}, según el {norma}. Corríjalo antes de publicar.',
  /** Se eligió medio tiempo, pero el horario escrito llega a las horas de la mínima completa. */
  bajoParcial: 'El sueldo está por debajo del mínimo. Con ese horario son {horasDia} horas al día o más en promedio, y desde ahí corresponde el sueldo mínimo completo ({normaParcial}): {rmv} al mes, desde el {desde}, según el {norma}. Corríjalo antes de publicar.',
  parcial: 'El sueldo es menor que {rmv} al mes, el mínimo completo. Con medio tiempo, desde {horasDia} horas al día en promedio corresponde ese mínimo completo ({normaParcial}); con menos, una parte en proporción. Revíselo antes de publicar.',
  otra: 'El sueldo mínimo es {rmv} al mes, según el {norma}. La herramienta solo lo compara cuando el sueldo es al mes.',
  /** Jornada completa al mes, entera de noche. */
  nocturno: 'Es un turno de noche. Si toda la jornada cae {cuando}, el sueldo no puede ser menor que {minimoNoche} al mes: el mínimo más {sobretasa} % ({normaNoche}). En la micro y la pequeña empresa con local que funciona habitualmente de noche, ese {sobretasa} % no se aplica.',
  /** Una parte del horario cae de noche, o no se puede comparar con una cifra. */
  noche: 'El horario toca las horas de noche, {cuando}: por ellas el mínimo sube {sobretasa} %, en proporción ({normaNoche}). En la micro y la pequeña empresa con local que funciona habitualmente de noche, ese {sobretasa} % no se aplica.',
};

const notas = {
  tareas: 'En el aviso entran {tareas} tareas de hasta {letras} letras. Lo que sobra no sale.',
  sieteDias: 'Marcó los siete días. Si cada persona descansa un día, dígalo en el aviso o marque solo los días que va.',
  semana: 'De la hora de entrada a la de salida suman {horas} horas a la semana. La jornada máxima es de {maximo} horas a la semana, sin contar el refrigerio ({norma}). Revise el horario antes de publicar: lo que pase del máximo son horas extra, y son voluntarias.',
};

/** Cómo empieza la lista de palabras que avisan. */
export const revisePalabras = 'Revise antes de publicar, porque un aviso de trabajo no debe discriminar:';
const sugerencia = '«{palabra}» marca el sexo de la persona. Pruebe con «{forma}».';

/** «Probar con un ejemplo». El sueldo es inventado y está sobre el mínimo; una prueba lo revisa. */
export const ejemplo = {
  negocio: 'Restaurante Las Flores', puesto: 'Ayudante de cocina', distrito: 'Ate', jornada: 'completa',
  dias: [1, 2, 3, 4, 5, 6], entrada: '10:00', salida: '18:00', sueldo: '1,400', unidad: 'mes', extra: '',
  tareas: 'Lavar y cortar verduras\nMantener limpia la cocina\nAyudar a armar los pedidos',
  telefono: '999 999 999', venir: 'de lunes a viernes, de 3 a 5 p. m.',
};

/** Las notas de SUNAFIL que se leyeron y que respaldan lo que se avisa. */
export const fuentes = [
  {
    titulo: 'Recomendaciones de SUNAFIL para un aviso de empleo sin discriminación (El Peruano)',
    url: 'https://elperuano.pe/noticia/305582', fecha: '2026-09-27', lectura: '2026-12-21',
  },
  {
    titulo: 'SUNAFIL: preguntas que pueden vulnerar derechos en una entrevista (El Peruano)',
    url: 'https://elperuano.pe/noticia/310203', fecha: '2026-12-02', lectura: '2026-12-21',
  },
];

/** La dirección que va al pie de lo que se comparte: la de la herramienta, con ?de=compartido. */
export const enlaceCompartido = (sitio: URL | string) => conOrigen(new URL(href, sitio).href, ofertas.compartir.alCompartir);

/** Lo único que el navegador necesita. La página le suma `enlace` y `sitio`. */
export const paraElNavegador = {
  limites, jornadas, unidades, ordenDias, puestos, puestosConSexo, neutro, alertas, direccion,
  texto, cartel, faltan, revisar, estados, sueldo, notas, revisePalabras, sugerencia, ejemplo,
  calendario: { am: calendario.am, pm: calendario.pm }, conectores, whatsapp: whatsapp.base, jornadaLegal,
};
