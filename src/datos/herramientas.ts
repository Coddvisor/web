// Herramientas gratis y sus guías: UN solo lugar.
// De esta lista salen el menú «Recursos», el pie, la página /herramientas/ y la página /blog/.
// Cada herramienta vive en una sola página: la herramienta arriba y su guía debajo. El blog lleva
// a esas mismas páginas (una página fuerte posiciona mejor en Google que dos débiles).
//
// Regla: una herramienta entra a esta lista solo cuando ya funciona y fue revisada.
// Las fórmulas laborales (gratificación, vacaciones, CTS) llevan además `verificada`: la fecha en
// que se comparó contra la norma, que se muestra en la página.

import type { NombreTema } from './temas';

export type Herramienta = {
  /** Nombre corto para el menú. */
  nombre: string;
  /** Qué resuelve, en una línea. */
  frase: string;
  href: string;
  /** Título de la guía, como aparece en el blog. */
  guia: string;
  /** Resumen de la guía para el blog (2 líneas). */
  resumen: string;
  /** Tema del blog (src/datos/temas.ts). */
  categoria: NombreTema;
  /** Subtema dentro de su tema (src/datos/temas.ts). */
  subtema: string;
  /** Fecha de publicación, AAAA-MM-DD. */
  publicada: string;
  /** Minutos de lectura de la guía. */
  lectura: number;
  /** Solo fórmulas legales: fecha en que se comparó contra la norma vigente. */
  verificada?: string;
};

export const autor = 'Equipo Coddvisor';

export const herramientas: Herramienta[] = [
  {
    nombre: 'Cierre de caja',
    frase: 'Cuente el efectivo y vea si la caja cuadra, sobra o falta',
    href: '/herramientas/cierre-de-caja/',
    guia: 'Cómo hacer el cierre de caja de su tienda, paso a paso',
    resumen: 'Qué contar, en qué orden y qué revisar primero cuando la caja no cuadra. Con una hoja gratis que hace la cuenta por usted.',
    categoria: 'Caja, cobros y reclamos',
    subtema: 'Cierre de caja',
    publicada: '2026-11-19',
    lectura: 6,
  },
  {
    nombre: 'IGV de una venta',
    frase: 'Saque el IGV de un precio, con boleta o con factura',
    href: '/herramientas/igv/',
    guia: 'Cómo calcular el IGV de una venta, con boleta o con factura',
    resumen: 'Cómo sacar el IGV de un precio que ya lo incluye y qué cambia en restaurantes, hoteles y el Nuevo RUS. Con una calculadora gratis.',
    categoria: 'SUNAT y comprobantes',
    subtema: 'IGV y compras',
    publicada: '2026-11-19',
    lectura: 5,
    verificada: '2026-11-29',
  },
  {
    nombre: 'Gratificación',
    frase: 'Cuánto pagar en julio y diciembre según su régimen, con el 9 %',
    href: '/herramientas/gratificacion/',
    guia: 'Gratificación de diciembre: cuánto pagar según su régimen',
    resumen: 'Cuánto pagar de gratificación según su régimen, cómo contar los meses y qué pasa si alguien entró en agosto o renuncia antes del 15.',
    categoria: 'Planilla y beneficios',
    subtema: 'Beneficios del año',
    publicada: '2026-11-21',
    lectura: 6,
    verificada: '2026-11-19',
  },
  {
    nombre: 'Vacaciones',
    frase: 'Cuántos días dar y cuánto pagar, también si se va antes del año',
    href: '/herramientas/vacaciones/',
    guia: 'Vacaciones de su equipo: cuántos días y cuánto pagar',
    resumen: 'Cuántos días de vacaciones da según su régimen, cuánto pagar, y qué hacer si alguien quiere venderlas, partirlas o se va antes del año.',
    categoria: 'Planilla y beneficios',
    subtema: 'Beneficios del año',
    publicada: '2026-11-21',
    lectura: 6,
    verificada: '2026-11-24',
  },
  {
    nombre: 'CTS',
    frase: 'Cuánto depositar en mayo según su régimen, con el sexto de la gratificación',
    href: '/herramientas/cts/',
    guia: 'CTS de mayo: cuánto depositar y cómo calcularla',
    resumen: 'Cuánto depositar de CTS según su régimen, qué entra en la base, qué hacer si alguien se va entre depósitos y cuánto puede retirar la persona.',
    categoria: 'Planilla y beneficios',
    subtema: 'Beneficios del año',
    publicada: '2026-11-22',
    lectura: 6,
    verificada: '2026-11-21',
  },
  {
    nombre: 'Costo real de un integrante',
    frase: 'Cuánto le cuesta al mes una persona en planilla, y cuánto apartar',
    href: '/herramientas/costo-real-de-un-integrante/',
    guia: '¿Cuánto cuesta un integrante en planilla? Costo real por mes',
    resumen: 'Cuánto le cuesta al mes una persona en planilla en cada régimen, cuánto apartar cada mes y cuánto le llega a ella. Con una calculadora para simular.',
    categoria: 'Planilla y beneficios',
    subtema: 'Su régimen laboral',
    publicada: '2026-11-23',
    lectura: 6,
    verificada: '2026-11-21',
  },
  {
    nombre: 'Cuánto ganó este mes',
    frase: 'Su ganancia del mes, en qué se fue la plata y si se llevó más de lo que ganó',
    href: '/herramientas/cuanto-gano-este-mes/',
    guia: 'Calculadora de ganancia de su negocio: cuánto ganó este mes',
    resumen: 'Escriba lo que vendió, lo que le costó y sus gastos, y sepa cuánto ganó de verdad este mes, su margen y en qué se fue la plata.',
    categoria: 'Finanzas del negocio',
    subtema: '¿Su negocio gana?',
    publicada: '2026-12-13',
    lectura: 4,
  },
  {
    nombre: 'Precio de venta y margen',
    frase: 'A cuánto vender para que le deje lo que quiere, con o sin IGV',
    href: '/herramientas/precio-y-margen/',
    guia: 'Calculadora de precio de venta: cómo calcular su margen',
    resumen: 'Escriba lo que le cuesta y cuánto quiere ganar, y sepa a cuánto venderlo, con o sin IGV. Y por qué sumar 30 % al costo no es ganar 30 %.',
    categoria: 'Finanzas del negocio',
    subtema: 'Precios',
    publicada: '2026-12-14',
    lectura: 4,
  },
  {
    nombre: 'Compare dos ofertas de trabajo',
    frase: 'Cuánto le queda al mes y cuánto vale su hora, con el pasaje y el viaje',
    href: '/herramientas/compare-dos-ofertas/',
    guia: 'Cómo comparar dos ofertas de trabajo: cuánto le queda y cuánto vale su hora',
    resumen: 'Cómo contar el pasaje, la comida y el tiempo de viaje para saber cuánto le queda de cada oferta, y qué preguntar antes de aceptar.',
    categoria: 'Buscar trabajo',
    subtema: 'Antes de aceptar un trabajo',
    publicada: '2026-12-20',
    lectura: 4,
  },
  {
    nombre: '¿Me conviene ir hasta allá?',
    frase: 'Lo que le queda después del pasaje y lo que gana por cada hora fuera de casa',
    href: '/herramientas/me-conviene-ir-hasta-alla/',
    guia: '¿Me conviene un trabajo lejos? Cuánto le queda después del pasaje',
    resumen: 'Por qué un sueldo más alto lejos de casa puede dejarle menos por hora, cómo medir el pasaje y el viaje, y cómo comparar dos trabajos.',
    categoria: 'Buscar trabajo',
    subtema: 'Antes de aceptar un trabajo',
    publicada: '2026-12-23',
    lectura: 4,
  },
  {
    nombre: 'Aviso a un familiar antes de ir',
    frase: 'El lugar y la hora de su cita de trabajo, para un familiar',
    href: '/herramientas/aviso-a-un-familiar/',
    guia: 'Cómo avisar a un familiar antes de ir a una cita de trabajo',
    resumen: 'Qué decirle a alguien de confianza antes de ir a una entrevista con un negocio que no conoce, y seis comprobaciones antes de salir.',
    categoria: 'Buscar trabajo',
    subtema: 'Antes de una cita de trabajo',
    publicada: '2026-12-20',
    lectura: 3,
  },
  {
    nombre: '¿Cuánto debo vender?',
    frase: 'Cuánto vender al mes y por día para pagar sus gastos o el alquiler que le piden',
    href: '/herramientas/cuanto-debo-vender/',
    guia: '¿Cuánto debo vender al mes para pagar mis gastos y el alquiler?',
    resumen: 'Divida sus gastos fijos entre lo que le deja cada venta y sepa cuánto vender al mes y por día. Con una imagen «Meta del día» para el mostrador.',
    categoria: 'Finanzas del negocio',
    subtema: '¿Su negocio gana?',
    publicada: '2026-12-20',
    lectura: 4,
  },
  {
    nombre: 'Costo de un plato',
    frase: 'Cuánto le cuesta cada porción, con la merma, y cuánto le queda de su precio',
    href: '/herramientas/costo-por-plato/',
    guia: 'Cómo calcular el costo de un plato, con la merma, paso a paso',
    resumen: 'Escriba lo que compró, lo que pagó y lo que usa de cada ingrediente, y sepa cuánto le cuesta cada porción y qué parte de su precio se va en costo.',
    categoria: 'Finanzas del negocio',
    subtema: 'Precios',
    publicada: '2026-12-23',
    lectura: 5,
  },
  {
    nombre: 'Arme su CV sin cuenta',
    frase: 'Su CV en PDF desde el celular, también sin experiencia. No le cuesta nada',
    href: '/herramientas/cv-sin-cuenta/',
    guia: 'Cómo armar su CV en el celular, también si no tiene experiencia',
    resumen: 'Qué poner, qué no, qué escribir si nunca ha trabajado y cómo enviar el PDF por WhatsApp. Se arma tocando, sin cuenta.',
    categoria: 'Buscar trabajo',
    subtema: 'Su CV',
    publicada: '2026-12-21',
    lectura: 3,
  },
  {
    nombre: 'Mensaje para pedir trabajo',
    frase: 'Con el puesto, el turno y su distrito, un mensaje corto para WhatsApp',
    href: '/herramientas/mensaje-para-pedir-trabajo/',
    guia: 'Qué escribir para pedir un puesto por WhatsApp',
    resumen: 'Qué poner y qué no mandar al pedir trabajo, y qué preguntar cuando le responden. Con su mensaje listo para copiar.',
    categoria: 'Buscar trabajo',
    subtema: 'Pedir trabajo',
    publicada: '2026-12-21',
    lectura: 3,
  },
  {
    nombre: 'Revise una oferta antes de responder',
    frase: 'Siete preguntas y una búsqueda de señales de alerta',
    href: '/herramientas/revise-una-oferta/',
    guia: 'Cómo revisar una oferta de trabajo antes de responder',
    resumen: 'Las señales de alerta que ya advirtieron las autoridades, qué hacer si ve una y qué no mandar. Con siete preguntas en su teléfono.',
    categoria: 'Buscar trabajo',
    subtema: 'Antes de una cita de trabajo',
    publicada: '2026-12-21',
    lectura: 3,
  },
  {
    nombre: 'Practique su entrevista',
    frase: 'Las preguntas de su puesto, una por una, y su «hábleme de usted» armado',
    href: '/herramientas/prepare-su-entrevista/',
    guia: 'Preguntas de entrevista de trabajo: cómo practicar sus respuestas',
    resumen: 'Cómo armar su «hábleme de usted», qué preguntan según el puesto, qué llevar y qué preguntar usted, para practicar antes de ir.',
    categoria: 'Buscar trabajo',
    subtema: 'Antes de una cita de trabajo',
    publicada: '2026-12-21',
    lectura: 5,
  },
  {
    nombre: 'Arme su aviso',
    frase: 'Su aviso para WhatsApp y el cartel «Se necesita personal»',
    href: '/herramientas/arme-su-aviso/',
    guia: 'Cómo escribir un aviso de trabajo claro para su negocio',
    resumen: 'Qué poner en el aviso, desde qué sueldo mínimo partir y qué no pedir. Con el texto para WhatsApp y un cartel para imprimir.',
    categoria: 'Su equipo',
    subtema: 'Elegir a quién contratar',
    publicada: '2026-12-21',
    lectura: 3,
  },
  {
    nombre: 'Mensajes de WhatsApp para su negocio',
    frase: 'Su bienvenida, su mensaje fuera de horario, respuestas rápidas y un QR para su vitrina',
    href: '/herramientas/mensajes-de-whatsapp-para-su-negocio/',
    guia: 'Mensajes de WhatsApp para su negocio: bienvenida, respuestas rápidas y QR',
    resumen: 'Qué escribir para que su cliente sepa su horario, cómo pagarle y cuándo llega su pedido, sin escribirlo cada vez. Con su enlace y su QR listos.',
    categoria: 'Marketing y clientes',
    subtema: 'WhatsApp y redes',
    publicada: '2026-12-23',
    lectura: 5,
    verificada: '2026-12-23',
  },
];

/** Un paso del camino de quien busca trabajo: su herramienta y a cuál seguir después. */
export type PasoDeLaBusqueda = {
  href: string;
  /** La herramienta que sigue, en el bloque «Siga con» (src/components/SigaCon.astro). */
  siga: string;
  /** Por qué seguir con esa: una línea, en el momento de la búsqueda en que está la persona. */
  porque: string;
};

/** El camino de quien busca trabajo, en el orden del momento de la búsqueda: el CV, el mensaje, revisar la
    oferta, la entrevista, el aviso a un familiar antes de ir y comparar ofertas. Es el orden del grupo «Para
    buscar trabajo» en /herramientas/ y en /talento/, y cada paso dice a cuál seguir. Ninguna página lo escribe:
    lo leen SigaCon.astro, /herramientas/ y /talento/. pruebas/siga-con.test.mjs exige que cada herramienta del
    grupo esté aquí y enlace al menos a otra. */
export const caminoDeLaBusqueda: PasoDeLaBusqueda[] = [
  { href: '/herramientas/cv-sin-cuenta/', siga: '/herramientas/mensaje-para-pedir-trabajo/', porque: 'Con su CV listo, arme el mensaje para pedir el puesto.' },
  { href: '/herramientas/mensaje-para-pedir-trabajo/', siga: '/herramientas/revise-una-oferta/', porque: 'Cuando le respondan, revise la oferta antes de contestar.' },
  { href: '/herramientas/revise-una-oferta/', siga: '/herramientas/prepare-su-entrevista/', porque: 'Si la oferta pasa la revisión, practique su entrevista.' },
  { href: '/herramientas/prepare-su-entrevista/', siga: '/herramientas/aviso-a-un-familiar/', porque: 'Antes de salir a la cita, avise a alguien a dónde va.' },
  { href: '/herramientas/aviso-a-un-familiar/', siga: '/herramientas/me-conviene-ir-hasta-alla/', porque: 'Si le ofrecen el puesto, vea cuánto le queda después del pasaje.' },
  { href: '/herramientas/me-conviene-ir-hasta-alla/', siga: '/herramientas/compare-dos-ofertas/', porque: 'Si tiene dos ofertas, compárelas lado a lado.' },
  { href: '/herramientas/compare-dos-ofertas/', siga: '/herramientas/revise-una-oferta/', porque: 'Antes de decir que sí, revise la oferta que eligió.' },
];

/** Lo que dice el bloque «Siga con» de las herramientas de quien busca trabajo. */
export const sigaConTextos = {
  titulo: 'Siga con',
  /** El enlace al centro del tema en el sitio (/talento/). */
  todo: 'Todo para buscar trabajo',
} as const;

/** El id del grupo de quien busca trabajo: el ancla /herramientas/#buscar-trabajo. */
export const grupoBuscarTrabajo = 'buscar-trabajo';

/** Los grupos de /herramientas/: a quién le sirve cada una. Sale del tema de la herramienta, en el orden
    de `temas`; la que no sea de otro grupo va en el primero, el del negocio. `primero`: las que van
    delante dentro del grupo, en ese orden; las demás siguen en el orden de la lista. */
const grupos = [
  { id: 'su-negocio', titulo: 'Para su negocio', bajada: 'La caja, el IGV, sus precios y sus ganancias.', temas: [] as NombreTema[], primero: [] as string[] },
  { id: 'su-equipo', titulo: 'Para contratar y pagar', bajada: 'Busque personal y calcule lo que corresponde.', temas: ['Su equipo', 'Planilla y beneficios'] as NombreTema[], primero: ['/herramientas/arme-su-aviso/'] },
  { id: grupoBuscarTrabajo, titulo: 'Para buscar trabajo', bajada: 'No le cuesta nada.', temas: ['Buscar trabajo'] as NombreTema[], primero: caminoDeLaBusqueda.map((p) => p.href) },
];

export function herramientasPorGrupo(lista: Herramienta[] = herramientas) {
  const deOtro = grupos.flatMap((g) => g.temas);
  return grupos.map(({ temas, primero, ...g }) => {
    const suyas = temas.length
      ? temas.flatMap((t) => lista.filter((h) => h.categoria === t))
      : lista.filter((h) => !deOtro.includes(h.categoria));
    const lugar = (h: Herramienta) => (primero.includes(h.href) ? primero.indexOf(h.href) : primero.length);
    return { ...g, herramientas: suyas.map((h, i) => ({ h, i })).sort((a, b) => lugar(a.h) - lugar(b.h) || a.i - b.i).map((x) => x.h) };
  });
}

/** El paso que sigue a una herramienta de quien busca trabajo, con su herramienta; null si no es del camino. */
export function sigaCon(href: string, lista: Herramienta[] = herramientas) {
  const paso = caminoDeLaBusqueda.find((p) => p.href === href);
  const siguiente = paso && lista.find((h) => h.href === paso.siga);
  return paso && siguiente ? { herramienta: siguiente, porque: paso.porque } : null;
}

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** "2026-11-19" → "19 de noviembre de 2026" (sin depender del reloj del visitante). */
export function fechaLarga(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
}

export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** "2026-12-15" → "martes 15 de diciembre de 2026": un plazo, con su día de la semana (sin depender del
    reloj ni de la zona del visitante). */
export function fechaConDia(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number);
  return `${DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()]} ${fechaLarga(iso)}`;
}

/** "2026-11-30" → "30 de noviembre": la fecha de corte en el texto de una página. */
export function diaYMes(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} de ${MESES[m - 1]}`;
}

/** "2027-04-30" → "abril": el mes de una fecha de corte. */
export function mesDe(iso: string): string {
  return MESES[Number(iso.split('-')[1]) - 1];
}
