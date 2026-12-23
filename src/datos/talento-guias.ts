// Las guías para quien busca trabajo (/talento/guias/): lo que se decide y lo que se dice, en UN solo lugar.
// Las piezas viven en src/talento/guias/*.md con el mismo encabezado que en el repositorio del sistema
// (arquitectura/talento/contenidos/LEEME.md, secciones 2 a 4). Aquí están los estados que dejan
// publicar, las frases de la plantilla y la invitación a Talento. La bandera que la prende está
// aparte, en src/datos/talento.ts.

/** Dónde vive la sección. Una pieza se publica en `${seccion.ruta}<su nombre de archivo>/`. */
export const seccion = {
  ruta: '/talento/guias/',
  /** El tema de temas.ts cuyo dibujo ilustra las tarjetas y la portada (las guías no son del blog, no tienen tema propio). */
  dibujoDe: 'Su equipo',
  rotulo: 'Para quien busca trabajo',
  titulo: 'Guías para buscar trabajo',
  descripcion: 'Guías cortas y claras para quien busca trabajo en el Perú: cómo pedirlo, armar su CV, responder en la entrevista y no caer en ofertas falsas.',
  bajada: 'Cómo pedir trabajo, armar su CV y contestar en la entrevista, con ejemplos por oficio. Sin jerga.',
  autor: 'Equipo Coddvisor',
  /** La píldora de cada tarjeta. */
  etiquetaTarjeta: 'Guía',
} as const;

/** Las cuatro frases de `estado`, tal cual (LEEME de Talento, sección 4). */
export const estados = ['borrador', 'verificado', 'con revisor', 'publicado en www'] as const;
/** Solo estas se arman en producción. Un borrador no sale. */
export const estadosPublicables: readonly string[] = ['verificado', 'con revisor', 'publicado en www'];
/** Estados que dicen que una persona de fuera la firmó: piden `revisor` y `revisado`. */
export const estadosConSello: readonly string[] = ['con revisor', 'publicado en www'];
/** Lo que pide `revision` (LEEME de Talento, sección 6). */
export const revisiones = ['ninguna', 'abogado', 'abogado y contador'] as const;

/** Los campos que toda pieza trae en su encabezado. `revisor` y `revisado` (AAAA-MM-DD) se suman cuando alguien la firma. */
export const camposDelEncabezado = [
  'codigo', 'titulo', 'descripcion', 'busca', 'publico', 'ruta', 'estado', 'revision', 'redactado', 'cierto_hasta', 'datos', 'fuentes',
] as const;

/** De dónde viene la visita que llega a Talento (?de=), para contarla sin saber quién es. Una marca por lugar
    del sitio: las herramientas, las guías y los artículos, y el pie, el menú y la portada (una sola, `sitio`).
    Talento solo reconoce las que su catálogo empleo.origen_de_visita ya tiene: sumar una pide allá su migración
    antes de prender la bandera. */
export const marcas = {
  herramienta: 'herramienta',
  articulo: 'articulo',
  sitio: 'sitio',
} as const;

/** Lo que lee la persona en la plantilla y en las franjas. */
export const rotulos = {
  /** La línea del cuerpo que el plugin vuelve un aviso (src/talento/cuerpo.ts). Debe ser igual a la de las piezas. */
  sinRevision: 'Sin revisión externa todavía.',
  /** La franja de la vista previa (TALENTO_VER_BORRADORES=1). Nunca sale en producción. */
  franja: 'Borrador: no publicar',
  borradorEtiqueta: 'Borrador',
  franjaExplicacion: 'Vista previa: esta guía no está publicada y los buscadores no la guardan.',
  cierto: 'Cierto hasta',
  fuentes: 'Fuentes que leímos',
  leida: 'leída el',
  volver: 'Volver a las guías',
  siga: 'Siga leyendo',
  enEstaPagina: 'En esta página',
  /** Lo que dice la plantilla de cada grado de revisión (src/talento/reglas.ts, grado()). */
  grado: {
    borrador: 'Borrador. Todavía nadie la contrastó con sus fuentes ni la revisó.',
    sinRevision: 'Sin revisión externa todavía. La leyó el equipo de Coddvisor contra las fuentes de abajo; no la ha firmado un abogado ni un contador.',
    /** La misma, cuando la pieza no cita fuentes: son consejos y no hay nada «abajo» contra qué leerla. */
    sinRevisionSinFuentes: 'Sin revisión externa todavía. La leyó el equipo de Coddvisor; son consejos de Coddvisor y no la ha firmado un abogado ni un contador.',
    revisionLegal: 'Revisión legal de',
    revisionLegalYContable: 'Revisión legal y contable de',
  },
  /** La invitación a Talento: se pinta solo con la bandera prendida (src/datos/talento.ts). */
  invitacion: {
    texto: 'Postule a avisos con sueldo y horario a la vista en Coddvisor Talento. Postular no le cuesta nada.',
    enlace: 'Ver los avisos en Coddvisor Talento',
    /** Cómo la nombra un lector de pantalla. */
    nombre: 'Invitación a Coddvisor Talento',
    /** De dónde viene la visita que llega a Talento, para medirla. */
    de: marcas.herramienta,
  },
  /** El cierre de «Arme su aviso», que le habla al dueño: publicar su aviso en Talento. Se pinta solo con la
      bandera prendida (src/components/InvitacionPublicar.astro); antes, la herramienta no promete Talento. */
  publicar: {
    texto: 'Publique este aviso en Coddvisor Talento, donde lo ve quien busca trabajo. Publicar no le cuesta nada.',
    enlace: 'Publicar mi aviso en Coddvisor Talento',
    nombre: 'Publicar su aviso en Coddvisor Talento',
    /** La página de Talento donde se publica un aviso (ya existe allá). */
    ruta: 'avisos/nuevo',
    de: marcas.herramienta,
  },
  /** La entrada del pie. Con la bandera apagada es texto «En desarrollo»; prendida, un enlace. */
  pie: { apagada: 'Talento', prendida: 'Coddvisor Talento' },
} as const;
