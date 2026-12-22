// «Practique su entrevista» (/herramientas/prepare-su-entrevista/): los puestos, las preguntas, las pistas,
// los ejemplos y los topes, en UN solo lugar. La página lo escribe en su guía y se lo pasa al programa en
// window.CODDVISOR_ENTREVISTA; la cuenta (public/herramientas/entrevista-cuenta.js) y la pantalla
// (public/herramientas/entrevista.js) no traen ninguna pregunta escrita a mano.
//
// De dónde sale: las guías de Talento «preguntas-de-entrevista-por-oficio», «preguntas-dificiles-de-entrevista»,
// «hableme-de-usted-como-responder» y «que-llevar-y-que-ponerse-a-la-entrevista»
// (arquitectura/talento/contenidos/guias/ en Coddvisor/coddvisor). Todo es consejo de Coddvisor: aquí no se
// copia ninguna afirmación de ley ni cifra, y por eso no tiene fecha de revisión. Las pistas y los ejemplos
// que las guías no traen son nuestros, y los ejemplos son inventados.
// Promete: no da puntajes, no califica a la persona y no promete trabajo. Ningún texto marca el sexo de nadie.
//
// Para agregar un puesto se agrega un elemento en `oficios`, con sus cinco preguntas y sus dos listas de
// «lo que ya hizo». No hace falta tocar los programas.

/** Un ejemplo igual para todos, o uno con experiencia y otro sin ella. */
export type Ejemplo = string | { con: string; sin: string };
export type Pregunta = { id: string; pregunta: string; pista: string; ejemplo: Ejemplo; solo?: 'con' | 'sin' };
export type Opcion = { id: string; texto: string; solo?: 'con' | 'sin' };
export type Oficio = {
  id: string;
  nombre: string;
  preguntas: Pregunta[];
  /** «Qué ya hizo», para armar «hábleme de usted»: con experiencia en el puesto y sin ella. */
  hice: { con: string[]; sin: string[] };
  /** Qué ponerse, sin comprar nada. */
  ropa: string;
  /** La pregunta que la persona puede hacer sobre este puesto. */
  propia: string;
};

const experiencias = [
  { id: 'con', texto: 'Sí, ya hice este trabajo' },
  { id: 'sin', texto: 'Todavía no' },
] as const;

/** La primera pregunta: su respuesta se arma con tres elecciones. */
const hableme = {
  id: 'hableme',
  pregunta: 'Hábleme de usted.',
  pista: 'Tres partes: quién es, qué sabe hacer y qué trabajo busca. Debe durar menos de un minuto. Termine con lo que busca.',
  ejemplo: {
    con: '«Me llamo ___ y vivo en ___. Cuido lo que me encargan. Hace un año reparto pedidos y aviso si voy a demorar. Busco un negocio donde tenga un horario fijo.»',
    sin: '«Me llamo ___ y vivo en ___. Todavía no he tenido un trabajo pagado. Ayudé en la bodega de mis tíos los fines de semana. Busco un puesto donde me enseñen.»',
  },
  /** La primera frase del texto armado. El nombre y el distrito se dicen en voz alta: no se escriben. */
  apertura: 'Me llamo ___ y vivo en ___.',
};

/** «Algo que le describe». */
const como: Opcion[] = [
  { id: 'puntual', texto: 'Llego a la hora.' },
  { id: 'orden', texto: 'Cuido el orden y la limpieza.' },
  { id: 'trato', texto: 'Me llevo bien con la gente.' },
  { id: 'aprende', texto: 'Aprendo rápido cuando me muestran una vez.' },
  { id: 'termina', texto: 'Termino lo que empiezo.' },
];

/** La opción en blanco de «qué ya hizo», para lo que no está en la lista. */
const otraCosa = 'He hecho esto: ___.';

/** «Qué trabajo busca». */
const busco: Opcion[] = [
  { id: 'estable', texto: 'Busco un puesto estable donde pueda aprender más.' },
  { id: 'horario', texto: 'Busco un trabajo con un horario fijo que pueda cumplir.' },
  { id: 'primero', solo: 'sin', texto: 'Busco mi primer trabajo en este puesto, en un negocio donde me enseñen.' },
  { id: 'primeras', solo: 'sin', texto: 'Busco un negocio donde pueda empezar y demostrar lo que sé hacer.' },
  { id: 'tareas', solo: 'con', texto: 'Busco un negocio donde pueda asumir más tareas con el tiempo.' },
  { id: 'experiencia', solo: 'con', texto: 'Busco un equipo donde mi experiencia sirva desde los primeros días.' },
];

const oficios: Oficio[] = [
  {
    id: 'cocina',
    nombre: 'Ayudante de cocina',
    preguntas: [
      {
        id: 'cocina-antes',
        pregunta: '¿Ha trabajado en una cocina? ¿Qué hacía?',
        pista: 'Diga dónde, cuánto tiempo y dos tareas concretas. Si no ha trabajado, cuente lo que hace en casa.',
        ejemplo: {
          con: '«Sí, un año en un puesto de menú. Picaba, dejaba listos los ingredientes y lavaba las ollas.»',
          sin: '«En un negocio todavía no. En casa pico, lavo y ordeno cuando preparamos el almuerzo familiar, y quiero aprender.»',
        },
      },
      {
        id: 'cocina-limpio',
        pregunta: '¿Cómo mantiene limpio su sitio de trabajo?',
        pista: 'Cuente en qué momento limpia, no solo que es una persona limpia.',
        ejemplo: '«Limpio mientras cocino: guardo lo que ya usé y paso el trapo antes de empezar otra cosa.»',
      },
      {
        id: 'cocina-pedidos',
        pregunta: '¿Qué haría si llegan muchos pedidos juntos?',
        pista: 'Diga qué hace primero y a quién avisa.',
        ejemplo: {
          con: '«Me fijo en lo más urgente. Pico primero lo que se pide ya y aviso a quien cocina si me falta algo.»',
          sin: '«Pregunto qué es lo más urgente y empiezo por ahí. En la fiesta de mi barrio ayudé así a servir los platos.»',
        },
      },
      {
        id: 'cocina-horas',
        pregunta: '¿Puede trabajar de pie varias horas y los fines de semana?',
        pista: 'Conteste con la verdad y diga los días y las horas que sí puede cumplir.',
        ejemplo: '«Sí, puedo estar de pie. Los sábados y domingos puedo desde las 10 de la mañana.»',
      },
      {
        id: 'cocina-mal',
        pregunta: '¿Qué hace si ve un alimento en mal estado?',
        pista: 'Muestre que no lo usa y que avisa.',
        ejemplo: '«No lo uso. Lo separo y aviso enseguida a quien cocina para que decida qué hacer.»',
      },
    ],
    hice: {
      con: [
        'He trabajado en una cocina: picaba, dejaba listos los ingredientes y mantenía todo limpio.',
        'He ayudado en un negocio de comida de mi familia en las horas de almuerzo.',
      ],
      sin: [
        'En casa cocino y lavo cuando preparamos el almuerzo familiar.',
        'Ayudé a cocinar y a servir en una actividad de mi barrio o de mi colegio.',
      ],
    },
    ropa: 'Pantalón y camiseta o camisa sencilla, calzado cerrado, cabello recogido y uñas cortas y limpias. Sin anillos ni pulseras.',
    propia: '¿Qué tendría que aprender primero?',
  },
  {
    id: 'ventas',
    nombre: 'Ventas',
    preguntas: [
      {
        id: 'ventas-porque',
        pregunta: '¿Por qué quiere vender este producto?',
        pista: 'Mire antes qué vende el negocio y una algo del producto con algo suyo.',
        ejemplo: '«Porque es algo que la gente usa a diario y me gusta explicar para qué sirve cada cosa.»',
      },
      {
        id: 'ventas-mira',
        pregunta: '¿Cómo atiende a quien solo está mirando?',
        pista: 'Saludar, estar cerca y no insistir.',
        ejemplo: '«Saludo, digo que estoy cerca por si me necesita y no insisto. Si pregunta, muestro dos opciones, no diez.»',
      },
      {
        id: 'ventas-reclamo',
        pregunta: '¿Qué hace si alguien reclama?',
        pista: 'Primero escuche. Después diga qué hace y a quién avisa.',
        ejemplo: '«Dejo que me explique, repito lo que entendí y, si pide un cambio, aviso a la persona encargada.»',
      },
      {
        id: 'ventas-cobro',
        pregunta: '¿Sabe cobrar con efectivo, Yape y tarjeta?',
        pista: 'Diga qué ha usado de verdad. Lo que no, diga que lo quiere aprender.',
        ejemplo: {
          con: '«Sí. Cuento el vuelto delante de la persona y reviso que el pago con Yape haya llegado antes de entregar.»',
          sin: '«He cobrado en efectivo y uso Yape en mi celular. El cobro con tarjeta todavía no, y lo aprendo si me muestran.»',
        },
      },
      {
        id: 'ventas-horario',
        pregunta: '¿Qué horario puede cumplir?',
        pista: 'Días y horas claros. No ofrezca un horario que no podrá cumplir.',
        ejemplo: '«Puedo de lunes a sábado, de 9 de la mañana a 6 de la tarde. Los domingos no.»',
      },
    ],
    hice: {
      con: [
        'He atendido en una tienda: cobraba, daba vuelto y avisaba cuando algo se acababa.',
        'He vendido en un puesto o por redes y he llevado la cuenta de lo que vendía.',
      ],
      sin: [
        'Atendí los fines de semana el negocio de un familiar: cobraba y daba vuelto.',
        'Ayudé a vender en una feria o en una actividad de mi colegio.',
      ],
    },
    ropa: 'Ropa ordenada y planchada, y calzado limpio. Va a hablar con clientes.',
    propia: '¿Cómo atienden aquí los cambios y los reclamos?',
  },
  {
    id: 'mesas',
    nombre: 'Atención de mesas',
    preguntas: [
      {
        id: 'mesas-publico',
        pregunta: '¿Ha atendido público antes?',
        pista: 'Cualquier trato con gente sirve: una tienda, una feria o una actividad.',
        ejemplo: {
          con: '«Sí, atendí mesas un año. Tomaba el pedido, servía y cobraba.»',
          sin: '«Mesas todavía no. Atendí al público en la bodega de mi tía, saludando y dando el vuelto.»',
        },
      },
      {
        id: 'mesas-varias',
        pregunta: '¿Cómo lleva varias mesas a la vez?',
        pista: 'Cuente su orden: qué mira primero y cómo no olvida nada.',
        ejemplo: '«Anoto cada pedido con su número de mesa y atiendo en el orden en que llegaron. Al pasar, miro si falta algo.»',
      },
      {
        id: 'mesas-plato',
        pregunta: '¿Qué hace si un plato llega frío o equivocado?',
        pista: 'Pida disculpas, resuelva y diga cuánto va a demorar.',
        ejemplo: '«Pido disculpas, me llevo el plato, aviso en cocina y regreso a decirle cuánto tardará.»',
      },
      {
        id: 'mesas-horas',
        pregunta: '¿Puede trabajar en las horas de más gente, como almuerzos y feriados?',
        pista: 'Conteste con la verdad: qué días y a qué horas sí.',
        ejemplo: '«Sí en almuerzos y sábados. Los feriados puedo si me avisan con unos días.»',
      },
      {
        id: 'mesas-anota',
        pregunta: '¿Cómo anota un pedido para no confundirse?',
        pista: 'Número de mesa, lo que pide y lo que pide distinto. Y repetirlo en voz alta.',
        ejemplo: '«Escribo la mesa y el pedido, marco lo que va sin algo y lo repito antes de irme.»',
      },
    ],
    hice: {
      con: [
        'He atendido mesas: tomaba el pedido, servía y cobraba.',
        'He atendido al público en un negocio de comida en las horas de más gente.',
      ],
      sin: [
        'He atendido al público en el negocio de un familiar.',
        'Ayudé a servir en una fiesta familiar o en una actividad de mi barrio.',
      ],
    },
    ropa: 'Camisa o blusa sencilla, pantalón oscuro y calzado cerrado y cómodo. Estará de pie muchas horas.',
    propia: '¿Cómo se anotan y se entregan los pedidos aquí?',
  },
  {
    id: 'almacen',
    nombre: 'Almacén',
    preguntas: [
      {
        id: 'almacen-antes',
        pregunta: '¿Ha ordenado o contado mercadería?',
        pista: 'Diga qué contó y cómo lo anotó. Vale una tienda, una mudanza o las donaciones de una actividad.',
        ejemplo: {
          con: '«Sí. Recibía las cajas, las contaba contra la guía y las acomodaba por tipo.»',
          sin: '«En un almacén todavía no. En una actividad del colegio conté las donaciones y anoté cada caja.»',
        },
      },
      {
        id: 'almacen-contar',
        pregunta: '¿Cómo evita equivocarse al contar?',
        pista: 'Cuente su método: por grupos, con marcas o contando dos veces.',
        ejemplo: '«Cuento por grupos de diez, marco lo que ya conté y, si el número es grande, lo repaso.»',
      },
      {
        id: 'almacen-diferencia',
        pregunta: '¿Qué hace si el conteo no coincide con el papel?',
        pista: 'No cambie el número para que cuadre. Revise y avise con los dos datos.',
        ejemplo: '«Cuento de nuevo y reviso si algo salió sin anotarse. Después aviso a la persona encargada, con los dos números a la vista.»',
      },
      {
        id: 'almacen-peso',
        pregunta: '¿Puede cargar cajas y trabajar de pie? ¿Qué cuidados toma?',
        pista: 'Diga la verdad sobre lo que puede y un cuidado concreto.',
        ejemplo: '«Sí. Para levantar una caja doblo las rodillas y, si pesa mucho, pido ayuda.»',
      },
      {
        id: 'almacen-anota',
        pregunta: '¿Ha llevado la cuenta de productos en un cuaderno o en el celular?',
        pista: 'Diga lo que sí ha usado, aunque sea un cuaderno.',
        ejemplo: {
          con: '«Sí, en cuaderno y en una hoja de cálculo: anotaba lo que entraba y lo que salía.»',
          sin: '«He anotado gastos de la casa en un cuaderno. Las hojas de cálculo las estoy practicando en el celular.»',
        },
      },
    ],
    hice: {
      con: [
        'He recibido, contado y acomodado mercadería en un almacén o en una tienda.',
        'He llevado la cuenta de lo que entra y sale en un negocio.',
      ],
      sin: [
        'He contado y ordenado cosas en el negocio de un familiar.',
        'Conté y anoté donaciones o materiales en una actividad del colegio o del barrio.',
      ],
    },
    ropa: 'Ropa cómoda y calzado cerrado y firme. Puede que le muestren dónde se carga peso.',
    propia: '¿Cómo llevan aquí la cuenta de la mercadería?',
  },
  {
    id: 'reparto',
    nombre: 'Reparto',
    preguntas: [
      {
        id: 'reparto-zonas',
        pregunta: '¿Conoce las zonas donde se reparte?',
        pista: 'Mire antes dónde está el negocio. Nombre las zonas que de verdad conoce.',
        ejemplo: {
          con: '«Sí, repartí en los distritos vecinos y conozco las avenidas principales.»',
          sin: '«Conozco bien mi distrito y los de al lado, y sé usar Google Maps para lo demás.»',
        },
      },
      {
        id: 'reparto-direccion',
        pregunta: '¿Qué hace si no encuentra la dirección?',
        pista: 'A quién llama y en qué momento avisa al negocio.',
        ejemplo: '«Llamo a quien hizo el pedido y confirmo la referencia. Si no contesta, aviso al negocio antes de dar vueltas.»',
      },
      {
        id: 'reparto-cuida',
        pregunta: '¿Cómo cuida el pedido para que llegue en buen estado?',
        pista: 'Un cuidado concreto: cómo lo acomoda y qué revisa antes de salir.',
        ejemplo: '«Reviso que esté completo y bien cerrado, lo acomodo para que no se voltee y no lo dejo solo.»',
      },
      {
        id: 'reparto-licencia',
        pregunta: '¿Tiene licencia de conducir o vehículo, si el puesto lo pide?',
        pista: 'Lea el aviso antes. Si no tiene, dígalo: hay repartos a pie o en bicicleta.',
        ejemplo: '«Tengo bicicleta y puedo repartir en la zona. Licencia de moto todavía no tengo.»',
      },
      {
        id: 'reparto-nadie',
        pregunta: '¿Qué hace si no hay nadie para recibir el pedido?',
        pista: 'Llamar, esperar lo que diga el negocio y no dejarlo con cualquiera.',
        ejemplo: '«Llamo a la persona y, si no contesta, aviso al negocio y sigo lo que me digan. No lo dejo con alguien que no me indicaron.»',
      },
    ],
    hice: {
      con: [
        'He repartido pedidos: cuidaba la entrega y avisaba si iba a demorar.',
        'He llevado la cuenta de lo que entregaba y lo que cobraba.',
      ],
      sin: [
        'He hecho entregas para el negocio de un familiar o de un vecino.',
        'Conozco bien mi zona y he hecho encargos a pie o en bicicleta.',
      ],
    },
    ropa: 'Ropa cómoda y calzado cerrado. Si va en moto o bicicleta, lo que ya usa para cuidarse en la calle.',
    propia: '¿Qué zonas se reparten y en qué se va?',
  },
  {
    id: 'limpieza',
    nombre: 'Limpieza',
    preguntas: [
      {
        id: 'limpieza-donde',
        pregunta: '¿Ha limpiado locales o casas? ¿Cuáles?',
        pista: 'Diga qué lugares y qué hacía en cada uno.',
        ejemplo: {
          con: '«Sí, limpié una tienda por las mañanas: pisos, vidrios y el baño antes de abrir.»',
          sin: '«Locales todavía no. En casa dejo limpios la cocina y el baño cada semana.»',
        },
      },
      {
        id: 'limpieza-orden',
        pregunta: '¿Por dónde empieza cuando hay mucho por limpiar?',
        pista: 'Cuente su orden y por qué.',
        ejemplo: '«Pregunto qué se necesita primero. Después voy de arriba hacia abajo y dejo el piso para el final.»',
      },
      {
        id: 'limpieza-productos',
        pregunta: '¿Sabe qué productos no se deben mezclar?',
        pista: 'Si no lo sabe, dígalo. Muestre que lee la etiqueta y pregunta.',
        ejemplo: '«No mezclo productos. Leo la etiqueta antes de usar y, si tengo una duda, pregunto.»',
      },
      {
        id: 'limpieza-valor',
        pregunta: '¿Qué hace si encuentra algo de valor?',
        pista: 'Entregarlo y decir dónde estaba.',
        ejemplo: '«Lo entrego enseguida a la persona encargada y aviso dónde estaba. Prefiero que quede dicho.»',
      },
      {
        id: 'limpieza-horario',
        pregunta: '¿Qué horario puede cumplir?',
        pista: 'Días y horas claros. Diga si puede muy temprano o de noche.',
        ejemplo: '«Puedo de lunes a sábado desde las 6 de la mañana hasta las 2 de la tarde.»',
      },
    ],
    hice: {
      con: [
        'He limpiado locales o casas y he dejado todo listo antes de la hora de abrir.',
        'He cuidado el orden y los materiales de limpieza de un lugar.',
      ],
      sin: [
        'En casa me encargo de la limpieza de la cocina y del baño.',
        'Ayudé a limpiar un local después de una actividad de mi barrio o de mi colegio.',
      ],
    },
    ropa: 'Ropa cómoda y limpia, calzado cerrado y el cabello recogido.',
    propia: '¿Cómo les gusta que quede el local al terminar?',
  },
  {
    id: 'otro',
    nombre: 'Otro puesto',
    preguntas: [
      {
        id: 'otro-sabe',
        pregunta: '¿Qué sabe de este puesto?',
        pista: 'Lea el aviso antes y diga dos tareas que se piden.',
        ejemplo: '«Entiendo que hay que atender a quien llega y dejar todo en orden al cerrar. ¿Hay algo más?»',
      },
      {
        id: 'otro-parecido',
        pregunta: '¿Ha hecho algo parecido antes?',
        pista: 'Qué hizo, cómo lo hizo y qué resultó, en tres frases.',
        ejemplo: {
          con: '«Sí, hice estas tareas un año. Cumplía el horario y dejaba anotado lo pendiente.»',
          sin: '«Este puesto todavía no. Ayudé cuatro meses en el negocio de un familiar y aprendí a llevar las cuentas en orden.»',
        },
      },
      {
        id: 'otro-aprende',
        pregunta: '¿Cómo aprende algo nuevo?',
        pista: 'Cuente una vez en que aprendió algo y cómo lo hizo.',
        ejemplo: '«Miro cómo se hace, lo anoto y pregunto antes de hacerlo por mi cuenta.»',
      },
      {
        id: 'otro-nose',
        pregunta: '¿Qué haría si le piden algo que no sabe hacer?',
        pista: 'Decirlo, preguntar y no inventar.',
        ejemplo: '«Digo que no lo he hecho, pregunto cómo se hace y lo intento con cuidado.»',
      },
      {
        id: 'otro-horario',
        pregunta: '¿Qué horario puede cumplir?',
        pista: 'Días y horas claros. No ofrezca un horario que no podrá cumplir.',
        ejemplo: '«Puedo de lunes a viernes de 2 a 10 de la noche, y los sábados en la mañana.»',
      },
    ],
    hice: {
      con: [
        'He hecho este trabajo antes y conozco las tareas principales.',
        'He cumplido horarios y encargos en un negocio.',
      ],
      sin: [
        'He ayudado en el negocio de un familiar.',
        'He cumplido encargos en mi casa, en mis estudios o en mi barrio.',
      ],
    },
    ropa: 'Ropa limpia, sin manchas ni huecos, que le permita moverse.',
    propia: '¿Qué es lo más importante de este puesto?',
  },
];

/** Las que hacen en casi todos los puestos. */
const comunes: Pregunta[] = [
  {
    id: 'contratar',
    pregunta: '¿Por qué deberíamos contratarle?',
    pista: 'Algo que ya hizo, unido al puesto. «Porque sé ___. Lo he hecho cuando ___. Además, puedo ___.»',
    ejemplo: {
      con: '«Porque ya conozco el trabajo y reviso antes de dar algo por terminado. Además, puedo empezar temprano.»',
      sin: '«Porque soy puntual y cumplo. En casa me encargo del almuerzo de los sábados. Además, aprendo rápido si me muestran.»',
    },
  },
  {
    id: 'fortaleza',
    pregunta: '¿Cuál es su mayor fortaleza?',
    pista: 'Elija una que sirva para el puesto y ponga una prueba. «Se me da bien ___. Por ejemplo, ___.»',
    ejemplo: '«Se me da bien anotar para no olvidar. Cuando ayudé a vender en una feria, apunté los pedidos y no los confundí.»',
  },
  {
    id: 'debilidad',
    pregunta: '¿Y una debilidad?',
    pista: 'Una verdadera, que se pueda mejorar y que no sea lo principal del puesto. Diga qué está haciendo con ella.',
    ejemplo: '«Todavía me demoro en aprender precios nuevos. Para mejorar, los anoto y los repaso antes de empezar.»',
  },
  {
    id: 'aqui',
    pregunta: '¿Por qué quiere trabajar aquí?',
    pista: 'Algo del negocio y algo suyo. Antes de ir, mire el aviso y el lugar.',
    ejemplo: '«Vi que atienden hasta tarde y busco un horario de tarde. Además, me gusta tratar con clientes.»',
  },
  {
    id: 'anios',
    pregunta: '¿Dónde se ve en unos años?',
    pista: 'Hable de lo que quiere aprender. No prometa quedarse para siempre.',
    ejemplo: '«Primero quiero aprender bien el puesto. Más adelante me gustaría encargarme de una parte y enseñar a quien recién entre.»',
  },
  {
    id: 'sueldo',
    pregunta: '¿Cuánto espera ganar?',
    pista: 'Si el aviso dice el sueldo y le parece bien, dígalo. Si no lo dice, pregúntelo. Pregunte también cuántas horas son.',
    ejemplo: '«Vi el sueldo del aviso y me interesa.» Si no lo decía: «¿Cuál es el sueldo del puesto y cómo se paga?»',
  },
  {
    id: 'disponibilidad',
    pregunta: '¿Qué disponibilidad tiene?',
    pista: 'Qué días y a qué horas puede ir. Si estudia o cuida a alguien, dígalo en una frase, sin pedir disculpas.',
    ejemplo: '«Puedo de lunes a sábado, de 8 de la mañana a 5 de la tarde. Los domingos no.»',
  },
  {
    id: 'dejo',
    solo: 'con',
    pregunta: '¿Por qué dejó su último trabajo?',
    pista: 'Diga el hecho y mire hacia adelante. No hable mal de nadie.',
    ejemplo: '«El negocio cerró» o «Buscaba un horario fijo, y aquí lo ofrecen».',
  },
  {
    id: 'pausa',
    pregunta: 'Si estuvo un tiempo sin trabajar, ¿qué hizo?',
    pista: 'Qué hizo y qué puede cumplir ahora. No invente un trabajo ni pida perdón por ese tiempo.',
    ejemplo: '«En ese tiempo terminé un curso y ayudé en casa. Ahora puedo cumplir un turno completo.»',
  },
];

export const entrevista = {
  /** La llave con que se guarda en el navegador, solo si la persona lo pide. */
  clave: 'coddvisor-entrevista-v1',
  topes: { nota: 600 },
  experiencias,
  hableme,
  como,
  busco,
  otraCosa,
  oficios,
  comunes,
  /** Qué llevar. */
  llevar: [
    'Su DNI, para mostrarlo en persona. No mande fotos de él por chat ni por enlaces.',
    'Su CV (su hoja de vida) impreso, dos copias. Si no puede imprimir, escríbalo a mano.',
    'Copias de certificados o constancias de trabajo, si las tiene.',
    'El nombre y el teléfono de dos personas que le conocen del trabajo o del estudio. Pídales permiso antes.',
    'Lo que pida el aviso, por ejemplo la licencia si es para repartir en moto.',
    'Libreta y lapicero, para anotar el horario, el sueldo y a quién preguntar.',
    'El celular cargado, con la dirección del negocio guardada.',
    'El dinero del pasaje de ida y vuelta.',
  ],
  /** Lo que la persona puede preguntar. A esto se suma la pregunta propia de su puesto. */
  preguntar: [
    '¿Cómo es un día de mucho movimiento en este puesto?',
    '¿Quién me enseñaría los primeros días?',
    '¿Qué días y en qué horario sería?',
    '¿Cuál es el sueldo, y cuándo y cómo se paga?',
    '¿Cuál es el paso que sigue y por dónde avisan?',
  ],
  /** El nombre de cada casillero, igual en la página y en los avisos de error. */
  campos: {
    oficio: 'Su puesto',
    experiencia: '¿Ya hizo este trabajo?',
    como: 'Algo que le describe',
    hice: 'Algo que ya hizo',
    busco: 'Qué trabajo busca',
    nota: 'Anote su respuesta (si quiere)',
  },
  /** Lo que dice la pantalla. `{…}` se llena en el navegador. */
  textos: {
    progreso: 'Pregunta {n} de {total}',
    faltaOficio: 'Revise «{campo}»: elija uno para empezar.',
    faltaExperiencia: 'Revise «{campo}»: elija una respuesta.',
    faltaElegir: 'Para armar su respuesta, revise: {lista}.',
    elija: 'Elija una',
    siguiente: 'Siguiente pregunta',
    verHoja: 'Ver mi hoja',
    experienciaCon: 'ya hizo este trabajo',
    experienciaSin: 'todavía no ha hecho este trabajo',
    guardado: 'Guardado en este teléfono. Si cambia algo, vuelva a tocar «Guardar en este teléfono».',
    recuperado: 'Recuperamos lo que guardó en este teléfono.',
    noGuarda: 'Este navegador no deja guardar. La práctica funciona igual.',
    borrado: 'Se borró lo que escribió y lo que estaba guardado.',
    confirmaBorrar: '¿Borrar lo que eligió y anotó, también lo guardado en este teléfono?',
    copiado: 'Copiado. Ya puede pegarlo en sus notas o en un chat.',
    noCopio: 'No se pudo copiar. Seleccione el texto de la hoja y cópielo.',
  },
  /** Los rótulos de la hoja que se copia. */
  hoja: {
    titulo: 'Mi hoja para la entrevista',
    presentacion: 'Hábleme de usted',
    notas: 'Mis notas',
    llevar: 'Qué llevar',
    ropa: 'Qué ponerme',
    preguntar: 'Lo que voy a preguntar',
  },
};
