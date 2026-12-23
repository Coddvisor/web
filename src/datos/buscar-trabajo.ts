// Buscar trabajo y contratar en el sitio: lo que dicen la página /talento/, la franja de la portada y el pie,
// en UN solo lugar. El orden de las herramientas de quien busca trabajo vive en src/datos/herramientas.ts
// (caminoDeLaBusqueda); las guías, en src/talento/guias/ (src/datos/talento-guias.ts); la bandera de
// Coddvisor Talento, en src/datos/talento.ts.
//
// Nada de esto enlaza a talento.coddvisor.com: mientras Talento no abra del todo (decisión 5 de la
// fundadora), el sitio no manda a nadie a una bolsa cerrada, no junta contactos y no tiene lista de espera.
// Lo que se prende con la bandera vive en src/talento/enlaces.ts.

/** La página /talento/ del sitio: el centro del tema empleo, para quien busca trabajo y para el negocio que contrata. */
export const centro = {
  ruta: '/talento/',
  /** Cómo la nombran el pie y el blog. */
  nombre: 'Guías para buscar trabajo',
  rotulo: 'Buscar trabajo y contratar',
  titulo: 'Para buscar trabajo y para contratar, sin vueltas.',
  /** La pestaña y Google. */
  tituloPestana: 'Herramientas y guías para buscar trabajo y para contratar | Coddvisor',
  descripcion: 'Arme su CV, su mensaje y revise una oferta antes de responder. Y si tiene un negocio, arme un aviso de trabajo claro. Sin registrarse.',
  bajada: 'Herramientas y guías para quien busca trabajo en el Perú y para el negocio que busca a alguien. Se usan aquí mismo, sin registrarse. No le cuesta nada.',
  busca: {
    titulo: 'Para quien busca trabajo',
    bajada: 'En el orden en que se usan: su CV, su mensaje, la oferta, la entrevista, el aviso a un familiar y la comparación.',
    guias: 'Guías',
    /** Mientras ninguna guía esté publicada. */
    sinGuias: 'Las guías para buscar trabajo se están revisando antes de publicarse. Mientras tanto, las herramientas de arriba ya se pueden usar.',
  },
  negocio: {
    titulo: 'Para su negocio',
    bajada: 'Arme un aviso claro, responda a quienes postulan y reciba bien a quien empieza.',
  },
  /** Coddvisor Talento todavía no abre: se dice, sin formulario, sin lista de espera y sin enlace. */
  enPreparacion: {
    nombre: 'Coddvisor Talento',
    texto: 'Avisos de trabajo de negocios del Perú, con el sueldo y el horario a la vista. Todavía no se puede publicar ni postular: cuando abra, lo verá aquí.',
  },
  /** Los artículos del blog para el negocio que contrata, en el orden en que se leen. */
  articulosParaContratar: [
    '/blog/cartel-se-necesita-personal/',
    '/blog/responder-a-quienes-postulan/',
    '/blog/entrevista-corta-y-justa/',
    '/blog/primer-dia-de-su-nuevo-integrante/',
    '/blog/que-se-quede-despues-del-primer-mes/',
  ],
  /** La herramienta del dueño que va primero en «Para su negocio». */
  herramientaDelNegocio: '/herramientas/arme-su-aviso/',
} as const;

/** La franja «¿Busca trabajo?» de la portada: lleva al grupo de quien busca trabajo en /herramientas/. */
export const franjaPortada = {
  titulo: '¿Busca trabajo?',
  texto: 'Arme su CV, su mensaje y revise ofertas. No le cuesta nada.',
  enlace: 'Ver las herramientas para buscar trabajo',
} as const;

/** En el tema «Buscar trabajo» del blog: el enlace al centro del tema. */
export const enlaceDelBlog = { tema: 'Buscar trabajo', texto: 'Todo para buscar trabajo' } as const;
