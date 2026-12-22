// «Revise una oferta antes de responder»: todo lo que la herramienta dice y asume, en UN solo lugar.
// De aquí salen la página (src/pages/herramientas/revise-una-oferta.astro), la cuenta
// (public/herramientas/revise-oferta-cuenta.js, que recibe `paraElNavegador` en window.CODDVISOR_REVISE)
// y las pruebas (pruebas/revise-oferta.test.mjs).
//
// Las siete preguntas y sus señales son las de la guía «Señales de una oferta de trabajo falsa» de Talento
// (TAL-G-02, arquitectura/talento/contenidos/guias/senales-de-una-oferta-falsa.md en Coddvisor/coddvisor).
// Desde el 22-dic-2026 se suman señales propias (claves y códigos en la pregunta 4, y `otrasSenales`): la
// guía todavía no las trae y siempre se dicen de Coddvisor, nunca de una autoridad. Las alertas oficiales que cita son las mismas de «Aviso a un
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
  /** Lo de la pregunta que la alerta citada no dice: se escribe junto a la fuente, para no atribuírselo. */
  propio?: string;
  /** Palabras de la guía que se buscan en el mensaje pegado, sin importar tildes, mayúsculas, plural (-s o
      -es) ni las «letras» en negrita o cursiva que se usan en redes. */
  palabras: string[];
  /** Lo que una palabra suelta no alcanza a ver. `re` se prueba contra el mensaje ya sin tildes ni
      mayúsculas; `palabra` es lo que se muestra (nunca lo que la persona pegó). */
  patrones?: { palabra: string; re: string }[];
};

// Piezas de las expresiones de abajo (sin tildes ni mayúsculas).
const PIDEN = '(dict(a|e)(me|nos)?|reenvi(a|e)(me|nos)?|envie(me|nos)?|enviar(me|nos)?|mande(me|nos)?|mandar(me|nos)?|manda(me|nos)?|pasame|paseme|pasenos|diga(me|nos)?|dime|deme|dame|indique(me|nos)?|comparta|comparte|brinde(nos)?|ingrese|adjunte|necesitamos)';
const MONTO = '(s/\\.? ?\\d+|\\d+ ?(nuevos )?soles)';
const COBRABLE = '(inscripcion|matricula|carnet|uniforme|curso|derecho|cuota|tramite|capacitacion|fotocheck|ficha|kit|implementos)';

export const preguntas: Pregunta[] = [
  {
    id: 'dinero',
    texto: '¿Le piden dinero para darle el puesto?',
    corta: 'Le piden dinero',
    detalle: 'El Ministerio de Trabajo advierte que una de las principales señales es que pidan depósitos de dinero para darle el puesto. La Autoridad Nacional de Protección de Datos Personales advierte de cobros por un «curso obligatorio» antes de contratar. Puede llamarse depósito, inscripción, curso, uniforme, trámite o una suma para «invertir».',
    fuentes: ['trabajo-10', 'trabajo-11', 'datos'],
    palabras: ['depósito', 'depositar', 'deposite', 'deposita', 'depositen', 'transferencia', 'transferir', 'transfiera', 'Yape', 'yapear', 'yapee', 'yapéame', 'yapéanos', 'Plin', 'inscripción', 'curso', 'uniforme', 'trámite', 'invertir', 'invierta', 'inversión', 'pago previo', 'abonar', 'abone', 'abono', 'matrícula', 'yapearme', 'yapearnos', 'yapéeme', 'yapeen', 'yapeo'],
    patrones: [
      { palabra: 'cancelar o pagar una suma', re: `\\b(cancelar|cancele|cancela|pagar|pague|paguen|abona) (la suma de |el monto de |un monto de |solo |unos )?${MONTO}` },
      { palabra: 'cancelar o pagar para entrar', re: `\\b(cancelar|cancele|cancela|pagar|pague|paguen) ((antes|primero|previamente) )?(el |la |los |las |su |sus |tu |tus |por el |por la )${COBRABLE}` },
      { palabra: 'un costo en soles', re: `\\b(costo|cuesta|cuota|valor|precio)\\b(?! (del?|de la|de los|de las) (menu|almuerzo|desayuno|refrigerio|plato|pasaje|producto)s?\\b)[^.;]{0,25}?${MONTO}` },
      { palabra: 'una suma en soles', re: `${MONTO} (por|para) (el |la |los |las |su |sus |tu |tus )?(${COBRABLE}|reservar|asegurar|separar)` },
      { palabra: 'una garantía en soles', re: `\\bgarantia\\b[^.;]{0,20}?${MONTO}|${MONTO} (de|como|en) garantia\\b` },
      { palabra: 'adelantar una suma', re: `\\badelant(a|e|ar|en) ${MONTO}` },
      { palabra: 'enviar una suma', re: `\\b(envie|envia|envieme|enviame|envienos|envianos|mande|manda|mandeme|mandame|mandenos|mandanos) ${MONTO}` },
      // El carnet de sanidad es un requisito corriente, y el de extranjería es un documento (pregunta 4).
      { palabra: 'carnet', re: '\\bcarnet\\b(?! de (sanidad|extranjeria|salud))(?<!foto( tamano)? carnet)' },
    ],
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
    texto: '¿Le piden claves, códigos o fotos de sus documentos o tarjeta, o sus datos por un enlace que no conoce?',
    corta: 'Piden sus claves, documentos o datos',
    detalle: 'El Ministerio de Trabajo avisa de pedidos de datos por enlaces sospechosos. Por ejemplo (ejemplos nuestros): su DNI, su domicilio o los datos de su cuenta. Además, es criterio de Coddvisor: no dé sus claves ni el código que le llega al celular, y no mande por chat fotos de su tarjeta, DNI, carnet de extranjería o pasaporte.',
    fuentes: ['trabajo-10', 'trabajo-11'],
    propio: 'La alerta habla de enlaces; lo de claves, códigos y fotos es de Coddvisor',
    palabras: ['DNI', 'número de cuenta', 'cuenta bancaria', 'datos de su cuenta', 'datos de tu cuenta', 'CCI', 'formulario', 'pasaporte', 'carnet de extranjería', 'contraseña', 'clave secreta', 'clave dinámica', 'CVV'],
    patrones: [
      { palabra: 'una clave', re: `\\b${PIDEN} [^.;]{0,25}?\\bclaves?\\b|\\b(su|tu) clave\\b|\\bclave (de|del) (su |tu )?(yape|plin|tarjeta|banco|cajero|internet|cuenta|sol)\\b` },
      { palabra: 'un código del celular', re: `\\bcodigo (de (verificacion|seguridad|confirmacion|\\d+ (numeros|digitos))|sms|que (le|te) (llego|llega|llegara|va a llegar|enviamos|mandamos|enviaron))|\\b${PIDEN} (el|ese|un) codigo\\b(?! (del? )?(puesto|aviso|postulacion|vacante))|\\b(llego|llega|llegara) (un|el) codigo\\b` },
      { palabra: 'un PIN', re: `\\b${PIDEN} [^.;]{0,15}?\\bpin\\b|\\bpin que (le|te) (llego|llega|llegara|enviamos|mandamos|enviaron)` },
      { palabra: 'su tarjeta', re: '\\b(foto|fotos|numero|datos) (de|del) (su |tu |la )?tarjeta\\b(?! de (propiedad|presentacion|sanidad))' },
      { palabra: 'foto de un documento', re: '\\bfotos? (de|del|a) (su |tu |el |la )?(documento|carnet de extranjeria)\\b' },
    ],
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

/** Un enlace dentro del mensaje: se avisa que lo hay, sin repetirlo. La última parte ve una dirección
    escrita sin «http» (negocio.pe, algo.online/registro), y no un correo (lo que va después de «@»).
    El mensaje va en minúsculas y en WhatsApp se pega el punto («nosotros.Online»): las terminaciones que
    también son palabras o programas (online, top, asp.net) solo cuentan si les sigue «/». */
const TERMINACIONES = '(com|pe|org|info|xyz|site|shop|ly|gle)';
const CON_BARRA = '(net|online|top|link|click|live|vip|work|app|io)';
export const enlaces = {
  patron: `(https?://|www\\.|\\b(wa\\.me|wa\\.link|t\\.me|bit\\.ly|cutt\\.ly|tinyurl\\.com|forms\\.gle|is\\.gd|t\\.co|goo\\.gl)\\b|(^|[^@a-z0-9._-])([a-z0-9-]+\\.)+(${TERMINACIONES}(?![a-z0-9@-]|\\.[a-z0-9]*@)|${CON_BARRA}/))`,
  palabra: 'un enlace',
  pregunta: 'datos',
};

/** Frases que se quitan antes de buscar, para no alarmar de más: el negocio dice que no cobra, es él quien
    paga, o «depósito» es un almacén. Solo se quita la frase: lo demás del mensaje se sigue mirando.
    Una negación se alarga solo con «ni» u «o», nunca con coma o «y», y lo que lleva un precio al lado no
    se quita: «no cobramos inscripción, curso S/ 100» sí cobra. */
const CONCEPTO = '(depositos?|pagos?|dinero|cobros?|inscripcion(es)?|cuotas?|cursos?|uniformes?|carnet|matricula|tramites?|adelantos?|claves?|codigos?|nada)';
const SIN_PRECIO = `(?![ :=-]*((de|a|por|solo|es) )*${MONTO})`;
const DETERMINANTE = '((ningun|ninguna|ningun tipo de|el|la|los|las|un|una|su|sus|tu|tus|por|de) )*';
const Y_TAMPOCO = `(,? (ni|o) ((pedimos|cobramos|solicitamos|exigimos) )?${DETERMINANTE}${CONCEPTO}\\b${SIN_PRECIO})*`;
const MEDIOS = '(yape|plin|transferencia|deposito)( (o|y) (yape|plin|transferencia|deposito))?';
export const neutras: string[] = [
  `\\b(no|nunca|jamas) (le |te |les )?(pedimos|pediremos|cobramos|cobraremos|solicitamos|exigimos|requerimos|(vamos|va) a (pedir|cobrar|solicitar)|se pide|se piden|se cobra|se solicita|se exige|se requiere|hay que pagar|tiene que pagar|debe pagar|necesita pagar|paga|pague|deposite|comparta|compartas|compartan|entregue|envie|mande) ${DETERMINANTE}(${CONCEPTO}|${MONTO})\\b${SIN_PRECIO}${Y_TAMPOCO}`,
  `\\bsin (ningun |ninguna )?(cobros?|pagos?|costos?|inscripcion|depositos?|cuotas?)\\b${SIN_PRECIO}${Y_TAMPOCO}`,
  `\\b(pagamos|pagaremos|abonamos|depositamos|cancelamos|yapeamos)\\b([^.;,!?]{0,30}?\\b(por|via|con|en|mediante) ${MEDIOS})?`,
  // Solo el sueldo: «el pago es por Yape», a secas, puede ser lo que paga quien postula.
  `(?<!\\b(haga|hacer|realice|realizar|envie|previo) (el |un |su )?)\\b(sueldo( (semanal|quincenal|mensual|diario))?|(pago|paga) (semanal|quincenal|mensual|diario)) (es |se hace |se realiza )?(por|via|mediante) ${MEDIOS}(?! de (s/|\\d))(?![^.;!?]{0,40}?\\b(postul|inscri|garantia|derecho))`,
  `\\b(voy|vamos|va|van) a (pagar|abonar|depositar|cancelar)(le|te)?\\b`,
  '\\bdeposito de (mercaderia|mercancia|productos|materiales|bebidas|abarrotes|carga)\\b',
  '\\b(en el|en nuestro|ayudante de|auxiliar de|encargado de|jefe de|personal de) deposito\\b(?! (de (s/|\\d|dinero|garantia)|a (la |nuestra )?cuenta|previo|por))',
];

/** Señales que no son de ninguna de las siete preguntas. Son criterio de Coddvisor, no de una autoridad.
    Cada grupo de `grupos` avisa si TODAS sus expresiones aparecen en el mensaje. */
export type Senal = { id: string; palabra: string; consejo: string; grupos: string[][] };
export const otrasSenales: Senal[] = [
  {
    id: 'cuenta',
    palabra: 'prestar su cuenta',
    consejo: 'No preste su cuenta, su Yape ni su Plin, ni reciba dinero para pasarlo a otra persona. Puede ser dinero de una estafa a nombre de usted.',
    grupos: [
      ['\\b(reciba|recibir|recibe|recibira|recibiras)\\b[^.;]{0,30}?\\b(transferencias?|depositos?|dinero|pagos)\\b', '\\b(reenvi\\w*|retransfi\\w*|(envi|transfi|deposi|devuelv|devolv|pas)\\w* (a otra|a otras|el dinero|el resto|a la (cuenta )?que (te|le))|quedandose con|se queda con)'],
      ['\\b(preste(nos|me)?|prestes|prestar(nos|me)?|presta(nos|me)?|alquil\\w+) (su|tu) (cuenta|yape|plin)\\b'],
      ['\\b(usar|usaremos|utilizar|utilizaremos) (su|tu) (cuenta|yape|plin)\\b'],
    ],
  },
  {
    id: 'tareas',
    palabra: 'pago por tareas o «me gusta»',
    consejo: 'Desconfíe del pago por dar «me gusta», ver videos o calificar. Suelen pagar un poco al inicio y luego pedirle que ponga dinero.',
    grupos: [
      ['\\b(gan[ae]\\w*|cobr[ae]\\w*|pagan|pago)\\b', '\\b((por|dando|das|dar) (cada )?(likes?|me gusta|resenas?)|(viendo|ver|mirando) videos|calificando|calificar (hoteles|productos|videos|aplicaciones|apps))\\b'],
      ['\\btareas? ((sencillas?|simples?|faciles|diarias?) )?(en linea|online|por (whatsapp|telegram)|desde (su|tu) celular)\\b'],
    ],
  },
  {
    id: 'viaje',
    palabra: 'viaje urgente con gastos pagados',
    consejo: 'Antes de viajar, compruebe el negocio y la dirección, y avise a alguien. No entregue sus documentos.',
    grupos: [
      ['\\b(viaje|viajar|viajes)\\b', '\\b(urgente|inmediat\\w+|hoy mismo|manana mismo|salida (hoy|manana))\\b', '\\btodo pagado\\b|\\bgastos (pagados|cubiertos|incluidos)\\b|\\bpasajes? (pagados?|incluidos?)\\b|\\b(pagamos|cubrimos|cancelamos) (sus |los |el |su )?(pasajes?|gastos)\\b'],
      ['\\b(viaje|viajar)\\b', '\\btodo pagado\\b'],
    ],
  },
  {
    id: 'fotos',
    palabra: 'fotos personales',
    consejo: 'No mande fotos suyas de cuerpo entero, en ropa de baño ni íntimas para postular.',
    grupos: [
      ['\\bfotos? ((suyas?|tuyas?) )?(de (su |tu )?cuerpo (entero|completo)|personales|en (bikini|ropa de bano|ropa interior|traje de bano)|sin ropa|intimas)\\b'],
    ],
  },
];

/** De dónde sale una pregunta: cada autoridad con sus fechas, o «Pregunta de Coddvisor». */
export function fuenteDe(p: Pregunta): string {
  const de = p.fuentes.map((id) => fuentes.find((f) => f.id === id)!);
  if (!de.length) return lista.nuestra;
  const oficial = [...new Set(de.map((f) => f.autoridad))]
    .map((autoridad) => lista.fuente
      .replace('{autoridad}', autoridad)
      .replace('{cuando}', fechasJuntas(de.filter((f) => f.autoridad === autoridad).map((f) => f.fecha))));
  return (p.propio ? [...oficial, p.propio] : oficial).join('. ');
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
  otra: '«{palabra}»: {consejo}',
};

/** Qué hacer si algo salió «sí» (de la misma guía). `propio` marca lo que es consejo de Coddvisor. */
export const queHacer = [
  { titulo: 'No pague y no envíe nada.', texto: 'Ni claves, ni códigos, ni foto de su DNI, ni su dirección. Un negocio de verdad puede esperar un día.', propio: true },
  { titulo: 'Compruebe por otro camino.', texto: 'Busque usted al negocio, en un mapa o preguntando en la zona. No use el teléfono ni el enlace del mensaje.', propio: false },
  { titulo: 'Si no puede comprobar que el local existe, no vaya.', texto: 'Si existe y decide ir, que sea de día, a un local abierto al público. Avise a alguien dónde estará y a qué hora. No suba a un vehículo que le ofrezcan.', propio: true },
  { titulo: 'Guarde capturas.', texto: 'Del aviso, del número y de lo que le pidieron. Sirven si luego denuncia.', propio: false },
];

/** A dónde denunciar. Solo lo leído el 22-dic-2026 en una fuente oficial; lo que la guía TAL-G-02 marca
    [POR CONFIRMAR] y no se volvió a leer (denuncia virtual de SUNAFIL, 0800-16872, correo de Datos
    Personales) no se publica. */
export const leidasLasDenuncias = '2026-12-22';
export const denuncias = [
  {
    id: '1818',
    caso: 'Le cobraron, lo estafaron o sospecha de trata de personas (engañar a alguien para explotarlo)',
    canal: 'Línea 1818 del Ministerio del Interior. No le cuesta nada y atiende las 24 horas, todos los días. También en denuncias.mininter.gob.pe.',
    ir: [{ texto: 'Llamar al 1818', href: 'tel:1818' }, { texto: 'Abrir el portal de denuncias', href: 'https://denuncias.mininter.gob.pe' }],
    // https://elperuano.pe/noticia/310769 (10-dic-2026): 1818 gratuito, 24 horas, estafas y trata, portal.
    fuente: { nombre: 'El Peruano', fecha: '2026-12-10', url: 'https://elperuano.pe/noticia/310769-por-una-navidad-y-ano-nuevo-seguros-mininter-recuerda-que-puedes-denunciar-hechos-delictivos-en-la-linea-1818' },
  },
  {
    id: '105',
    caso: 'Necesita a la policía ahora',
    canal: 'Llame al 105 de la Policía Nacional o vaya a la comisaría más cercana. La línea 1818 es para denunciar.',
    ir: [{ texto: 'Llamar al 105', href: 'tel:105' }],
    // https://elperuano.pe/noticia/310599 (8-dic-2026): 105 para intervención policial inmediata.
    fuente: { nombre: 'El Peruano', fecha: '2026-12-08', url: 'https://elperuano.pe/noticia/310599-a-que-numero-llamar-en-una-emergencia-conoce-las-lineas-gratuitas-del-mininter-para-fin-de-ano' },
  },
  {
    id: 'sunafil',
    caso: 'Sospecha de trabajo forzoso',
    canal: 'Aplicación «SOS Alerta Sunafil» (Android) o aplicativosweb7.sunafil.gob.pe/si.alerta/. Se puede avisar sin dar su nombre.',
    ir: [{ texto: 'Abrir la página de SOS Alerta', href: 'https://aplicativosweb7.sunafil.gob.pe/si.alerta/' }],
    // https://elperuano.pe/noticia/305493 (25-sep-2026): app, página y aviso anónimo.
    fuente: { nombre: 'El Peruano', fecha: '2026-09-25', url: 'https://elperuano.pe/noticia/305493' },
  },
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
  neutras,
  otras: otrasSenales.map(({ id, palabra, consejo, grupos }) => ({ id, palabra, consejo, grupos })),
  preguntas: preguntas.map(({ id, corta, palabras, patrones }) => ({ id, corta, palabras, patrones: patrones ?? [] })),
};
