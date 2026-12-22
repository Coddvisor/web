// «Arme su CV sin cuenta» (/herramientas/cv-sin-cuenta/): todo lo que la herramienta dice, ofrece y
// limita, en UN solo lugar. La página lo pinta, se lo pasa al programa (window.CODDVISOR_CV) y las
// pruebas lo leen. Ni la página ni los programas traen un oficio, un tope ni un aviso escrito a mano.
//
// (Sin importar nada: Node lo carga tal cual en las pruebas y Astro lo entiende igual.)
// Promete: lo que la persona escribe nunca sale de su teléfono. No se piden DNI, foto, fecha de
// nacimiento, estado civil ni sexo. Nada se guarda si ella no toca «Guardar en este teléfono».
// Asume: el CV es el mismo de Coddvisor Talento (RF-TAL-29 de Coddvisor/coddvisor,
// aplicaciones/talento/src/cv/): los mismos caminos («he trabajado» y «sin experiencia»), los mismos
// topes (topes.json), los mismos códigos y frases de oficios, horarios, tiempos, estudios y tareas
// (generado/cv.json, el Perú), los mismos títulos del PDF (textos/catalogo/es-PE/talento-cv.json), una
// hoja A4 y letras estándar. Si Talento cambia alguno, cámbielo aquí también.

export type Opcion = { codigo: string; texto: string };
export type Oficio = { codigo: string; nombre: string; tareas: Opcion[] };
export type Hecho = { codigo: string; pregunta: string; tareas: Opcion[] };

const opciones = (pares: [string, string][]): Opcion[] => pares.map(([codigo, texto]) => ({ codigo, texto }));
const oficio = (codigo: string, nombre: string, tareas: [string, string][]): Oficio => ({ codigo, nombre, tareas: opciones(tareas) });

/** Los topes. `celularMinimo` no frena: solo pide revisar un número que parece incompleto. */
export const topes = {
  trabajos: 3,
  tareasPorTrabajo: 6,
  propiasPorTrabajo: 2,
  letrasPorPropia: 120,
  letrasDelNombre: 120,
  letrasDelDistrito: 120,
  letrasDelLugar: 60,
  numerosDelCelular: 15,
  celularMinimo: 9,
};

/** Las tarjetas de «Otro oficio» y de un oficio sin las suyas. */
export const generales: Opcion[] = opciones([
  ['atendi_personas_amabilidad', 'Atendí a las personas con amabilidad'],
  ['cumpli_horarios_turnos', 'Cumplí mis horarios y mis turnos'],
  ['trabaje_equipo_companeros', 'Trabajé en equipo con mis compañeros'],
  ['segui_indicaciones_encargado', 'Seguí las indicaciones de mi encargado'],
  ['ordene_limpie_lugar', 'Ordené y limpié mi lugar de trabajo'],
  ['mantuve_buen_estado', 'Mantuve en buen estado las herramientas y los materiales'],
  ['cargue_movi_cosas', 'Cargué y moví cosas pesadas'],
  ['aprendi_tareas_nuevas', 'Aprendí tareas nuevas con rapidez'],
]);

export const oficios: Oficio[] = [
  oficio('tienda', 'Tienda o bodega', [
    ['atendi_clientes_mostrador', 'Atendí a los clientes en el mostrador'],
    ['cobre_di_vuelto', 'Cobré y di el vuelto'],
    ['acomode_mercaderia_estantes', 'Acomodé la mercadería en los estantes'],
    ['recibi_pedidos_revise', 'Recibí los pedidos y los revisé'],
    ['conte_stock_avise', 'Conté el stock y avisé lo que faltaba'],
    ['puse_precios_cada', 'Puse los precios en cada producto'],
    ['mantuve_limpia_ordenada', 'Mantuve limpia y ordenada la tienda'],
    ['abri_cerre_local', 'Abrí y cerré el local'],
  ]),
  oficio('cocina', 'Cocina', [
    ['pique_prepare_ingredientes', 'Piqué y preparé ingredientes'],
    ['cocine_platos_menu', 'Cociné platos del menú'],
    ['lave_vajilla_ollas', 'Lavé vajilla y ollas'],
    ['mantuve_limpia_cocina', 'Mantuve limpia la cocina'],
    ['recibi_guarde_productos', 'Recibí y guardé los productos'],
    ['arme_pedidos_para', 'Armé los pedidos para llevar'],
    ['respete_higiene_al', 'Respeté la higiene al manipular alimentos'],
    ['servi_presente_platos', 'Serví y presenté los platos'],
  ]),
  oficio('mesas', 'Atención en mesas', [
    ['recibi_clientes_les', 'Recibí a los clientes y les busqué mesa'],
    ['tome_pedidos', 'Tomé los pedidos'],
    ['servi_platos_bebidas', 'Serví platos y bebidas'],
    ['limpie_prepare_mesas', 'Limpié y preparé las mesas'],
    ['cobre_cuenta', 'Cobré la cuenta'],
    ['explique_carta_respondi', 'Expliqué la carta y respondí dudas'],
    ['lleve_pedidos_cocina', 'Llevé los pedidos a la cocina'],
    ['atendi_varias_mesas', 'Atendí varias mesas a la vez'],
  ]),
  oficio('caja', 'Caja', [
    ['cobre_efectivo_tarjeta', 'Cobré en efectivo, con tarjeta y con billeteras digitales'],
    ['di_vuelto_sin', 'Di el vuelto sin errores'],
    ['cuadre_caja_al', 'Cuadré la caja al cerrar'],
    ['entregue_boletas_facturas', 'Entregué boletas y facturas'],
    ['respondi_consultas_precios', 'Respondí consultas de precios'],
    ['revise_billetes_fueran', 'Revisé que los billetes fueran buenos'],
    ['anote_ventas_dia', 'Anoté las ventas del día'],
    ['atendi_clientes_fila', 'Atendí a los clientes en la fila'],
  ]),
  oficio('reparto', 'Reparto', [
    ['entregue_pedidos_domicilio', 'Entregué pedidos a domicilio'],
    ['conoci_rutas_distritos', 'Conocí las rutas y los distritos'],
    ['reparti_moto_bicicleta', 'Repartí en moto, en bicicleta o a pie'],
    ['cobre_contra_entrega', 'Cobré contra entrega'],
    ['revise_pedido_estuviera', 'Revisé que el pedido estuviera completo'],
    ['lleve_mercaderia_sin', 'Llevé la mercadería sin dañarla'],
    ['cumpli_horarios_entrega', 'Cumplí los horarios de entrega'],
    ['anote_entregue', 'Anoté lo que entregué'],
  ]),
  oficio('almacen', 'Almacén', [
    ['recibi_mercaderia_revise', 'Recibí la mercadería y la revisé con la guía'],
    ['ordene_productos_por', 'Ordené los productos por tipo y por fecha'],
    ['cargue_descargue_camiones', 'Cargué y descargué camiones'],
    ['hice_conteo_inventario', 'Hice el conteo de inventario'],
    ['prepare_pedidos_para', 'Preparé los pedidos para despachar'],
    ['rotule_cajas', 'Rotulé las cajas'],
    ['use_carretilla_montacargas', 'Usé carretilla o montacargas'],
    ['mantuve_limpio_almacen', 'Mantuve limpio el almacén'],
  ]),
  oficio('limpieza', 'Limpieza', [
    ['limpie_pisos_vidrios', 'Limpié pisos, vidrios y baños'],
    ['ordene_desinfecte_ambientes', 'Ordené y desinfecté los ambientes'],
    ['use_productos_limpieza', 'Usé productos de limpieza con precaución'],
    ['recogi_saque_basura', 'Recogí y saqué la basura'],
    ['repuse_jabon_papel', 'Repuse jabón, papel y otros insumos'],
    ['limpie_cocinas_equipos', 'Limpié cocinas y equipos'],
    ['deje_local_listo', 'Dejé el local listo antes de abrir'],
    ['segui_lista_tareas', 'Seguí una lista de tareas por turno'],
  ]),
  oficio('panaderia', 'Panadería', [
    ['amase_forme_pan', 'Amasé y formé el pan'],
    ['hornee_pan_pasteles', 'Horneé pan y pasteles'],
    ['prepare_masas_rellenos', 'Preparé masas y rellenos'],
    ['atendi_mostrador_panaderia', 'Atendí el mostrador de la panadería'],
    ['empaque_pan_pedidos', 'Empaqué el pan y los pedidos'],
    ['limpie_horno_equipos', 'Limpié el horno y los equipos'],
    ['controle_tiempo_calor', 'Controlé el tiempo y el calor del horno'],
    ['recibi_pese_insumos', 'Recibí y pesé los insumos'],
  ]),
  oficio('ventas', 'Ventas', [
    ['ofreci_productos_clientes', 'Ofrecí productos a los clientes'],
    ['explique_precios_caracteristicas', 'Expliqué precios y características'],
    ['cerre_ventas_cobre', 'Cerré ventas y cobré'],
    ['atendi_clientes_por', 'Atendí clientes por mensaje o por teléfono'],
    ['visite_clientes_para', 'Visité clientes para ofrecerles productos'],
    ['lleve_registro_ventas', 'Llevé el registro de mis ventas'],
    ['arme_vitrinas_exhibidores', 'Armé vitrinas y exhibidores'],
    ['volvi_contactar_clientes', 'Volví a contactar a clientes'],
  ]),
  { codigo: 'otro', nombre: 'Otro oficio', tareas: generales },
];

export const tiempos: Opcion[] = opciones([
  ['menos_3_meses', 'Menos de 3 meses'],
  ['n_3_6_meses', 'De 3 a 6 meses'],
  ['n_6_meses_1', 'De 6 meses a 1 año'],
  ['n_1_3_anos', 'De 1 a 3 años'],
  ['mas_3_anos', 'Más de 3 años'],
]);

export const estudios: Opcion[] = opciones([
  ['primaria', 'Primaria'],
  ['secundaria_incompleta', 'Secundaria incompleta'],
  ['secundaria_completa', 'Secundaria completa'],
  ['tecnico_curso_terminado', 'Técnico, en curso o terminado'],
  ['universitario_curso_terminado', 'Universitario, en curso o terminado'],
]);

export const horarios: Opcion[] = opciones([
  ['mananas', 'Mañanas'],
  ['tardes', 'Tardes'],
  ['noches', 'Noches'],
  ['madrugadas', 'Madrugadas'],
  ['fines_semana', 'Fines de semana'],
]);

/** «No tengo experiencia»: cuatro preguntas sobre hechos. Se guarda la tarea, nunca para quién se hizo. */
export const hechos: Hecho[] = [
  { codigo: 'vender', pregunta: '¿Ha vendido algo?', tareas: opciones([
    ['vendi_cosas_puesto', 'Vendí cosas en un puesto o en la calle'],
    ['vendi_por_mensajes', 'Vendí por mensajes o por redes'],
    ['vendi_comida_postres', 'Vendí comida o postres'],
    ['vendi_ropa_articulos', 'Vendí ropa o artículos usados'],
    ['cobre_di_vuelto', 'Cobré y di el vuelto'],
    ['lleve_cuenta_vendi', 'Llevé la cuenta de lo que vendí'],
  ]) },
  { codigo: 'atender', pregunta: '¿Ha atendido a personas?', tareas: opciones([
    ['atendi_clientes_visitas', 'Atendí a clientes o a visitas'],
    ['recibi_oriente_personas', 'Recibí y orienté a las personas'],
    ['conteste_llamadas_mensajes', 'Contesté llamadas o mensajes'],
    ['ayude_encontrar_buscaban', 'Ayudé a encontrar lo que buscaban'],
    ['atendi_mesas_mostrador', 'Atendí en mesas o en un mostrador'],
    ['resolvi_reclamos_calma', 'Resolví reclamos con calma'],
  ]) },
  { codigo: 'organizar', pregunta: '¿Ha organizado, ordenado o llevado cuentas?', tareas: opciones([
    ['ordene_mercaderia_materiales', 'Ordené mercadería o materiales'],
    ['lleve_cuentas_entraba', 'Llevé las cuentas de lo que entraba y salía'],
    ['anote_pedidos_entregas', 'Anoté pedidos y entregas'],
    ['arme_listas_horarios', 'Armé listas y horarios'],
    ['organice_espacio_local', 'Organicé el espacio de un local'],
    ['guarde_boletas_papeles', 'Guardé boletas y papeles en orden'],
  ]) },
  { codigo: 'preparar', pregunta: '¿Ha preparado, limpiado, reparado o armado algo?', tareas: opciones([
    ['prepare_comidas_bebidas', 'Preparé comidas o bebidas'],
    ['limpie_desinfecte_ambientes', 'Limpié y desinfecté ambientes'],
    ['repare_aparatos_ropa', 'Reparé aparatos, ropa o muebles'],
    ['arme_muebles_productos', 'Armé muebles o productos'],
    ['pinte_arregle_paredes', 'Pinté o arreglé paredes'],
    ['use_herramientas_manuales', 'Usé herramientas manuales o eléctricas'],
  ]) },
];

/** Los dos caminos de la experiencia. */
export const caminos = { si: 'Ya he trabajado', todavia: 'No tengo experiencia' };

/** Los casilleros que se escriben: su nombre es el mismo en la etiqueta y en los avisos. */
export const casilleros = {
  nombre: { etiqueta: 'Nombre y apellidos', nota: 'Como quiere que le llamen en el negocio.' },
  distrito: { etiqueta: 'Distrito donde vive', nota: 'Solo el distrito. No hace falta la dirección.' },
  celular: { etiqueta: 'Celular con WhatsApp', nota: 'Sale en su CV solo si lo escribe.' },
};

/** Lo que dice el PDF además de lo que la persona escribió o tocó. */
export const pdf = {
  celular: 'Celular',
  busca: 'Trabajo que busca',
  horarios: 'Horarios en que puede trabajar',
  experiencia: 'Experiencia',
  primerTrabajo: 'Mi primer trabajo',
  estudios: 'Estudios',
  /** El título del archivo y su nombre: «CV {nombre} {oficio}.pdf». */
  titulo: 'CV de {nombre}',
  archivo: 'CV {nombre} {oficio}',
};

/** La hoja del Perú, en puntos (1 punto = 1/72 de pulgada). */
export const hoja = { ancho: 595.28, alto: 841.89 };

/** Lo que dice la pantalla. */
export const textos = {
  estados: {
    vacio: { v: 'Su CV aparece aquí', l: 'Empiece por su nombre y su distrito. Lo demás se elige tocando.' },
    falta: { v: 'Falta poco', l: 'Para bajar su CV, revise: {lista}.' },
    listo: { v: 'Su CV está listo', l: 'Léalo de arriba abajo antes de bajarlo.' },
  },
  conectores: { coma: ', ', y: ' y ' },
  revise: {
    falta_nombre: 'Revise el casillero «Nombre y apellidos»: está vacío.',
    falta_distrito: 'Revise el casillero «Distrito donde vive»: está vacío.',
    letras_nombre: 'Revise el casillero «Nombre y apellidos»: escríbalo con letras del abecedario. El PDF no puede escribir otros alfabetos ni dibujos.',
    letras_distrito: 'Revise el casillero «Distrito donde vive»: escríbalo con letras del abecedario. El PDF no puede escribir otros alfabetos ni dibujos.',
    celular_invalido: 'Revise el casillero «Celular con WhatsApp»: lleva solo números, espacios, guiones o «+».',
    celular_largo: 'Revise el casillero «Celular con WhatsApp»: tiene más números de los que caben.',
    celular_corto: 'Revise el casillero «Celular con WhatsApp»: parece que le faltan números.',
    letras: 'En «{casillero}» hay letras o dibujos que el PDF no puede escribir ({letras}): saldrán sin ellos.',
    lugar_tareas: 'las tareas que escribió',
  },
  errores: {
    tope_de_trabajos: 'Ya puso {maximo} trabajos. Quite uno para agregar otro.',
    tope_de_tareas: 'Ya lleva {maximo}. Quite una para elegir otra.',
    tope_de_propias: 'Ya escribió {maximo}. Quite una para escribir otra.',
    propia_muy_larga: 'Esa frase es muy larga. Use hasta {maximo} letras.',
    propia_vacia: 'Escriba la tarea para agregarla.',
    no_cabe: 'Su CV no cabe en una hoja. Quite una tarea o acorte una frase.',
  },
  trabajo: {
    titulo: 'Trabajo {n}',
    oficio: '¿En qué trabajó?',
    lugar: '¿Dónde? (si quiere)',
    lugarNota: 'Por ejemplo: «Menú de mi barrio».',
    tiempo: '¿Cuánto tiempo?',
    tareas: 'Toque lo que hizo, hasta {maximo}',
    sinOficio: 'Elija en qué trabajó y aquí salen las tareas para tocar.',
    agregar: 'Agregar otro trabajo',
    quitar: 'Quitar este trabajo',
  },
  propia: {
    etiqueta: 'Otra tarea, con sus palabras (si quiere)',
    agregar: 'Agregar la tarea',
    quitar: 'Quitar',
    quitarNombre: 'Quitar la tarea: {tarea}',
  },
  primero: { intro: 'Responda con lo que ya ha hecho: en su casa, en un negocio de la familia, en un curso o por su cuenta.', si: 'Sí', no: 'No' },
  estudios: { titulo: 'Sus estudios (si quiere)', ninguno: 'No ponerlos' },
  acciones: {
    bajando: 'Listo. Busque «{archivo}» en la carpeta de descargas de su teléfono.',
    noBajo: 'No se pudo bajar. Si llegó desde Facebook, TikTok o Instagram, abra esta página en Chrome o Safari.',
    compartido: 'Se abrió la lista para compartir. Usted elige a quién se lo manda.',
    noCompartio: 'No se pudo compartir. Baje el PDF y envíelo desde WhatsApp como «Documento».',
    guardado: 'Guardado en este teléfono. Desde ahora cada cambio se guarda solo.',
    recuperado: 'Recuperamos lo que guardó en este teléfono. Si el teléfono no es suyo, toque «Borrar».',
    noGuarda: 'Este navegador no deja guardar. Baje su PDF antes de cerrar la página.',
    borrado: 'Borrado. No queda nada de su CV en esta página.',
    confirmarBorrar: '¿Borrar todo su CV? También se borra lo guardado en este teléfono.',
    confirmarEjemplo: '¿Reemplazar lo escrito con un ejemplo?',
    confirmarQuitar: '¿Quitar este trabajo y sus tareas?',
    ejemplo: 'Es un ejemplo inventado. Cambie los datos por los suyos antes de enviarlo.',
  },
  noCargo: { v: 'No cargó la herramienta', l: 'Revise su conexión a internet y vuelva a cargar la página.' },
};

/** La clave con que se guarda en el teléfono, solo si la persona lo pide. */
export const guardado = { clave: 'coddvisor-cv-v1' };

/** «Probar con un ejemplo»: una persona inventada que no tiene experiencia. Sin celular, para no poner el de nadie. */
export const ejemplo = {
  respuesta: 'todavia',
  nombre: 'Rosa Quispe (ejemplo)',
  distrito: 'Comas',
  oficios: ['cocina', 'mesas'],
  horarios: ['tardes', 'fines_semana'],
  primer: {
    respuestas: { vender: 'si', atender: 'si', preparar: 'si' },
    tareas: {
      vender: ['vendi_comida_postres', 'cobre_di_vuelto'],
      atender: ['atendi_clientes_visitas'],
      preparar: ['prepare_comidas_bebidas'],
    },
  },
};

/** Lo único que el navegador necesita para armar el CV. La página lo deja en window.CODDVISOR_CV. */
export const paraElNavegador = {
  topes, oficios, generales, tiempos, estudios, horarios, hechos, caminos, casilleros, pdf, hoja, textos, guardado, ejemplo,
};
