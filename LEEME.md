# Sitio público de Coddvisor

El sitio se arma con **Astro**, un programa que toma las piezas (menú, pie,
páginas) y genera páginas HTML normales. Al visitante no le llega ningún
programa extra: recibe HTML, CSS y `sitio.js`, igual que antes.

**Por qué Astro:** el sitio va a tener más de 30 páginas (productos,
herramientas gratis, blog). Sin Astro, el menú y el pie se copiarían a mano en
cada página y alguna quedaría desactualizada. Con Astro viven en un solo lugar.

## Este repositorio y el del sistema

Este repositorio, `Coddvisor/web`, es solo el sitio público. El sistema de gestión, la marca
(colores, letras y logotipo) y las bases de arquitectura viven en `Coddvisor/coddvisor`. Hasta el
2-dic-2026 el sitio estaba en la carpeta `web/` de ese repositorio; se separó con toda su historia
para que cada uno tenga sus permisos, sus revisiones y su despliegue. La decisión está en
`arquitectura/propuestas/sitio-en-su-repositorio.md` de Coddvisor/coddvisor.

Los dos comparten unas pocas piezas. Cada una tiene un solo dueño y una prueba que avisa si dejan
de calzar:

| Pieza | Dónde manda | Quién avisa si no calza |
|-------|-------------|--------------------------|
| Las letras (`public/fuentes/`) y los colores (`public/colores.css`) | `marca/` de Coddvisor/coddvisor. Aquí van copias que se reemplazan enteras, no se editan | Las letras, la prueba del sistema que las compara byte a byte |
| La firma de quien pregunta (`servidor/firma.js`), los temas (`src/datos/temas.ts`), las guías (`src/articulos/`, `src/datos/herramientas.ts`) y el responsable ante la ley (`servidor/titular.js`) | Este repositorio | El sistema los lee para la comunidad y su aviso de privacidad, y sus pruebas los comparan |
| Las migraciones de la base del sitio (`supabase/migraciones/`) | Este repositorio | Las copias de respaldo del sistema las leen |

Esas pruebas corren a los dos lados: aquí, en la revisión «Acuerdos con el sistema», contra el
`main` de Coddvisor/coddvisor; allá, contra el `main` de este repositorio. Si un cambio toca una de
estas piezas, primero se une el lado que acepta la forma vieja y la nueva, y después el otro.

| Carpeta o archivo        | Qué es                                                       |
|--------------------------|--------------------------------------------------------------|
| `src/pages/`             | Las páginas. Cada archivo es una dirección: `index.astro` es la portada, `nosotros.astro` es `/nosotros/`, `404.astro` es la página de error |
| `src/pages/manifiesto.astro`, `src/pages/constitucion.astro` | El Manifiesto y la Constitución. Se **generan** de los textos aprobados: no se editan a mano |
| `src/datos/navegacion.ts`| **El menú y el pie**: la única lista de enlaces del sitio      |
| `src/datos/caminos.ts`   | **Los tres caminos** («Use una herramienta gratis», «Vea cómo funciona», «Quiero probarlo»): su nombre, su frase y su dirección, en un solo lugar. Ver «La portada y los tres caminos» |
| `src/datos/rubros.ts`    | **Los rubros**: cada uno arma su página `/rubros/<clave>/` (con `src/pages/rubros/[rubro].astro`), su entrada del menú y del pie, y su fila en la portada |
| `src/layouts/Base.astro` | El molde de todas las páginas: `<head>`, íconos, correo y WhatsApp, cabecera y pie |
| `src/components/`        | Piezas del molde: `Cabecera` (con el menú), `Pie` y `Logotipo`; y piezas de página: `Telefono` (el teléfono con cuatro pantallas que se cambian con sus botones), `Caminos` (los tres caminos al final de una página) y `Recorrido` («Se registra una vez») |
| `public/`                | Lo que se publica tal cual, sin pasar por Astro:             |
| `public/colores.css`     | Los colores de marca. Copia del archivo `marca/colores.css` de Coddvisor/coddvisor: no se edita aquí |
| `public/estilos.css`     | Tonos de apoyo, qué color usa cada pieza, letras, espacios, celular |
| `public/piezas.css`      | Las piezas del 6-dic-2026: el teléfono, los problemas del día, la franja de rubros, las herramientas de la portada, los tres caminos, la página de un rubro. Va después de `estilos.css` |
| `public/sitio.js`        | Lo que responde a la persona: contacto, formularios, pestañas de «Qué hace», menú, los botones del teléfono y la cabecera que se aparta en las lecturas largas. Nada avanza solo (ver «La calma») |
| `public/tablas.js`       | La tabla de un artículo que no cabe recibe el foco del teclado, también en Safari. Lo cargan los artículos (ver «Las tablas y el teclado») |
| `public/gato-vivo.js`    | El parpadeo del gato del logotipo cuando el mouse pasa por la marca (ver «El logotipo») |
| `src/datos/dia-de-ejemplo.ts` | El día inventado de la portada (sedes, la venta, la meta, el stock por talla, las marcaciones y el recorrido), en un solo lugar: lo leen todas sus maquetas, también el teléfono |
| `functions/api/contacto.js` | Corre en el servidor: recibe el formulario de contacto, lo guarda en Supabase y avisa por correo |
| `functions/api/pregunta.js` | Corre en el servidor: recibe «Haga su pregunta» de las guías y la guarda (ver «Preguntas en las guías») |
| `functions/api/libro.js`, `servidor/libro.js`, `public/libro.js` | El libro de reclamaciones: recibir la hoja, qué pide y cómo se revisa, y la página que la llena (ver «Libro de reclamaciones») |
| `src/components/EnlaceLibro.astro` | El enlace «Libro de Reclamaciones» del pie. Todo molde público lo lleva |
| `servidor/titular.js`    | Quién es Coddvisor ante la ley (razón social, RUC, domicilio), en un solo lugar |
| `servidor/privacidad.js` | La versión del aviso de privacidad que rige hoy, en un solo lugar |
| `servidor/sello.js`      | El sello del sitio: le prueba a la base que una hoja del libro pasó por el sitio (solo entonces sale la copia), y le dice desde qué dirección de internet |
| `servidor/firma.js`      | Cómo se presenta quien pregunta: roles, rubros, regiones y tamaños, en un solo lugar |
| `src/components/PreguntasGuia.astro`, `public/preguntas.js` | «¿Le sirvió?» y las preguntas al final de cada guía; `src/pages/pregunta.astro` es `/pregunta/`, donde cada persona ve su respuesta |
| `src/datos/aviso-familiar.ts`, `public/herramientas/aviso-familiar-cuenta.js`, `public/herramientas/aviso-familiar.js` | «Aviso a un familiar antes de ir»: todo lo que dice (el mensaje, las seis comprobaciones, sus fuentes, «Lo que no es» y la invitación a Talento), el armado del mensaje y la pantalla (ver «Aviso a un familiar antes de ir») |
| `src/components/InvitacionTalento.astro`, `src/datos/talento.ts` | La invitación a Talento, una sola por página, y la bandera que la prende (hoy apagada) |
| `src/components/InvitacionPublicar.astro` | El cierre de «Arme su aviso», que le habla al dueño: publicar su aviso en Coddvisor Talento. Apagado con la misma bandera |
| `src/components/SigaCon.astro` | «Siga con»: debajo de cada herramienta de quien busca trabajo, el paso que sigue (orden en `caminoDeLaBusqueda`, `src/datos/herramientas.ts`), con la invitación a Talento dentro |
| `src/datos/buscar-trabajo.ts`, `src/pages/talento/index.astro` | La página `/talento/` del sitio («Guías para buscar trabajo» en el pie), la franja «¿Busca trabajo?» de la portada y el enlace del blog. Ver «Guías para buscar trabajo» |
| `src/datos/estructurados.ts` | Los datos estructurados (JSON-LD) que Base escribe en `<head>`: Organization y WebSite en la portada, migas y Article en artículos y guías. Nunca JobPosting |
| `public/contador.js`     | El contador de puerta: suma cada página abierta (ver «Visitas y panel del equipo») |
| `src/pages/equipo/`, `public/equipo/` | El panel `/equipo/` y su página de entrada. No salen en el menú ni en Google |
| `servidor/supabase.js`   | Dónde está la base del sitio (Supabase) y su llave pública, en un solo lugar |
| `supabase/migraciones/`  | Cómo son las tablas y funciones de la base del sitio en Supabase |
| `migrations/`            | La tabla de pedidos que se usó en Cloudflare D1 antes de pasar a Supabase (historia) |
| `pruebas/`               | Las pruebas de todo lo anterior (`npm run probar`), con un PostgreSQL de prueba |
| `public/favicon*`, `public/apple-touch-icon.png` | Los íconos de la pestaña y del iPhone |
| `public/vista-previa.png`| La imagen que sale al compartir el enlace (WhatsApp, redes). Copia de `marca/logo/redes/coddvisor-vista-previa-enlace.png` de Coddvisor/coddvisor |
| `public/fuentes/`       | Space Grotesk y Space Mono, servidas desde el sitio (no desde Google). Licencia en `LICENCIA.txt`. Copia fiel de `marca/fuentes/` de Coddvisor/coddvisor: no se editan aquí |
| `public/robots.txt`      | Les dice a los buscadores que pueden leer todo el sitio      |
| `package.json`           | Qué versión de Astro usa el sitio, y la de Sätteri, que viene con Astro (ver «La versión de Astro va fija»). Van **fijas** (sin `^`) |
| `astro.config.mjs`       | La configuración de Astro. También pone cada tabla de un artículo en una caja que se desliza de lado, y deja «S/» y «%» junto a su número en todas las páginas (ver «Artículos del blog sin calculadora») |
| `dist/`                  | Lo que Astro genera. No se sube a GitHub: Cloudflare lo arma solo |

## Manifiesto y Constitución

Las dos páginas salen de textos que viven fuera de este repositorio (los borradores de la Constitución) y se
**generan**: si el texto cambia, se regeneran y se revisan de nuevo; no se editan a ratos.

Publicadas el 21-nov-2026 por decisión del fundador. **Pendiente:** la revisión de un abogado
peruano, que el fundador hará más adelante. Lo que una empresa ofrece en público se le puede
exigir: si el abogado cambia una frase, se cambia el texto y se regenera la página.

## El menú (un solo lugar)

El menú de arriba, el menú del celular y el pie salen de `src/datos/navegacion.ts`.
Para que una página aparezca en los tres, se agrega **una línea** ahí.

- **Solo entra lo que ya existe.** Un enlace a una página vacía enseña que el
  menú no es confiable.
- **Lo que se está construyendo se anuncia sin enlace** (28-nov-2026). Una entrada con
  `enDesarrollo: true` sale como texto con la marca «En desarrollo», igual que Compras en la
  portada: no se toca y no lleva a ninguna parte, así que no promete una página. Hoy la lleva
  **Talento**, la bolsa de trabajo gratis, cuyo prototipo está en `talento.coddvisor.com`. Desde el
  6-dic-2026 va solo en el pie, en el grupo Coddvisor: en el menú de arriba ocupaba un lugar de
  primera fila sin llevar a ninguna parte. Cuando esté lista, se le quita la marca, se le pone su
  dirección en `href` y se decide si vuelve arriba.
- **Los grupos, en el orden en que la persona decide** (6-dic-2026): Rubros, Producto, Recursos y
  Nosotros. Rubros sale de `src/datos/rubros.ts` y cierra con «¿Su negocio es de otro rubro?
  Cuéntenos», que lleva a Contacto. «Para quién es» dejó el pie: lo reemplaza la página del rubro.
- **Los productos se nombran con un verbo** («Venda y cobre», «Pague la
  planilla»): la persona busca qué puede hacer, no el nombre de un módulo.
  Mientras no tengan página propia, llevan a su pestaña en la portada
  (`/#vender`, `/#inventario`, `/#planilla`). Son las mismas tres partes que muestra la portada. Cuando la tengan, solo cambia su
  dirección en la lista.
- **Un solo botón ámbar por página:** «Quiero probarlo», una vez. En la cabecera es el botón
  secundario (hielo), y el envío de un formulario (`.form-btn`) también es el secundario hielo, nunca
  relleno en la tinta. Una página cuya acción principal es un formulario (el libro de
  reclamaciones) usa ese ámbar para enviarlo (`.btn`, sin `.form-btn`): un botón es ámbar o hielo,
  nunca los dos. Las pantallas que nacen con `hidden` y reemplazan a la primera (la hoja guardada,
  su respaldo) llevan su propio ámbar; `pruebas/calma.test.mjs` cuenta cada pantalla aparte. Dice lo mismo en la barra
  de arriba, la cabecera, la portada y el formulario: sale de `caminos.probar` en
  `src/datos/caminos.ts`. Antes había cuatro nombres para lo mismo («Quiero
  probarlo», «Probar», «Quiero ser de los primeros», «Únase»).

En computadora, el panel de un grupo no pasa del alto de la pantalla: «Recursos» lista todas las
herramientas y se desliza por dentro (`pruebas/menu.test.mjs`).

En celular (820 px o menos), el botón con tres rayas abre el menú a pantalla
completa. Por debajo de 440 px se esconde el botón de la cabecera, que ya está en la barra de
arriba y en el menú: así caben el logotipo y el menú sin acortar su nombre.

## La portada y los tres caminos (12-dic-2026)

Quien llega tiene tres caminos, de menor a mayor compromiso, y los tres se llaman igual en todo el
sitio (`src/datos/caminos.ts`):

1. **Use una herramienta gratis** (`/herramientas/`): sin registrarse.
2. **Vea cómo funciona** (`/como-funciona/`): cada parte con un día de ejemplo.
3. **Quiero probarlo** (`/#contacto`): el único botón lleno.

La portada es clara y alterna dos fondos planos, blanco (`.seccion`) y gris azulado
(`.seccion--alterna`), nunca dos iguales seguidos. El orden (`src/pages/index.astro`):

1. **Portada partida en dos** (blanca): a un lado el título, la bajada, los tres caminos (el botón
   ámbar, el hielo y un enlace) y lo que asegura; al otro, la maqueta en un marco gris de
   radio 20: el panel «¿Cómo le va hoy?» en computadora y el teléfono en celular y tableta.
2. **Lo que le pasa hoy** (gris, `Problemas.astro`): seis problemas con las palabras del dueño y lo
   que cambia, sin caja. Cada uno lleva a la parte que lo resuelve.
3. **Qué hace** (blanca): las tres partes en pestañas, con sus pantallas de ejemplo.
4. **El 76.5 %** (gris): la cifra, quieta y en un solo color; en celular, sin las líneas que se juntan.
5. **Por rubro** (blanca): una fila por rubro de `src/datos/rubros.ts` y «Otro rubro», que lleva a
   Contacto.
6. **Herramientas** (gris): las tres primeras de `src/datos/herramientas.ts`, en tarjetas de
   lectura, y el enlace a todas.
7. **Etapa** (blanca): dónde estamos, en palabras. Sin barra de avance: ningún porcentaje sale de un
   dato.
8. **Preguntas** (gris).
9. **Contacto**: el único bloque cobalto de la página (`.bloque-fuerte`). Su texto va en un hijo con
   `data-tema="oscuro"`; el formulario va fuera del bloque cobalto, como tarjeta clara.

«Se registra una vez» vive en `/como-funciona/` (`src/components/Recorrido.astro`), que alterna
Recorrido, Flujo, Módulos y Conectado y cierra con los caminos que le faltan (`Caminos.astro` con
`omitir`). No lleva bloque cobalto.

**La página de un rubro** (`/rubros/<clave>/`) se arma sola con su entrada en `rubros.ts`: encabezado
claro partido en dos (título y teléfono, que empieza por el stock por talla), sus problemas, las tres
partes, sus lecturas en tarjetas y los tres caminos. Las lecturas se dan solo por dirección; el
nombre y la frase salen de `herramientas.ts` o del encabezado del artículo, y el armado se detiene si
una dirección no existe. Hoy hay un rubro, ropa y calzado: un rubro entra cuando el sistema ya sirve
para él.

**El teléfono** (`Telefono.astro`) es una maqueta hecha con HTML y CSS, no una imagen: pesa poco en
un celular barato, el texto se ve nítido y cambia solo cuando cambian los datos de ejemplo. Tiene
cuatro pantallas (resumen, una venta, el stock de una talla y la asistencia). Muestra la primera y
no avanza solo: debajo, un botón por pantalla la cambia; el elegido lo dice también `aria-pressed`.
El dibujo es `aria-hidden` y lleva el rótulo «Maqueta con datos inventados; no es una captura.».

**Los títulos** son grandes, de un solo color y a peso 500 (el de una tarjeta, 600). Crecen por
escalones fijos con `@media`, nunca con el ancho de la ventana, para que crezcan con el zoom de quien
lee: portada 40, 52 y 62; título interior 34, 40 y 48; sección 28, 32 y 40; tarjeta 18 y 20
(`--letra-*` en el `:root` de `estilos.css`).

Se pensaron y se dejaron: **fotos de fondo** (no hay fotos propias de negocios y no se compran) y
**el modo oscuro del sitio**, que sigue siempre claro, como se decidió antes.

## Fondos, encabezados y el bloque cobalto (12-dic-2026)

- **Dos fondos planos que alternan**, separados solo por aire (`--espacio-seccion`: 64 en el
  celular y 96 en la computadora). Son alias en `estilos.css`: `--seccion` (blanco),
  `--seccion-alterna` (gris azulado) y `--bloque-fuerte` (cobalto). No son colores nuevos:
  `colores.css` no se toca. Lo que va encima de una sección (una maqueta, el dibujo de una tarjeta)
  toma el fondo de la otra (`--contrario`).
- **La cabecera** es blanca y plana, con una línea de 1 px abajo y el logotipo en cobalto. En las
  lecturas largas (el artículo del blog, marcado con `data-lectura`) se aparta al bajar y vuelve al
  subir (EX-17, `public/sitio.js`, parte 8): es lo único que responde al desplazamiento.
- **Un solo bloque cobalto por página**, siempre `.bloque-fuerte`: el contacto de la portada o el
  cierre de una página interior (`src/components/CierreFuerte.astro`). Su contenido va en un hijo con
  `data-tema="oscuro"` y toma solo los colores del tema oscuro de `colores.css`. Adentro no van
  píldoras, ni el botón hielo (`.btn-2`, `.form-btn`, `.btn-2--claro`), ni el azul real; el
  segundo camino es un enlace de texto (`.cierre-otro`): lo revisa
  `pruebas/paginas-interiores.test.mjs` en cada `.bloque-fuerte` de `src/pages` y `src/components`.
  La página entera nunca es oscura.
- **Las páginas interiores** (Nosotros, las herramientas, Manifiesto, Constitución, Privacidad, el
  libro de reclamaciones, la 404) abren con `src/components/EncabezadoInterior.astro`: claro, corto,
  con el rótulo, el `h1` en `--letra-titulo-1` y su bajada o sus botones.
- `pruebas/calma.test.mjs`, `pruebas/portada.test.mjs` y `pruebas/paginas-interiores.test.mjs` lo
  revisan: un bloque fuerte como mucho por página, ninguna sección pintada de cobalto a mano, los
  fondos que alternan y un solo botón ámbar en la portada.

## Tarjetas de lectura, dibujos por tema e índice del artículo (12-dic-2026)

- **La tarjeta de lectura** (`src/components/TarjetaLectura.astro`, estilos en `.tarjeta-lectura` de
  `estilos.css`) no lleva caja ni sombra: el dibujo del tema, la etiqueta en una píldora neutra, el
  título y la fecha (y, en la portada y los rubros, una frase). Toda la tarjeta es un solo enlace: el
  del título, que la cubre con su `::after`. El título se subraya al pasar el puntero o al llegar con
  el tabulador (EX-18), y con `:has` el foco rodea la tarjeta entera. La usan la portada, los rubros,
  el blog, «Siga leyendo» y las herramientas: un solo marcado.
- **Un dibujo por tema** (`src/datos/ilustraciones.ts`, pintado por `Ilustracion.astro`): nueve
  dibujos propios y simples, uno por cada tema de `src/datos/temas.ts`, con los colores de la marca
  por variable (`currentColor` y `var(--grafico)`), sin texto y `aria-hidden`. Si un tema no tiene
  dibujo, el sitio no se arma. `pruebas/lectura.test.mjs` revisa los dibujos y las tarjetas.
- **El índice del artículo** (`src/pages/blog/[slug].astro` y `public/indice.js`) sale de los `##`
  del artículo. En la computadora va al lado y fijo (`position: sticky`); en el celular es una barra
  «En esta página» que se abre y se cierra al elegir una sección, con Escape o al tocar afuera. Marca
  la sección que se lee con `aria-current="location"`, sin escuchar el desplazamiento: lo hace con
  `IntersectionObserver`. Antes del primer `##`, la barra dice «Introducción» y no marca nada. Cuando
  la cabecera se aparta, la barra sube con ella. No hay barra de avance de lectura. Las guías de las herramientas tienen su
  propio índice en `public/herramientas/guia.js`, que marca igual.

## Las figuras de los artículos (23-dic-2026)

Un artículo puede explicar de un vistazo lo que su texto ya dice con seis figuras hechas solo con HTML
y CSS: la cifra grande (`fig-cifra`), las barras que comparan montos (`fig-barras`), los pasos en línea
de tiempo (`fig-pasos`), el antes y después (`fig-compara`), la lista para revisar (`fig-lista`) y el
reparto de un total (`fig-reparto`). Su hoja es `public/figuras.css` y solo la carga el artículo
(`src/pages/blog/[slug].astro`, en el `slot="cabeza"`, como las herramientas cargan la suya).

- Los colores salen de `colores.css` por su papel; sin sombras, sin degradados, nada se mueve. La
  figura toma el fondo de la otra sección (`--contrario`) y nunca pinta cobalto: el cierre sigue siendo
  el único bloque fuerte. `pruebas/calma.test.mjs` revisa la hoja como a las demás.
- Se escribe en el markdown como un bloque `<figure class="fig-…">` pegado al margen, sin líneas en
  blanco adentro (una línea en blanco lo corta), sin markdown adentro (`<b>`, `<a href>`) y sin títulos:
  si hace falta un nombre arriba, va `<p class="fig-rotulo">`.
- Siempre con su `<figcaption>`: lo que la figura quiere decir y de dónde salen las cifras. Toda cifra
  de la figura está también en el texto; si es de un ejemplo, el pie lo dice. Nada se dice solo con
  color. A lo más tres por artículo.
- Los largos de las barras y las partes los escribe el autor en `style="--fig-ancho:62%"`; la figura no
  calcula y manda el monto escrito.
- `pruebas/figuras.test.mjs` revisa que la plantilla cargue la hoja y que cada figura tenga su pie, una
  sola clase de figura, solo clases `fig-` que la hoja conoce, ninguna línea en blanco ni título, y que
  no haya más de tres por artículo.

## Herramientas gratis y blog (un solo lugar)

Cada herramienta vive en **una sola página**: la herramienta arriba y su guía
(el artículo del blog) debajo. Una página fuerte posiciona mejor en Google que
dos débiles. La lista está en `src/datos/herramientas.ts`, y de ella salen el
menú «Recursos», el pie, `/herramientas/` y `/blog/`. `/herramientas/` las agrupa en «Para su negocio»,
«Para contratar y pagar» y «Para buscar trabajo» (`herramientasPorGrupo`, por su tema); ni su título
ni el menú o el pie dicen «gratis», porque la misma lista la ve quien busca trabajo.

Reglas de toda herramienta:

1. **Se usa ahí mismo, sin registrarse y sin pedir el correo.**
2. **Nada sale de la computadora de la persona.** El cálculo corre en su
   navegador (`public/herramientas/<nombre>.js`); lo escrito se guarda solo en
   ese navegador, para no perderlo al cerrar la página.
3. **Las cuentas de dinero se hacen en céntimos** (números enteros): así
   S/ 0.10 + S/ 0.20 da S/ 0.30 exacto.
4. **Las fórmulas laborales citan la norma** (ley y artículo) y muestran la
   fecha en que se compararon contra ella, con el aviso «Revísela con su
   contador». Cuando haya un revisor colegiado, su nombre reemplaza el aviso.
5. **Entra a la lista solo cuando funciona y fue revisada con un administrador del repositorio.**
6. **La cuenta vive aparte de la pantalla, y tiene sus pruebas.** La cuenta va
   en un archivo propio que expone sus funciones en `window`, y sus funciones
   de cálculo no tocan la página: reciben datos y devuelven números. La del
   cierre de caja está en `cuenta-del-dia.js`, la del IGV en `igv-cuenta.js` (sus tasas por año, en
   `src/datos/igv.ts`, de donde la página escribe también las frases de la guía),
   las laborales en `laboral.js`, la del inventario en `inventario-cuenta.js` y la del precio y el
   margen en `precio-y-margen-cuenta.js`, que no copia nada: toma el IGV de `igv-cuenta.js` y el lector
   de montos de `cuanto-gano-cuenta.js`. Su paso 3 es el de la guía «Cómo ponerle precio», con su huella
   en `pruebas/precio-y-margen.test.mjs`.
   `laboral.js` trae además las piezas de pantalla que comparten las
   laborales («S/ 0.00» sin la cuenta de antes, la ficha de los botones).
   Los montos de todas las herramientas están en `montos.js` (regla 8). Leer
   lo escrito y escribirlo en soles no tocan la página. El número grande
   (`M.contar`) escribe la cifra final de una vez, sin contar hasta ella.
   Cada pantalla lee los campos, pide la cuenta, decide qué mensaje sale y
   pinta. Las pruebas de cada herramienta están en
   `pruebas/<herramienta>.test.mjs`: cargan la cuenta tal cual la recibe el
   navegador, y en las laborales cada cifra esperada sale de la norma que cita
   la página. `pruebas/pagina-falsa.mjs` corre la pantalla en Node, sin
   navegador, para probar lo que ve la persona y el orden de sus mensajes, y
   revisa que lo que el programa busca exista en la página.
7. **Una cuenta laboral usa la mínima de su fecha de corte, no la de hoy.** La
   gratificación de diciembre toma la remuneración del 30 de noviembre y la CTS
   de mayo, la de abril. Quien se va antes del depósito de la CTS cobra con la del
   día de su cese (TUO de la Ley de CTS, art. 3). El período de cada calculadora y
   su fecha de corte viven en `src/datos/laboral.ts` (`periodos`). La página
   escribe con esa fecha lo que la nombra («Sueldo mensual al 30 de noviembre»)
   y la etiqueta de la asignación familiar. Además le pasa el período al programa
   (`window.CODDVISOR_PERIODO`), que reescribe esa etiqueta con la cifra que
   entra en la cuenta. `L.rmv` sin fecha no da ninguna mínima: cada cuenta dice
   la suya, y el costo real dice «hoy». Los programas no escriben fechas:
   cambiar de período es cambiar ese dato y los textos de la página.
8. **Los montos están en un solo lugar: `montos.js`.** Ahí viven la regla del
   «S/» de delante, la regla de la coma decimal, el lector de montos del IGV y
   las laborales, el formato de soles y el número grande que cuenta hasta su
   valor. Cada cuenta toma de ahí sus piezas y ninguna
   tiene copia propia. Antes eran copias, y la misma falla apareció tres veces
   (#135). Toda página de herramientas carga `montos.js` antes que su cuenta.
   Si no llega, la cuenta no se registra y la pantalla dice «No cargó la
   cuenta», como cuando no llega la cuenta misma: nunca queda a medias. Lo que
   decide cada herramienta se queda en su cuenta: el cierre de caja lee el
   signo menos y distingue un casillero vacío de un 0, y el inventario no
   acepta un costo mal escrito. El IGV, las laborales y el cierre quitan el
   «S/» o el «S/.» de delante con la misma pieza; el inventario todavía no lo
   acepta. `pruebas/montos.test.mjs` revisa que cada página cargue
   `montos.js` primero, con «defer», y busca en las demás herramientas las
   huellas de las copias de antes. Es una red, no un juez: una copia escrita
   de otra forma la atrapa la revisión del cambio.

Orden acordado: cierre de caja → IGV → gratificación → vacaciones → CTS →
costo real de un integrante.

### El diseño de las herramientas (un solo lugar)

Todas comparten `public/herramientas/herramienta.css` (se carga solo en esas páginas, con
`<link slot="cabeza">`) y `public/herramientas/guia.js` (la guía de abajo). La propuesta original,
con capturas de cómo estaban antes, está en `docs/propuestas-herramientas/` de Coddvisor/coddvisor.

- **La herramienta** va en una tarjeta grande (`.lienzo`). Botones de un toque (`.seg`) en lugar de
  menús; el resultado aparece de una vez en su valor; en celular y tableta, el resultado va en una
  barra fija abajo (`.barra-movil`) mientras se escribe, con su fondo claro y su texto según el estado.
- **Cierre de caja:** hace la cuenta del día de las guías del blog, en un solo lugar
  (`public/herramientas/cuenta-del-dia.js`, probada con los casos de la guía en
  `pruebas/cuenta-del-dia.test.mjs`). Si la persona anota cada venta, cuadra el cajón y el celular;
  si no, le da la venta del día según la plata. Pasos arriba que se marcan al completarse, conteo
  con + y −, «Dónde buscar» cuando no cuadra (según el monto, o cuando falta en el cajón lo mismo
  que sobra en el celular), la hoja final lista para firmar (es lo único que sale al imprimir) y
  «Probar con un ejemplo» (el caso de la guía: faltan S/ 10).
- **IGV:** la cuenta escrita con los números de la persona, la barra «suyo / SUNAT» y los
  comprobantes que se arman solos (con el aviso del DNI en boletas de más de S/ 700).
- **Hoja de fiado** (`/herramientas/hoja-de-fiado/`, 14-dic-2026): una hoja para imprimir, una por
  cliente, con las palabras del cuaderno del fiado de `anotar-ventas.md` (Fecha, Fió, Pagó, Debe) más lo
  que se llevó y la firma. No hace cuentas ni guarda nada: por eso no está en `src/datos/herramientas.ts`
  ni en el menú. La lleva la guía `src/articulos/fiado.md`. Sus columnas viven en la lista de la página;
  el botón de imprimir lo prende `public/herramientas/imprimir.js`, que sirve para cualquier hoja con un
  botón `data-imprimir`. `pruebas/fiado.test.mjs` revisa las columnas y los enlaces.
- **¿Cuánto debo vender?** (`/herramientas/cuanto-debo-vender/`, 20-dic-2026, fichas C13 y C14): gastos fijos
  del mes (o solo el alquiler que le piden) ÷ el margen sobre el precio, por mes, por día y en ventas del
  tamaño promedio. Todo para arriba y desde la fracción exacta, con enteros (BigInt): la cuenta, con sus topes
  (1 a 31 días, margen hasta 100 %), en `public/herramientas/cuanto-debo-vender-cuenta.js`, que toma el lector
  de montos de `cuanto-gano-cuenta.js` y no escribe ninguna dirección. Los enlaces y los textos que se comparten
  (la imagen «Meta del día», dibujada en la página con los colores de `colores.css`, y el mensaje de
  WhatsApp, `wa.me` sin número) viven en `src/datos/vender.ts`. La cifra de la imagen baja de 360 a 60 puntos
  hasta caber (la meta más larga, S/ 4,000,000,000,000, cabe); si ni así cabe, no se dibuja la imagen ni se
  ofrece el botón de WhatsApp: nunca una cifra cortada. **Esta herramienta no guarda lo escrito en el
  navegador** (a diferencia de las otras, que lo guardan para no perderlo): nada se guarda sin que la persona lo
  pida. Pruebas: `pruebas/cuanto-debo-vender.test.mjs`, con los casos de la ficha comprobados aparte con
  fracciones exactas. Sin datos de ley: no tiene fecha de revisión.
- **Costo de un plato** (`/herramientas/costo-por-plato/`, 23-dic-2026): para quien vende comida. Por cada
  ingrediente (filas que se agregan y se quitan, hasta el tope): cuánto compró y en qué unidad, cuánto pagó,
  cuánto usa y su merma (0 a 90 %). Sale el costo de cada ingrediente, el de la receta, el costo por porción
  con los otros gastos, qué parte del precio de venta se va en costo y cuánto le queda por plato, con una
  barra del reparto. La cuenta (`costo-de-un-plato-cuenta.js`) lee lo escrito como fracción exacta (BigInt),
  pasa g a kg y ml a l, y redondea una sola vez, al mostrar; lo que le queda se saca del costo por porción
  que se muestra, para que los dos sumen el precio. Las unidades, los topes, los enlaces y el ejemplo viven
  en `src/datos/costo-de-un-plato.ts` y llegan al programa en `window.CODDVISOR_PLATO`. Al imprimir sale
  solo la ficha de receta (el botón lo prende `imprimir.js`). Si el precio incluye IGV, el aviso lleva a la
  calculadora del IGV. Guarda lo escrito en el navegador, como las demás de negocio. Sin datos de ley ni de
  mercado (la merma la mide cada uno): no tiene fecha de revisión. Prueba: `pruebas/costo-de-un-plato.test.mjs`.
- **Compare dos ofertas de trabajo** (`/herramientas/compare-dos-ofertas/`, 20-dic-2026; ficha 5, A10, de
  `arquitectura/talento/contenidos/herramientas-gratuitas.md` de Coddvisor/coddvisor): es para quien busca
  trabajo, y por eso no dice «gratis» sino «no le cuesta nada». De hasta tres ofertas, calcula con
  fracciones exactas (BigInt) y un solo redondeo, mitad hacia arriba, lo que le queda al mes, las horas
  entre trabajo y viaje y lo que vale su hora real, más la diferencia entre ofertas en dos números. Nunca
  dice cuál elegir. Su cuenta está en `public/herramientas/ofertas-cuenta.js` y su pantalla en
  `ofertas.js`. **Lo que puede variar vive en `src/datos/ofertas.ts`**: la convención de 52 ÷ 12 semanas
  por mes (nuestra, no de una ley; la página la dice desde ese dato), los minutos de la hora, los topes de
  cada casillero (también las cifras y los decimales que se leen; el aviso de «demasiado grande» dice el
  tope desde ese dato y habla del mes o del día según el casillero), el enlace de WhatsApp y el ejemplo. La página se lo pasa al programa en
  `window.CODDVISOR_OFERTAS`; sin él, la cuenta no se registra. Compartir abre `https://wa.me/?text=` con
  el resumen y, al pie, el enlace de la herramienta con `?de=compartido`: sin número, y nada pasa por
  nuestro servidor. Lo escrito no se guarda solo: solo con «Guardar en este teléfono».
  **La invitación a Talento** («Ver avisos de mi ciudad», con `?de=herramienta`) sale solo si
  `talento.abierto` de `src/datos/talento.ts` es verdadero; con Talento cerrado no hay invitación ni
  enlace (decisión 5 de la fundadora). No lleva la caja cobalto ni el botón ámbar. La página no enlaza a
  `/talento/...` mientras las guías de Talento no existan. Su guía está en el tema «Buscar trabajo» (un
  tema nuevo pide una migración en el sistema: los espacios de la comunidad son uno por tema; un subtema
  nuevo no la pide). Pruebas: `pruebas/compare-dos-ofertas.test.mjs` (la cuenta y sus
  casos) y `pruebas/compare-dos-ofertas-pantalla.test.mjs` (la pantalla y la página; cruza las cifras del ejemplo de la guía con la cuenta
  corrida sobre `ofertas.ejemplo`, y revisa que todo lo que la página importa esté subido a Git).
- **Aviso a un familiar antes de ir** (`/herramientas/aviso-a-un-familiar/`, 20-dic-2026, ficha 11,
  A14): es para quien va a una entrevista o a una cita con un negocio que no conoce. Escribe el negocio,
  la dirección, el día y la hora (y, si quiere, con quién se ve y el enlace del aviso) y arma un mensaje
  de WhatsApp sin número (`https://wa.me/?text=`): ella elige a quién se lo manda. Debajo, seis
  comprobaciones con la alerta de donde sale cada una, «Lo que no es» y las fuentes con su enlace.
  - **Nada se guarda ni se envía.** La página no usa localStorage, cookies, `fetch` ni `window.open`:
    solo habla con el contador propio del sitio, que nunca manda lo escrito. El formulario es
    `method="dialog"` y sin `action`, para que Enter no mande nada a ninguna dirección. Lo prueba la
    «prueba de silencio» de `pruebas/aviso-familiar.test.mjs` (llena todos los campos y comprueba que
    ninguna petición sale a otra dirección) y las pruebas de la página armada.
  - **Todo lo que dice vive en `src/datos/aviso-familiar.ts`.** La cuenta (`aviso-familiar-cuenta.js`)
    y la pantalla (`aviso-familiar.js`) no traen textos, ni la zona horaria, ni los días y meses:
    los leen de ahí, igual que las otras herramientas. La hora es la de Lima (UTC-5, sin horario de
    verano), tomada de `zona.minutosDesdeUtc`.
  - **Las seis comprobaciones** son preguntas de sí o no, donde «sí» es la señal. Cinco salen de una
    alerta de una autoridad (Ministerio de Trabajo, Autoridad Nacional de Protección de Datos
    Personales, SUNAFIL) y dicen cuál y de qué fecha. La del «medio tiempo» que termina en «invertir»
    **no** viene de una alerta: se dice «Pregunta de Coddvisor» y no se atribuye a nadie. No se citan
    alertas de Indecopi ni del Ministerio del Interior. Nunca se dice que un negocio o una oferta sea
    segura o confiable, ni «gratis».
  - **No lleva «Preguntas de otros dueños» (`PreguntasGuia`) ni el cierre de Coddvisor**, a propósito:
    esas preguntas guardan lo que la persona escribe, y esta herramienta no puede guardar nada. La
    única invitación es la de Talento.
  - **La invitación a Talento es la de las guías de Talento**, la misma de todo el sitio: la pinta
    `src/components/InvitacionTalento.astro` (sin propiedades; el componente lee su bandera y su
    texto), con el texto en `src/datos/talento-guias.ts` y la decisión en `src/talento/enlaces.ts`, y
    el enlace marcado con `?de=herramienta`. Solo sale si `talento.abierto` es `true` en
    `src/datos/talento.ts`. Hoy está en `false`: no aparece ni el texto ni el enlace. Para prenderla,
    cambiar esa línea y volver a publicar; `pruebas/aviso-familiar-pagina.test.mjs` prueba las dos
    cosas. Esta herramienta ya no tiene una invitación propia (tenía otra, con otro texto, y chocaba).
  - **El botón «Enviar a mi familiar» no lleva `data-wa`.** Ese nombre lo usa `public/sitio.js` para
    ponerle el WhatsApp de Coddvisor a los botones de contacto; si lo llevara, el mensaje iría a
    Coddvisor. Por eso se llama `data-enviar` (hay una prueba).
  - **El botón de enviar no suma en «Tocaron WhatsApp».** Lleva `data-sin-contacto`, que
    `public/contador.js` (`esContacto`) respeta: ese clic manda un mensaje de la persona a su familiar,
    no un contacto con Coddvisor. Lo que el contador sí suma en esta página: la visita, el tiempo a la
    vista y que se escribió algo (`data-calculadora`), nunca lo escrito. La respuesta «¿Alguien ve lo
    que escribo?» dice exactamente eso (hay una prueba).
  - **De dónde sale cada alerta.** Debajo de cada pregunta dice «Alerta oficial: autoridad, fecha»
    (`fuenteDe`, en `src/datos/aviso-familiar.ts`): sin artículo, porque «del Ministerio», «de la
    Autoridad» y «de SUNAFIL» no caben en una sola plantilla. Cada detalle repite lo que dice la
    alerta y no más: la pregunta del sueldo no habla de «un lugar lejos de su casa» porque SUNAFIL no lo
    dice.
  - **Su tema del blog** es nuevo: «Buscar trabajo» (`src/datos/temas.ts`), el primero que no es para
    quien lleva un negocio. Desde el 21-dic-2026 tiene guías de sobra para mostrarse como tema propio.
  - Pruebas: `pruebas/aviso-familiar.test.mjs` (la cuenta, los casos de la ficha, el largo del enlace,
    la pantalla y el silencio) y `pruebas/aviso-familiar-pagina.test.mjs` (la página armada, la bandera
    y las fuentes).
- **Arme su CV sin cuenta** (`/herramientas/cv-sin-cuenta/`, 21-dic-2026): un PDF de una hoja armado
  en el teléfono, también sin experiencia, sin librerías. No envía nada y guarda solo si la persona toca
  «Guardar en este teléfono». Textos y topes en `src/datos/cv.ts`, la cuenta en `cv-cuenta.js` y la
  pantalla en `cv.js`. **Repite los oficios, las tareas y los rótulos del CV de Talento** (repositorio del
  sistema, RF-TAL-29): si cambian allá, se cambian aquí. Pruebas: `pruebas/cv.test.mjs` y
  `pruebas/cv-pagina.test.mjs`.
- **Mensaje para pedir trabajo** (`/herramientas/mensaje-para-pedir-trabajo/`, 21-dic-2026): puesto,
  turno, distrito y, si quiere, nombre y desde cuándo; sale un mensaje para copiar o abrir en WhatsApp
  sin número. No pide DNI, edad, foto ni dirección, y no guarda nada. Datos en
  `src/datos/pedir-trabajo.ts`, cuenta en `pedir-trabajo-cuenta.js`, pantalla en `pedir-trabajo.js`.
  Prueba: `pruebas/pedir-trabajo.test.mjs`.
- **Revise una oferta antes de responder** (`/herramientas/revise-una-oferta/`, 21-dic-2026): siete
  preguntas de sí o no y la opción de pegar el mensaje para buscar sus palabras de alerta. Nunca dice que
  una oferta es buena. Lo pegado no se guarda, no se envía y no se repite en la pantalla. Lo que dice y
  las palabras viven en `src/datos/revise-oferta.ts` (las fuentes se toman de `aviso-familiar.ts`), la
  cuenta en `revise-oferta-cuenta.js` y la pantalla en `revise-oferta.js`. Prueba:
  `pruebas/revise-oferta.test.mjs`.
- **Practique su entrevista** (`/herramientas/prepare-su-entrevista/`, 21-dic-2026): elige puesto, sale
  una pregunta a la vez con espacio para anotar y, al pedirlo, una pista y un ejemplo inventado; el
  «hábleme de usted» se arma con tres elecciones. Sin puntajes, cámara ni micrófono. Solo guarda con
  «Guardar en este teléfono». Lo que dice vive en `src/datos/entrevista.ts` (sin datos de ley), la cuenta
  en `entrevista-cuenta.js` y la pantalla en `entrevista.js`. Pruebas: `pruebas/entrevista.test.mjs` y
  `pruebas/entrevista-pagina.test.mjs`.
- **Arme su aviso** (`/herramientas/arme-su-aviso/`, 21-dic-2026): para el dueño. Sale el texto del aviso
  para WhatsApp y el cartel «Se necesita personal»; al imprimir sale solo el cartel. El sueldo mínimo
  sale de `src/datos/laboral.ts`, nunca se escribe a mano. Avisa sin impedir si el texto pide sexo, edad,
  apariencia o estado civil. Textos y topes en `src/datos/arme-su-aviso.ts`, la cuenta en
  `arme-su-aviso-cuenta.js` y la pantalla en `arme-su-aviso.js`. Guarda en el teléfono solo con el botón.
  También avisa del mínimo de noche, desde 4 horas al día con medio tiempo y de más de 48 horas a la
  semana, con las cifras y normas de `jornadaLegal` (`src/datos/laboral.ts`).
  Prueba: `pruebas/arme-su-aviso.test.mjs`.
- **¿Me conviene ir hasta allá?** (`/herramientas/me-conviene-ir-hasta-alla/`, 23-dic-2026): para quien
  busca trabajo. De uno o dos trabajos (sueldo, pasaje de ida y vuelta por día, días a la semana, horas de
  trabajo y de viaje al día) saca lo que le queda al mes después de pasajes, las horas fuera de casa y lo que
  gana por cada una, con una barra de cuánto de ese tiempo es viaje; con dos, cuál deja más por hora y la
  diferencia al mes. Nunca dice si aceptar. Es la hermana corta de «Compare dos ofertas»: usa sus mismas
  semanas del mes (`ofertas.convencion`, tomadas en `src/datos/ir-hasta-alla.ts`) y la enlaza para sumar
  comida u otros gastos. Fracciones exactas (BigInt) y un solo redondeo, mitad hacia arriba, en
  `ir-hasta-alla-cuenta.js`, que lee los montos con `montos.js`; pantalla en `ir-hasta-alla.js`. No guarda ni
  envía nada (prueba de silencio). Muestra como referencia el sueldo mínimo de `minimaVigente()`
  (`src/datos/laboral.ts`), con su norma y su fecha; la cuenta no lo usa. Se comparte por WhatsApp sin número
  o se imprime (`imprimir.js`; al imprimir sale solo el resultado). Prueba: `pruebas/ir-hasta-alla.test.mjs`
  (los seis casos de la ficha, y las cifras de la guía cruzadas con la cuenta).
- **Mensajes de WhatsApp para su negocio** (`/herramientas/mensajes-de-whatsapp-para-su-negocio/`, 23-dic-2026):
  para el dueño. Escribe el nombre, el rubro, el horario de cada día, los medios de pago, si hace delivery y en
  qué zona, su política de cambios y su celular. Salen, cada uno con su botón de copiar, la bienvenida, el
  mensaje de fuera de horario, hasta diez respuestas rápidas (sin delivery no salen las de delivery, entrega y
  pedido en camino; sin Yape, no sale la de cómo pagar con Yape), el mensaje para pedir su opinión y el enlace
  `https://wa.me/` + el número solo con dígitos + `?text=` + el primer mensaje codificado, con su código QR
  para imprimir (al imprimir sale solo el cartel) o descargar en PNG. Con menos de 9 dígitos no hay enlace.
  **Cada texto sale de `plantillas`, por su clave, en `src/datos/mensajes-whatsapp.ts`**: la página no escribe
  ninguno. La cuenta está en `mensajes-whatsapp-cuenta.js` y la pantalla en `mensajes-whatsapp.js`. **El QR
  se arma en el navegador** con `public/herramientas/qr.js` (norma ISO/IEC 18004, modo de bytes, nivel M, sin
  librerías ni servicios de afuera), con los colores `--qr` y `--qr-fondo` de `colores.css`; sirve para
  cualquier otra herramienta. Su prueba lo lee de vuelta con un lector escrito aparte y compara la huella del
  QR del ejemplo, que el 23-dic-2026 leyó el lector de QR de macOS (CoreImage): si el dibujo cambia, hay que
  volver a leerlo con un lector de verdad antes de cambiar la huella. Cita los precios en soles (Ley 29571,
  arts. 5, 6 y 7) y los mensajes masivos (art. 58.1 e), texto de la Ley 32323), leídos el 23-dic-2026, con
  «Revísela con su contador». No guarda ni envía nada. Prueba: `pruebas/mensajes-whatsapp.test.mjs`.

Las cuatro primeras son para quien busca trabajo: no dicen «gratis», no llevan `PreguntasGuia` ni el
cierre de Coddvisor, y la única invitación es `InvitacionTalento.astro` (hoy apagada).
- **La guía conserva todo su texto** (es lo que posiciona en Google). Arriba, «En 30 segundos» y
  un índice que marca la parte que se lee. El paso a paso muestra la cuenta entera desde el principio,
  en la tarjeta de al lado (`data-paso` y `data-l`): no se arma al bajar.
  «Si no cuadra» va en tarjetas, con las mismas palabras.

## Artículos del blog sin calculadora

Hay temas que no llevan una herramienta propia (un subsidio, el sueldo mínimo).
Cada uno es un archivo de texto en `src/articulos/<nombre>.md` y se publica solo
en `/blog/<nombre>/`, con el mismo molde (`src/pages/blog/[slug].astro`). El
índice del blog los junta con las guías de las herramientas, por fecha.

Para agregar uno: copie el borrador aprobado a `src/articulos/`, sin las notas
internas, y complete su encabezado: `titulo`, `resumen`, `categoria`,
`lectura`, `publicada`, `cierre` (la única mención de Coddvisor) y
`enlaces` (una lista de herramientas a las que lleva). El artículo que se comparó con una norma suma
`verificada` y `fuentes` (vea «Las fuentes de una guía», más abajo), las dos o ninguna: solo entonces la
página dice «Verificada contra la norma». Uno de puro consejo no las lleva
(`pruebas/articulos-sin-norma.test.mjs`). Si el tema tiene fecha de fin, sume
`vence` y `vencido`: desde el día siguiente el artículo muestra ese aviso
arriba y el blog lo marca «Terminó», aunque nadie vuelva a publicar el sitio.
Lo hace `public/vence.js`, la misma pieza para todo lo que cambia con una
fecha: lo que lleva `data-vence="AAAA-MM-DD"` aparece desde el día siguiente y
lo que lleva `data-hasta` se va. Al armarse, la página ya lo trae así si la
fecha pasó (`yaVencio`, en `src/datos/vence.ts`). La calculadora de
gratificación lo usa para su plazo. Lo que lee Google (el título, la
descripción) no cambia sin volver a publicar: por eso no lleva fechas.

**Las tablas.** Al armar el sitio, cada tabla de un artículo queda dentro de una caja: la pone
`astro.config.mjs` y su estilo es `.tabla-caja`, en `public/estilos.css`. Una tabla más ancha que
su caja se desliza de lado dentro de ella. La barra de deslizar del navegador y la última columna
cortada avisan que hay más tabla de ese lado (sin sombras, por la calma), y la página no se mueve. En el celular, la caja llega a los bordes de la pantalla. Una tabla
que cabe se ve igual que sin la caja. Aun así, en el celular se lee mejor una tabla de pocas
columnas. Una tabla escrita a mano en HTML no entra sola en su caja: va dentro de
`<div class="tabla-caja">`. Una tabla de markdown (con `|`) no se envuelve a mano: saldría en dos
cajas. `pruebas/tablas.test.mjs` falla en los dos casos.

**Las tablas y el teclado.** Si una parte del texto de la tabla queda oculta, su caja recibe el foco
del teclado, para moverla con las flechas. También recibe un nombre para los lectores de pantalla:
«Tabla:» y el título bajo el que está. Lo hace `public/tablas.js`, que cargan los artículos.
Chrome, Edge y Firefox ya daban ese foco solos; Safari no (WebKit, error 277290). Una tabla que se
ve entera no es una parada del teclado. Lo eligió la fundadora el 28-nov-2026, entre tres
soluciones. Las otras eran una parada en cada tabla, o esperar a que Safari lo arregle.

**Las fórmulas.** Una fórmula o una dirección larga entre acentos graves (`` `=SI(...)` ``) no tiene
espacios donde partirse. En el celular se parte donde haga falta, y al copiarla sale entera.

**Los soles y el %.** «S/» y su número van siempre en la misma línea, y el número y su «%» también.
Al terminar de armar el sitio, `astro.config.mjs` cambia ese espacio por uno que no se parte
(`&nbsp;`). Lo hace en todas las páginas, así que en una guía se escribe «S/ 12,000» o «25 %», con un
espacio común. Vale también para «US$». Solo cambia el texto que se lee: no toca atributos,
programas ni código. Con `npm run dev` no se ve; se ve con `npm run build` y en la vista previa. Lo
que las calculadoras escriben en el navegador no pasa por ahí. `pruebas/con-su-numero.test.mjs` lo
cuida.

## Calendario de revisión

Fechas en que algo del sitio queda viejo si nadie lo revisa:

| Cuándo | Qué revisar |
|---|---|
| El día que Coddvisor Talento abra al público | Quitar «todavía no está abierto al público» de `src/talento/guias/pedir-trabajo-por-whatsapp.md` y `que-hacer-si-no-le-contestan.md`, aquí y en su original de Coddvisor/coddvisor |
| Antes del 30 de junio de 2027 (si vence, el sitio entero deja de armarse) | `src/talento/guias/`: `pedir-trabajo-por-whatsapp.md`, `hableme-de-usted-como-responder.md` y `cv-en-el-celular-sin-experiencia.md`. Releer sus alertas y los pasos del celular, y poner el `cierto_hasta` y las fechas de lectura nuevas, aquí y en su original de Coddvisor/coddvisor |
| Antes del 31 de diciembre de 2027 (si vence, el sitio entero deja de armarse) | Las otras seis guías de `src/talento/guias/`: releerlas y poner el `cierto_hasta` nuevo, aquí y en su original |
| 30 de junio de 2027 (las alertas se leyeron el 15 de diciembre de 2026; se revisan cada seis meses) y antes, si una autoridad publica una alerta nueva | `src/datos/aviso-familiar.ts`: volver a leer las cuatro alertas de El Peruano de `fuentes` (que sigan en pie, con su fecha y su enlace), y poner la fecha de lectura nueva. Si una autoridad publica una alerta nueva sobre ofertas de trabajo falsas, agregarla a una comprobación con su `fuentes`; una comprobación sin alerta se queda como «Pregunta de Coddvisor» |
| Antes del 31 de marzo de 2027, y antes si una autoridad publica una alerta nueva | Las señales, las palabras de alerta y las fuentes de «Revise una oferta» (`src/datos/revise-oferta.ts`; las fuentes, en `src/datos/aviso-familiar.ts`), y los canales de denuncia (`denuncias` y `leidasLasDenuncias`, en el mismo archivo), que se revisan antes si cambia un número o un canal |
| 31 de diciembre de 2027, o antes si WhatsApp Business cambia sus menús | La guía de «Mensajes de WhatsApp para su negocio»: que «Herramientas para la empresa», la bienvenida, el mensaje de ausencia y las respuestas rápidas con «/» sigan llamándose y funcionando así, y que `https://wa.me/` siga abriendo el chat con `?text=`. Las normas que cita (Ley 29571, arts. 5, 6, 7 y 58.1 e)), si se modifican antes |
| 31 de diciembre de 2027, o antes si WhatsApp cambia lo que mencionan | Los cinco artículos de consejo para contratar (cartel, cómo responder, entrevista, primer día y primer mes): releerlos |
| Antes del 31 de diciembre de 2026 (el subsidio se revisó el 22 de diciembre) | `src/articulos/subsidio-microempresas.md`: ver en la página del Ministerio de Trabajo si hubo otro grupo de pago o cambió algo, y actualizar `verificada`. La lista salió el 29 de noviembre (R.M. 381-2026-TR); el segundo pago se anunció el 21 de diciembre |
| Cuando se publique la ley que pasa feriados al lunes (el Gobierno la anunció para 2027; al 13-dic-2026 no existe) | De inmediato: la tabla y el aviso de `src/articulos/feriado-trabajado.md`, y una migración que mueva esas fechas en `sitio.feriados`, porque el libro de reclamaciones cuenta su plazo con ellas |
| Noviembre de cada año | `src/articulos/feriado-trabajado.md`: poner la lista **completa** de feriados del año que viene (así la página no queda vieja después de cada uno) y, antes de ella, los que todavía falten del año en curso; con Jueves y Viernes Santo de ese año, las mismas fechas que `sitio.feriados`, y mover `vence` al 1 de enero posterior. Si el Gobierno declara no laborables el 24 o el 31 de diciembre, decir que obligan al sector privado solo si se acuerda |
| Noviembre de cada año | `src/articulos/calendario-de-ventas-2027.md`: armar el del año que viene en un archivo nuevo (2028, 2029…), con sus fechas y días de la semana, y su prueba (`pruebas/calendario-2027.test.mjs`, con otro `AÑO`). El de 2027 se queda: desde el 2 de enero de 2028 muestra su aviso de vencido. Si el Gobierno traslada un feriado o cambia la lista del D. Leg. 713, corregir la tabla |
| 31 de diciembre de 2026 | El subsidio termina. El aviso sale solo; decidir si se retira el artículo |
| Enero y febrero de 2027 (la fecha de clases de 2027 ya está escrita desde el 22 de diciembre de 2026) | `src/articulos/campana-escolar.md`: ver si una región cambió su fecha o si salió el nuevo reglamento de colegios privados. Las fechas vienen de la R.M. 751-2026-MINEDU, y `pruebas/campana-escolar.test.mjs` solo acepta las de esa norma. Desde el 1 de mayo de 2027 la guía muestra su aviso de vencida: en noviembre de 2027, armar la de 2028 |
| Enero de 2027 (cuando salga el D.S. de la UIT de 2027) | `src/articulos/boleta-con-dni.md`: decidir si el tope de 8 UIT se escribe en soles con la UIT de 2027 y su D.S. Si se escribe, ajustar en `pruebas/boleta-con-dni.test.mjs` la prueba que hoy prohíbe todo monto en soles junto a la UIT. La escena del 2 de enero queda en pasado: ver si se cambia |
| Enero de 2027 (cuando salga el D.S. de la UIT de 2027) | Los montos en soles que dicen «2026» o «con la UIT de 2026»: `declarar-en-cero.md`, `yape-plin.md`, `lista-clientes.md`, `inventario-talla-color.md` y las demás guías y calculadoras que usan la UIT. Siguen siendo ciertos, pero quedan viejos |
| Enero de 2027 | `src/articulos/declarar-en-cero.md`: cambiar el enlace al cronograma de SUNAT de 2027 |
| Enero de 2027 | IGV: ya no hay que cambiar sus tasas. La calculadora elige la del año de la venta, y la guía escribe cada tasa con su año («en 2026 …; desde el 1 de enero de 2027 …»), desde `src/datos/igv.ts` (resuelto el 13-dic-2026). Falta: volver a publicar el sitio en enero, para que la guía deje de nombrar 2026, y antes del 1 de enero de 2028 confirmar en SUNAT que la tasa especial terminó y que no hay una ley que la alargue. Las cifras que la calculadora trae escritas para quien todavía no carga su programa siguen siendo las de 2026 (el programa las cambia al abrir, con el año de la persona): pasarlas a 2027 junto con su prueba «al abrir» de `pruebas/igv.test.mjs`. CTS: revisar si se aprobó el proyecto de ley que amplía el retiro total |
| Enero de 2027 | `src/articulos/ventas-cliente.md`: la UIT del año nuevo y las multas en soles; el párrafo de diciembre, con los feriados, la gratificación y sus días de la semana. El reparto del 18 % del IGV en sus fuentes ya dice 2026 y 2027, y `pruebas/igv.test.mjs` lo compara con la cuenta (resuelto el 13-dic-2026) |
| Cuando salga el decreto del mínimo de S/ 1,300 (primer semestre de 2027) | Agregar la fila en `src/datos/laboral.ts` y actualizar `src/articulos/sueldo-minimo.md` (su tabla dice «estimado»). La gratificación y la CTS toman solas la mínima de su fecha de corte. Si la fila rige desde el 30 de abril de 2027 o antes, cambia la asignación de la CTS de mayo: su prueba compara el ejemplo de la guía («S/ 123 de asignación familiar») con lo que pinta la página, y la guía se corrige con eso. Si la fila rige después del 30 de noviembre de 2026, la asignación de abril ya no es la de la gratificación de diciembre: el ejemplo tiene que nombrar las dos, y la prueba lo pide |
| Después del 17 de mayo de 2027 | CTS: pasar al depósito de noviembre de 2027. En `periodos.cts` de `src/datos/laboral.ts`: el semestre de mayo a octubre, la fecha de corte del 31 de octubre (TUO de la Ley de CTS, art. 21), el depósito y la gratificación de julio de 2027, con su corte del 30 de junio. Después, los textos de la página, las fechas de ejemplo de sus campos de fecha (`value` en `cts.astro`; una prueba revisa que caigan en el semestre) y la ficha de la CTS en `src/datos/herramientas.ts`, que dice «mayo» |
| 16 de diciembre de 2026 | Gratificación: nada que publicar. Desde ese día la página dice sola, en el navegador, que la de diciembre de 2026 venció el 15 y que la de julio se paga hasta el jueves 15 de julio de 2027 (`public/vence.js`; el plazo sale de `plazoGratificacion` y `plazoSiguienteGratificacion`, en `src/datos/laboral.ts`). Basta abrirla y ver que lo diga. El título y la descripción ya no llevan año (resuelto el 13-dic-2026) |
| Fines de mayo de 2027 | Gratificación: pasar al semestre de enero a junio. En `src/datos/laboral.ts`, el período nuevo en `periodos.gratificacion`, con la fecha de corte del 30 de junio (D.S. 005-2002-TR, art. 3.2); el plazo del 15 de julio y el aviso de después salen solos de esa fecha. `periodos.cts.grati` sigue en la de diciembre de 2026 hasta el paso de la CTS de noviembre. Después, los ejemplos de la guía que nombran meses del semestre de julio a diciembre («entró el 10 de agosto», «se va el 31 de agosto») con su prueba, el título de la guía y su resumen en `src/datos/herramientas.ts` («Gratificación de diciembre», «antes del 15»). Si para entonces no salió el decreto de la mínima de 2027, la asignación sale con la mínima vigente al 30 de junio que esté en la tabla: comprobar que sea la que rige |
| Abril y octubre de cada año | Revisión de las fórmulas laborales antes de los depósitos de CTS y las gratificaciones |
| Noviembre de cada año | Libro de reclamaciones: cargar los feriados nacionales del año que viene en `sitio.feriados` (una migración nueva). El panel avisa si faltan. Si el Gobierno traslada feriados, también es una fila |
| Cuando SUNAT cambie una norma del mapa (vea «Las fuentes de una guía»), y cada vez que se verifique una guía que cita una | `pruebas/normas-por-capitulo.json`: abrir los archivos de la carpeta de esa norma y ver que cada artículo siga en su capítulo. Poner la fecha en su `comprobado` y, si algo cambió, corregir el mapa. `pruebas/fuentes.test.mjs` falla si una guía se verificó después de esa fecha |

## Las fuentes de una guía

Cada fuente del encabezado es un par: `norma` dice la norma y su artículo, y `enlace`, dónde leerla.

SUNAT publica algunas normas en un PDF por capítulo. Para esas, el enlace va al PDF que trae el
artículo citado:

```yaml
fuentes:
  - norma: "Reglamento de Comprobantes de Pago, art. 15: hasta S/ 5, el comprobante es facultativo"
    enlace: "https://www.sunat.gob.pe/legislacion/comprob/regla/capituloIV.pdf"
```

- Primero la norma y después su artículo: «art. 15» o «arts. 4 y 8». Un numeral o un inciso va con
  su palabra: «num. 1», «inc. 3.10».
- Una fuente por norma y por capítulo. Si cita artículos de dos capítulos, van en dos fuentes.
- Un enlace en el texto de una guía o de una página lleva la cita en su propio texto:
  `[Reglamento de Comprobantes de Pago, art. 15](https://www.sunat.gob.pe/legislacion/comprob/regla/capituloIV.pdf)`.
- Una mención sin artículo enlaza el índice de la norma.
- La norma se nombra como en el mapa, en `se_cita_como`. Con otro nombre, la prueba puede no verla o
  tomarla por otra: el nombre de la Ley del Impuesto a la Renta está dentro del de su Reglamento.

`pruebas/fuentes.test.mjs` falla si un enlace no lleva al capítulo de su artículo, y dice cuál es.
Qué artículos trae cada archivo está en `pruebas/normas-por-capitulo.json`. Hoy trae el Reglamento de
Comprobantes de Pago, la Ley del Impuesto a la Renta y su Reglamento. Los enlaces de las demás normas
se revisan a mano. Faltan la Ley del IGV y su Reglamento. También falta el Código Tributario, que SUNAT
publica por libros y por tablas.

## Una página nueva

1. Crea el archivo en `src/pages/` (por ejemplo `seguridad.astro` → `/seguridad/`).
2. Empieza con el molde, que pone el menú, el pie y los íconos:

```astro
---
import Base from '../layouts/Base.astro';
---
<Base titulo="Título en la pestaña | Coddvisor" descripcion="Lo que dice Google debajo.">
  <!-- contenido -->
</Base>
```

3. Si debe ir en el menú o en el pie, agrégala en `src/datos/navegacion.ts`.
4. Entra sola al mapa del sitio. Si todavía no debe aparecer en Google, ponle `sinIndice` en el molde
   (`<Base sinIndice …>`): así queda fuera de los buscadores y del mapa a la vez.

## La versión de Astro va fija

En `package.json` dice `"astro": "7.4.5"`, sin `^` delante. Así, el sitio se
arma siempre con la misma versión, en tu computadora y en Cloudflare. Una
versión nueva de Astro no entra sola: se actualiza a propósito, en una rama de
prueba, y se revisa como cualquier otro cambio.

Con Astro viene `@astrojs/markdown-satteri`, el programa que convierte el markdown de los artículos
en HTML. `package.json` lo nombra porque `astro.config.mjs` lo usa para poner cada tabla en su caja.
Va en la misma versión que pide Astro: al subir Astro, se sube también esa línea.
`pruebas/tablas.test.mjs` falla si no coinciden.

## Los colores (un solo lugar)

`public/colores.css` es una copia exacta del archivo de colores de la marca.
Si la marca cambia un color, se reemplaza ese archivo entero por el nuevo, y no
se toca nada más. `estilos.css` solo agrega unos tonos de apoyo para lo que va
sobre cobalto (al inicio del archivo, en `:root`), los alias de los fondos
(`--seccion`, `--seccion-alterna`, `--bloque-fuerte`) y dice qué color usa cada
pieza.

La página es clara: secciones blancas y gris azuladas que alternan y un solo
bloque cobalto (vea «Fondos, encabezados y el bloque cobalto»). Por eso `<html>`
lleva `data-tema="claro"`: la página no cambia con el modo oscuro del teléfono;
el bloque cobalto toma el tema oscuro en su propio hijo.

## Verlo en tu computadora

Necesitas Node 24 (el archivo `.nvmrc` lo dice). La primera vez, en la carpeta del repositorio:

```bash
npm ci
```

Después, cada vez que quieras verlo:

```bash
npm run dev
```

Abre `http://localhost:4321` en el navegador. Cada cambio que guardes se ve al
instante. Para apagarlo: `Ctrl + C`.

Para revisar exactamente lo que se va a publicar:

```bash
npm run build && npm run preview
```

Antes de dar un cambio por terminado (arma el sitio y después corre las pruebas: algunas, como la
del mapa del sitio, leen las páginas armadas):

```bash
npm run verificar
```

En `npm run dev` no corre la función del formulario: usa su camino de respaldo. El contador no
suma (solo cuenta en `www.coddvisor.com`). El panel `/equipo/` sí funciona contra la base real si
entras con la cuenta del equipo. Las pruebas usan un PostgreSQL de prueba (PGlite) con la misma
migración de `supabase/migraciones/`, así que revisan las funciones y los permisos de verdad.

## Correo y WhatsApp (un solo lugar)

En `src/layouts/Base.astro`, la etiqueta `<body>` lleva dos datos:

- `data-correo="equipo@coddvisor.com"`: a qué correo escriben los formularios.
- `data-whatsapp=""`: el número con código de país, solo dígitos (ejemplo:
  `51987654321`). Mientras esté vacío, los botones de WhatsApp no se muestran.
  Cuando se llena, aparecen los botones.

El formulario de contacto **ya no depende de esos dos datos para funcionar**:
guarda el pedido en el servidor (ver «Pedidos de contacto»). Solo si el
servidor no responde, abre WhatsApp (si hay número) o el correo con el mensaje
ya escrito, y además lo muestra en pantalla con un botón «Copiar mensaje».

## Pedidos de contacto

Cuando alguien pulsa «Quiero ser de los primeros», pasa esto, en este orden:

1. **Se guarda** en la base del sitio (Supabase, proyecto `coddvisor`). La persona ve «Listo,
   recibimos sus datos» solo cuando ya quedó guardado. Con el pedido se guarda qué páginas del sitio
   leyó antes de escribir (ver «Visitas y panel del equipo»).
2. **Se avisa** con un correo a `equipo@coddvisor.com`, que manda Resend. El
   correo trae un enlace para escribirle por WhatsApp con un toque.

**Por qué en dos pasos separados:** si el correo falla o cae en spam, el
pedido no se pierde: sigue en la base. Es como el cuaderno de pedidos de una
tienda: el aviso por teléfono puede no llegar, pero lo anotado queda anotado.

**Si pulsa dos veces** o la señal del celular reenvía el formulario, el pedido
queda una sola vez: cada formulario lleva un número único y la base rechaza el
repetido. Tampoco llegan dos correos.

**Si la base no responde**, el formulario usa el camino de antes (abre el
correo o WhatsApp con el mensaje escrito) y muestra el mensaje para copiarlo.
Lo peor que puede pasar es lo que pasaba antes; nunca menos.

### Revisar los pedidos

En el panel **`/equipo/`**, sección «Quiénes dejaron sus datos». Ahí está cada pedido, qué leyó
antes de escribir, el botón «Escribir por WhatsApp» y el botón **«Ya le escribimos»**, que anota la
hora y quién lo marcó. No hace falta escribir consultas.

**Pedidos sin aviso:** si a un pedido no le llegó el correo (Resend falló), en Supabase queda con
`aviso_enviado_en` vacío. Para verlos: Supabase → proyecto `coddvisor` → **Table Editor** →
esquema `sitio` → `pedidos_contacto`, filtrando `aviso_enviado_en` vacío.

**Plazo de privacidad:** la página de privacidad promete guardar los pedidos 12 meses si no
empezamos a trabajar juntos. Una vez al mes, revisa en el Table Editor los pedidos con más de 12
meses. Borrar datos personales a pedido de la persona o por ese plazo es la excepción a «nada se
borra»: lo exige la ley.

**Los pedidos de antes (Cloudflare D1):** hasta el 24-nov-2026 el formulario guardaba en
Cloudflare D1, base `coddvisor-contacto`. Esos pocos pedidos se copian una vez a Supabase: en la
consola de D1, `SELECT * FROM pedidos_contacto;`, se exporta el resultado y se pasa a quien
mantiene el sitio para insertarlo. Hecho eso, la base D1 y su conexión en Pages ya no se usan.

## Preguntas en las guías

Decisión de la fundadora del 26-nov-2026. La propuesta completa, y cómo sigue hacia la comunidad,
está en `arquitectura/propuestas/comunidad.md` de Coddvisor/coddvisor.

Al final de cada guía (las seis herramientas con guía y todos los artículos de `src/articulos/`; la de «Aviso a un familiar antes de ir» no las lleva, porque la herramienta no puede guardar nada de lo que la persona escribe):

1. **«¿Le sirvió esta guía?»** Sí o No. Si dice No, puede escribir «¿Qué le faltó?», sin nombre. Se
   suma por día y página (`sitio.opiniones_dia`), como el contador. Desde fuera de
   `www.coddvisor.com` no suma.
2. **«Preguntas de otros dueños»**: las ya respondidas, con «A mí también me pasa». Salen en el HTML
   al publicar el sitio (para Google) y el navegador suma las que se respondieron después. Si la base
   no responde al publicar, la guía sale igual, sin preguntas.
3. **«Haga su pregunta»**: la pregunta y cómo se presenta la persona: su nombre de pila y su rol con
   el negocio descrito («Rosa», y debajo «Dueña de una bodega en Arequipa, 2 a 5 personas»). Nunca
   el apellido, el distrito, el RUC ni el régimen. Puede elegir «Publicar sin firma». Los tamaños
   grandes se guardan pero no se publican.

**La base publica cada pregunta con la misma regla que la página.** Sin firma, lo que entrega la
base de una pregunta no lleva nada de quien preguntó (ni rol, ni rubro, ni región, ni tamaño), y
nunca lleva un tamaño de los que no se publican. Qué tamaños se publican lo dice la tabla
`sitio.tamanos`; `servidor/firma.js` lleva la misma lista (`muestra`) para la vista previa «Se verá
así», que decide antes de enviar. `pruebas/preguntas-lo-que-se-publica.test.mjs` exige que las dos
digan lo mismo: si cambia una, cambie la otra en la misma solicitud. La base no conoce las listas de
roles, rubros y regiones: un código que no está en `servidor/firma.js` sale tal como se guardó. El
panel del equipo recibe, como antes, la firma tal como se guardó (migración
`20261129003000_sitio_preguntas_lo_que_se_publica.sql`).

**Nada se publica sin respuesta del equipo.** La pregunta llega a `/api/pregunta`, que la revisa y
la guarda con `sitio_registrar_pregunta`. Si hay `RESEND_API_KEY` en Cloudflare, avisa al equipo por
correo.

**Que la respuesta no quede en el vacío:**
- El navegador crea un **enlace propio** (`/pregunta/#…`) y lo guarda. La persona puede copiarlo o
  mandárselo por WhatsApp. La base guarda solo su huella, como las invitaciones.
- Al volver al sitio desde ese navegador, una franja abajo dice «Su pregunta ya tiene respuesta»
  (pregunta a la base como mucho cada 30 minutos).
- Si pidió **aviso por correo**, al responder la base manda el correo por Resend (pg_net y la clave
  `resend_api_key` de la bóveda de Supabase, la misma de antes) y **borra el correo**. Sin esa clave
  no sale el aviso y el panel lo dice; el correo se borra igual a los 60 días
  (`dias_aviso_respuesta`). El panel nunca ve el correo, solo «Pidió aviso».

### Responder en el panel

Pestaña **Preguntas** de `/equipo/`, con el permiso nuevo **«Responder preguntas»** (al empezar:
Líder y Administrador; se cambia en Configuración):

- **Por responder**, las más antiguas primero. La meta es responder en menos de 24 horas.
- **Responder y publicar**. Se puede editar la respuesta después.
- **Guardar la pregunta corregida**, para quitar un DNI, un celular u otro dato personal. El
  historial (`sitio.preguntas_cambios`) dice quién y cuándo, sin guardar el texto anterior.
- **Archivar por…** (spam, ofensiva, no es del tema, datos personales, repetida, otro): deja de
  verse y se borra el correo de aviso. **Devolver** la trae de vuelta. Nada se borra.
- **Quitar a pedido de quien la hizo**: solo cuando la persona lo pidió. No se deshace (ver «Quitar
  una pregunta a pedido»).
- **¿Le sirvió la guía?** de los últimos 30 días y **lo que les faltó**.

### Quitar una pregunta a pedido

El aviso de privacidad (`src/pages/privacidad.astro`, «Cuánto tiempo los guardamos») promete que una
pregunta que se quita a pedido de quien la hizo deja de verse en la guía y en la comunidad, se guarda
sin publicarse por si alguien reclama, y a los dos años se borran su texto y su firma (Código Civil,
art. 2001 inc. 4; reglamento de la Ley 29733, arts. III.2 y 82.3). Lo cumple la base del sitio
(migración `20261129050000_sitio_preguntas_quitadas_a_pedido.sql`):

- El botón llama a `sitio_quitar_pregunta_a_pedido`, que la archiva con el motivo `a_pedido`. Desde
  ahí la base no la deja cambiar: nadie la devuelve, la responde ni la corrige, ni desde el panel ni
  a mano. El panel no la vuelve a listar, y el enlace propio de la persona dice que se quitó, sin el
  texto. Si alguien reclama, la ve el dueño del proyecto en el editor de Supabase (esquema `sitio`).
- Los dos años son un parámetro legal (`sitio.parametros_legales`, `preguntas_quitadas_anios_bloqueo`),
  como los del libro, y se cuentan desde que se quitó, con el valor que regía ese día. Al abrir la
  pestaña Preguntas, la base vacía el texto, la firma y la respuesta de lo que ya pasó sus años, y
  anota `olvidada_en`. Si nadie abre la pestaña, el borrado espera a que alguien la abra.
- La comunidad la deja de mostrar en su copia siguiente (cada hora): la lista que lee solo trae las
  publicadas. La comunidad no guarda nada de lo que el sitio deja de publicar.
- **Lo que no hace sola:** la pregunta sigue en el HTML de la guía hasta que se vuelve a publicar el
  sitio. Después de quitarla, hay que volver a publicar el sitio ese mismo día (el panel lo recuerda),
  y revisar la guía y la comunidad antes de confirmárselo a la persona. Tampoco encuentra una pregunta
  que ya no está entre las 50 publicadas o las 20 archivadas más nuevas del panel.

**Para encenderlo:** aplicar `supabase/migraciones/20261129050000_sitio_preguntas_quitadas_a_pedido.sql`
con el conector, después de aprobar su solicitud, y antes de publicar el aviso que lo promete. No toca
nada del libro de reclamaciones: se puede aplicar antes que la del sello y la del aviso de tope
(`pruebas/preguntas-para-la-comunidad.test.mjs` lo exige). No hace falta volver a publicar el sitio
para la base, pero sí para que el panel tenga el botón.

### Topes y ajustes

En la pestaña Configuración, sin tocar el programa: preguntas por día en una guía (30) y en todo el
sitio (300), «¿Qué le faltó?» por día y guía (50), preguntas que se muestran por guía (20) y días que
se guarda el correo de aviso (60). Cada ajuste con número tiene su rango en `sitio.ajustes`
(`minimo` y `maximo`).

### Para encenderlo

1. Aprobar la solicitud de revisión.
2. Aplicar la migración `supabase/migraciones/20261126120000_sitio_preguntas.sql` en el proyecto del
   sitio con el conector de Supabase, como el 24-nov. Hasta entonces, las guías se ven igual y la
   pregunta responde «No pudimos enviar su pregunta».
3. Volver a publicar el sitio cuando haya respuestas, para que entren al HTML (el navegador ya las
   muestra antes).
4. Aplicar también `supabase/migraciones/20261129003000_sitio_preguntas_lo_que_se_publica.sql`, con el
   mismo conector y después de aprobar su solicitud: hace que la base publique cada pregunta con la
   regla de la página. No hace falta volver a publicar el sitio. Se aplicó el 28-nov-2026 (hora de
   Lima). La del sello del libro va después, aunque su archivo va antes (ver «Libro de
   reclamaciones», «Para encenderlo», paso 4).
5. **Para la comunidad**, aplicar `supabase/migraciones/20261129020000_sitio_preguntas_para_la_comunidad.sql`,
   con el mismo conector y después de aprobar su solicitud. **Antes, el aviso de privacidad
   (`src/pages/privacidad.astro`) tiene que decir que las preguntas de las guías se muestran también
   en la comunidad**: desde que se aplica, cualquiera puede bajar todas las publicadas, también las
   que pasan de las 20 que muestra cada guía. Lo dice desde la versión `2026-11-29.3` del aviso (o la
   que lleve `servidor/privacidad.js` si se publicó otro día): el sitio con esa versión tiene que estar
   publicado antes de aplicar esta migración, y con quién es responsable de los datos y su domicilio
   en `servidor/titular.js` (reglamento de la Ley 29733, art. 6.1.1). Hoy está vacío porque la empresa
   todavía no está constituida: se llena con la persona natural o con la empresa, y el aviso lo muestra
   solo. La versión `2026-11-29.3` dice que las preguntas de las guías se mostrarán en la comunidad
   «más adelante» y que el aviso lo dirá: **al encender la copia, el aviso pasa a decir que ya se
   muestran**, con una versión nueva en `servidor/privacidad.js` (sección «Su pregunta en la
   comunidad»). **Y antes, lo que pide la ley para copiar a otra base**
   (reglamento de la Ley 29733, D.S. 016-2024-JUS): inscribir o modificar en el Registro Nacional de
   Protección de Datos Personales el banco de datos de las preguntas y el de la comunidad (arts. 42.1
   y 44), y comunicar a la autoridad el envío de datos a Brasil (art. 21.2). Desde que se aplica, la
   copia de la comunidad empieza a enviar datos a la otra base. La migración agrega
   `public.sitio_preguntas_para_la_comunidad`, que entrega todas las preguntas publicadas de a
   páginas, con la marca de su último cambio, y, de las que cambiaron, lo mismo que muestra la página
   y la ruta de su guía: así la comunidad (`comunidad.coddvisor.com`) las copia cada hora. La marca
   (`sitio.preguntas.cambiada_en`) la pone la base cada vez que cambia lo que se publica de una
   pregunta, también por fuera del panel. Una migración que cambie la regla de
   `sitio.pregunta_publica` tiene que subirla ella misma en las preguntas que cambian. No cambia nada
   de lo que se ve ni hace falta volver a publicar el sitio. **Se puede aplicar antes que la del sello
   y la del aviso de tope del libro**, aunque su archivo va después: no toca ninguna tabla ni función
   de las que ellas tocan, y `pruebas/preguntas-para-la-comunidad.test.mjs` la aplica en ese orden y
   exige que la estructura quede igual (funciones, tablas, columnas, reglas, comentarios, índices,
   políticas, disparadores y ajustes) que con los archivos por nombre. Si una migración nueva del
   sitio llega a tocar lo mismo que el libro, esa prueba deja de ser suficiente: revise el orden antes
   de aplicarla.
6. **Para la comunidad, después del paso 5**, aplicar también
   `supabase/migraciones/20261129030000_sitio_preguntas_para_la_comunidad_tambien.sql`, con el mismo
   conector y después de aprobar su solicitud. Hace que cada pregunta que viaja liviana (la que no
   cambió) traiga también su «A mí también me pasa», que no mueve la marca: sin esto, la comunidad
   lo dejaba congelado en lo que tenía la primera copia. Y la marca ya no se puede bajar a mano, ni
   desde una migración. Solo reemplaza la función y su disparador; como la del paso 5, se puede
   aplicar antes que las del libro, y la misma prueba lo exige.
7. **Para la comunidad, después del paso 6 y antes de encender la copia**, aplicar
   `supabase/migraciones/20261129040000_sitio_preguntas_para_la_comunidad_con_el_aviso.sql`, con el
   mismo conector y después de aprobar su solicitud. La lista que copia la comunidad entrega solo las
   preguntas de quien leyó un aviso que dice que se publican también en la comunidad (versión
   `2026-11-29.3` o posterior, por fecha y número: `sitio.aviso_dice_la_comunidad`). Las de antes se
   quedan solo en su guía, como se le dijo a cada persona. Lo mejor es aplicar los pasos 5, 6 y 7
   juntos, en ese orden, para que la copia no vea nunca la lista sin este filtro. Como las de los
   pasos 5 y 6, se puede aplicar antes que las del libro, y la misma prueba lo exige.

### Pendiente en el aviso: si se encienden las copias en GitHub

Las copias semanales de las dos bases en GitHub (solicitud 165,
`arquitectura/propuestas/copias-de-respaldo.md` de Coddvisor/coddvisor) están construidas y **apagadas**: la fundadora lo
decidió el 29-nov-2026. El aviso no las nombra, porque no existen. Antes de encenderlas, el aviso
tiene que decirlo, con una versión nueva en `servidor/privacidad.js`. Este es el texto que ya se
revisó, para `src/pages/privacidad.astro`:

- En «Quién más los ve», «cinco empresas» pasa a «seis», «Las cuatro primeras» a «Las cinco
  primeras», y antes de WhatsApp va: «**GitHub**, en Estados Unidos, guarda una copia de respaldo de
  las dos bases de datos, por si una se daña o se pierde. Cada domingo, una máquina de GitHub saca la
  copia y la prueba unos minutos, para ver que sirve. Después la cifra: la guarda de forma que nadie
  puede leerla sin la llave. Esa llave la tiene solo Coddvisor, no GitHub.»
- En «Sus datos fuera del Perú», GitHub se suma a los que están en Estados Unidos y a los que tienen
  contrato, y se agrega: «La máquina de GitHub que prueba la copia puede estar en otro país, y el
  mismo contrato la cubre.»
- En `#copias`, antes de lo de Supabase: «Cada copia que guarda GitHub se destruye pasados 56 días, la
  primera semana que sale bien otra: a lo más a los 63. Si las copias dejan de salir, guardamos las
  últimas hasta que salga una buena, para no quedarnos sin ninguna.» Y en «Cómo pedir», «hasta siete
  días» pasa a «unas semanas».

Eso solo es cierto con un contrato que obligue a GitHub como la ley (reglamento de la Ley 29733,
art. 20.1). Hoy no está: el índice de términos de GitHub (`github.com/customer-terms`) dice que su
acuerdo de protección de datos aplica a Enterprise, Teams y Copilot, y la organización está en el plan
gratis. Lo que decida un administrador del repositorio para tenerlo va primero; después, el aviso;
al final, encender.
Y la inscripción de los bancos de datos (solicitud 161) suma a GitHub en el mismo cambio.

## Libro de reclamaciones

Lo pide la ley a toda plataforma que vende por internet, y la fundadora lo puso entre lo obligatorio
antes de abrir la comunidad (28-nov-2026). Es uno solo para todo el sitio y la comunidad, y se usa sin
cuenta: `/libro-de-reclamaciones/`.

**Lo que pide la ley** (texto oficial leído el 28-nov-2026 por un asistente, no por un abogado; las
fuentes están al final de esta sección, para que el abogado las revise):

| Qué | Dónde lo dice | Cómo se cumple |
|---|---|---|
| Un enlace visible y permanente, en la página de inicio, con el dibujo de un libro abierto y «Libro de Reclamaciones» | Ley 29571, art. 151 (Ley 32495); D.S. 011-2011-PCM, arts. 4-B y 9, Anexo III | `EnlaceLibro.astro` en el pie de todas las páginas públicas. `pruebas/libro.test.mjs` falla si un molde nuevo (el de la comunidad, por ejemplo) no lo lleva |
| La hoja: proveedor (razón social, RUC, domicilio), número correlativo, fecha; quien reclama (nombre, documento, domicilio, teléfono, correo; si es menor, su padre, madre o representante); producto o servicio, monto y descripción; reclamo o queja, detalle y pedido | Art. 5 y Anexo I (D.S. 101-2022-PCM) | El formulario y `sitio.reclamaciones`. Sin firma: en el libro virtual no se pide |
| Al enviarla, imprimirla, mandarla al correo de la persona y dejar la fecha y la hora | Art. 4-B | La pantalla muestra la hoja con «Imprimir o guardar en PDF»; la copia la encola la base en la misma transacción |
| Reclamo: no está conforme con el producto o el servicio. Queja: con la atención | Arts. 3.3 y 3.4 | Dos botones con su explicación. Si marcó queja y es un reclamo, se atiende como reclamo (art. 6) |
| Responder en 15 días hábiles, sin prórroga, reclamos y quejas, por correo o por carta, como lo pida la persona | Código, art. 24.1 (Ley 31435); arts. 6 y 6-B | El plazo se fija al recibirla, desde el día siguiente (Código Civil, art. 183), sin sábados, domingos ni feriados. Siempre por correo; si pide carta, el panel lo recuerda |
| Guardar la hoja y la respuesta dos años | Art. 12 | Nada se borra; a los dos años se vacían los datos de la persona y queda el número, la fecha y el tipo |
| Entregar las hojas al Indecopi cuando las pida | Código, art. 152; art. 11 | Se exportan desde Supabase (Table Editor, esquema `sitio`) |
| Sin cuentas, pagos ni trabas | Código, arts. 24.2 a 24.4 (D. Leg. 1729) | No pide cuenta ni la prueba de que no es un robot: frena a los robots con el sello del sitio, topes de correos y un campo trampa |

Lo que **no aplica hoy**: el reporte al Indecopi (SIREC) es solo para quien factura 3,000 UIT o más
al año (art. 16), y el libro físico de respaldo es para quien tiene un local abierto al público
(art. 4-A). Si Coddvisor abre un local, necesita también el libro físico.

### Cómo funciona

1. La persona llena la hoja. Lo escrito se guarda en su navegador mientras escribe (solo en esa
   pestaña: no queda un DNI en una computadora prestada).
2. `functions/api/libro.js` la revisa (`servidor/libro.js`) y la manda a `sitio_registrar_reclamacion`
   con el **sello del sitio** y la IP que da Cloudflare (`servidor/sello.js`). Sin el sello, la hoja
   se guarda igual, pero su copia no sale: la llave publicable, que está en cada página, no sirve para
   mandar correos.
   La base le da el **número siguiente, sin huecos ni repetidos**: se toma con un candado, en la misma
   transacción que la hoja, así dos hojas al mismo tiempo reciben números seguidos y una hoja que
   falla no gasta número. Se muestra con el año al final (`000000001-2026`), pero la serie no vuelve
   a 1 cada año: la norma pide numeración correlativa y no dice si se reinicia.
3. En la misma transacción, la base encola la **copia** al correo de la persona (pg_net y Resend, con
   la clave `resend_api_key` de la bóveda, como los avisos de Preguntas). La pantalla dice si salió.
   El proveedor que encabeza la hoja lo pone la base (`sitio.libro_proveedor`), nunca lo que llega:
   nadie puede mandar desde el sitio una hoja a nombre de otra empresa.
4. Después, la función avisa al equipo en `equipo@coddvisor.com`, sin el documento, el domicilio ni
   el teléfono: esos datos se ven solo en el panel. Si un tope retuvo la copia, avisa solo por la
   primera hoja que retuvo ese tope en el día; las demás las cuenta el panel.
5. La hoja **no se puede cambiar ni borrar**, tampoco desde el SQL Editor por error: un disparador
   lo impide, y otro no deja anotar una hoja a mano con otro número. La respuesta tampoco se cambia:
   si falta algo, se envía otra. Lo que la base no puede impedir es que el dueño de la tabla apague
   esos disparadores a propósito.

**Si algo falla:**

| Qué falla | Qué pasa | Qué no se pierde |
|---|---|---|
| Supabase no responde | La pantalla muestra la hoja en texto, con «Enviar por correo» a `equipo@` y «Copiar» | Lo escrito sigue en el navegador; al reintentar entra con el mismo número único, sin duplicarse |
| Falta la clave de Resend en la bóveda | La hoja se guarda; la pantalla le pide guardarla en PDF; el panel avisa arriba | La hoja y su plazo |
| Resend rechaza o no responde | El panel marca «el correo falló» con «Enviar otra vez». Si falla justo el aviso de un tope al equipo, ese día no llega otro de ese tope: lo cuenta el panel | La hoja y la respuesta |
| Alguien llena el formulario a máquina | Pasados los topes de correos (también 3 copias por grupo de direcciones), la hoja se guarda, pero no sale la copia. Por las retenidas llega a `equipo@` un solo aviso por día de cada tope, y el panel las cuenta arriba. El equipo envía otra vez las de personas y marca las demás «No es un reclamo» | Ningún reclamo de verdad |
| Alguien llama a la base sin pasar por el sitio, con la llave pública | La hoja se guarda (hasta 10 al día sin sello), pero no sale ningún correo. El equipo la marca «No es un reclamo» | Ningún reclamo de verdad |
| Falta el sello en Cloudflare o en la bóveda, o no son iguales | Las hojas se guardan con su número, pero sus copias no salen. El aviso al equipo llega con «Sin sello:» y el panel lo avisa arriba. Al arreglarlo, «Enviar otra vez» solo en las hojas de las que llegó ese aviso. Pasado el tope de 10 sin sello, la persona recibe su hoja para mandarla por correo | La hoja, su número y su plazo |
| Faltan los feriados del año | El plazo sale más corto, nunca más largo, y el panel lo avisa | — |

### Atenderlo en el panel

Pestaña **Reclamaciones** de `/equipo/`, con el permiso nuevo **«Atender el libro de reclamaciones»**
(al empezar: Líder y Administrador). La pestaña muestra cuántas hojas esperan respuesta aunque no esté
abierta.

- **Por responder**, lo que vence primero arriba, con el plazo en palabras: «Quedan 3 días hábiles»,
  «Vence hoy», «Venció hace 2 días». Desde 3 días hábiles, en rojo.
- **Enviar la respuesta**: queda anexada a la hoja y le llega a la persona a su correo, con el número.
  Si dos personas del equipo responden la misma hoja a la vez, la segunda recibe un aviso.
- Si pidió **carta**, imprímala, envíela a su domicilio y guarde el cargo: es la constancia.
- **Enviar otra vez**, si un correo falló. Si la copia no salió por un tope, por llegar sin el sello o
  por el campo trampa, el panel pide confirmarlo: pudo pedirla un robot, y saldría hacia el correo que
  él eligió.
- **No es un reclamo…**, solo si la llenó un robot o fue una prueba del equipo. Sale de «Por responder»
  y queda en «No eran un reclamo», con quién y cuándo. No vuelve: si era de una persona, respóndala
  desde ahí.
- Lo que escribe en una respuesta no se pierde si el panel se actualiza solo.

**Topes**, en Configuración: copias por día (30), copias a un mismo buzón por día (3; `a.b+x@` cuenta
como `ab@`) y copias desde un mismo grupo de direcciones de internet por día (3). Cuentan solo las
copias que salieron. Pasado un tope, la hoja se guarda igual y la persona la ve en pantalla, pero no
sale el correo.

**Cuando un tope retiene una copia**, el equipo se entera de dos formas, y ninguna sirve para llenar
`equipo@`:

- **Un correo por día de cada tope**, con la primera hoja que ese tope retuvo ese día. Son tres como
  mucho, además del aviso de siempre por cada copia que sí salió:
  - «Se acabaron las copias de hoy:», cuando ya salieron las copias del día. Es el que importa: hasta
    el día siguiente, también las hojas de personas quedan sin copia.
  - «Tope de copias:», cuando un mismo correo o un mismo grupo de direcciones ya recibió las suyas.
    Esos dos frenan sobre todo a quien abusa. Las demás personas siguen recibiendo su copia, salvo
    quien comparta esa conexión, como pasa con los datos del celular.

  Lo cuenta la base, no cada hoja: si un robot pasa los topes con mil hojas, salen esos tres correos
  como mucho. Gastar temprano el aviso del tope de un correo no apaga el de las copias del día.
- **Un aviso arriba de la pestaña Reclamaciones**, con cuántas hojas de los últimos 7 días siguen sin
  copia por un tope. Cada hoja dice cuál fue. El aviso baja a medida que el equipo envía otra vez la
  copia de las de personas, o marca las demás «No es un reclamo». Una hoja ya respondida no se marca:
  sigue contada hasta que se le envía la copia.

Las hojas por día en todo el sitio (1,000) solo frenan una avalancha: un libro que no recibe reclamos es
una falta. Las hojas sin el sello tienen su propio tope (10 por día).

**El sello del sitio.** La llave publicable de Supabase está en cada página, así que cualquiera puede
llamar a la base sin pasar por el sitio. Por eso la copia de una hoja sale solo si la hoja trae el
sello: un secreto que conocen solo la función de Cloudflare (`SITIO_SELLO`) y la bóveda de Supabase
(`sitio_sello`). Es el diseño de la puerta del servicio del sistema
(`sistema/aplicaciones/servicio/rutas/puerta.ts` de Coddvisor/coddvisor).

El sello decide si sale el correo, no si se guarda la hoja. Si se rompe (un salto de línea de más
no lo rompe, pero sí perder la variable o cambiarlo en un solo lugar), la hoja entra igual con su
número y su plazo, y solo la copia espera. Las hojas sin sello tienen un tope de 10 al día, que
también puede llenar quien llame a la base directo: pasado ese tope, la persona recibe su hoja entera
para mandarla por correo a `equipo@`. Con el sello, la base puede creer la IP
de quien escribe: cada grupo de direcciones tiene su cupo de copias, y una sola dirección ya no gasta
las 30 del día de todos. No frena a quien tiene muchas direcciones; para eso sigue el tope de 30.

La base guarda solo el número del grupo (uno de 65,536), calculado con una clave al azar del día
(`sitio.sal_del_dia`). Esa clave se reemplaza la primera vez que el libro o el panel se usan un día
nuevo; después, nadie puede saber qué dirección iba en qué grupo.

**Cambiar el sello:** póngalo nuevo en los dos lugares, uno detrás del otro, y vuelva a publicar el
sitio. Las hojas que lleguen mientras no coincidan se guardan con «Sin sello».

**«Enviar otra vez» en una hoja sin sello**, solo si a `equipo@` llegó su aviso «Sin sello:». Ese aviso
sale únicamente cuando la hoja pasó por el formulario del sitio. Una hoja sin sello y sin aviso la dejó
alguien que llamó a la base directo: su copia llevaría su texto al correo que eligió. Márquela «No es
un reclamo». El panel pide confirmarlo antes de enviarla.

**En Cloudflare**, **Network → Pseudo IPv4** tiene que quedar apagado (viene apagado). Si se prende,
Cloudflare cambia las IPv6 por IPv4 inventadas y el cupo por grupo pierde sentido.

### Para encenderlo

1. **Completar `servidor/titular.js`**: razón social, RUC y domicilio. La hoja los pide por ley; sin
   ellos, la página y la copia muestran solo el nombre y el correo.
2. Aprobar la solicitud de revisión.
3. **Crear el sello del sitio**, antes de aplicar la migración del sello. En la Terminal de su Mac:
   `openssl rand -hex 32` (escribe 64 letras y números al azar). Cópielo y péguelo en dos lugares,
   sin guardarlo en ningún archivo ni chat:
   - Cloudflare → proyecto de Pages → **Settings → Variables and secrets → Add**. **Type:** `Secret`.
     **Name:** `SITIO_SELLO`. **Value:** el sello. Solo para **Production**. Ojo: una vista previa
     del sitio usa la misma base, así que una hoja de prueba ahí entra al libro de verdad, sin sello y
     con un número real. Márquela «No es un reclamo».
   - Supabase → **Integrations → Vault → Secrets → Add new secret**. **Name:** `sitio_sello`.
     **Secret value:** el mismo sello.

   Después, vuelva a publicar el sitio para que la función lea `SITIO_SELLO` (**Deployments → Retry
   deployment**). En este orden ninguna copia deja de salir: la base vieja no mira el sello, y la
   nueva ya lo encuentra.
4. Aplicar en el proyecto del sitio, en este orden, las migraciones
   `supabase/migraciones/20261128235000_sitio_libro_de_reclamaciones.sql`,
   `supabase/migraciones/20261129000000_sitio_libro_sello.sql` y
   `supabase/migraciones/20261129010000_sitio_libro_aviso_de_tope.sql`. Se aplican como las demás del
   sitio, con la aprobación de un administrador. Hasta aplicar la primera, la página se ve
   y al enviar muestra la hoja para mandarla por correo. La del libro se aplicó el 28-nov-2026. La del
   sello se aplica en este paso **recién cuando el paso 3 esté completo**: el sello en los dos
   lugares y el sitio publicado de nuevo. Si se aplica antes, todas las hojas cuentan como sin sello:
   ninguna copia sale por correo y, pasadas 10 en un día, las demás ya no entran al libro (la persona
   recibe su hoja para mandarla por correo). La del aviso de tope se detiene sin cambiar nada si la
   del sello todavía no está. Para esa última, a diferencia de la del sello, da igual si se aplica
   antes o después de publicar el sitio: la copia retenida sigue diciendo «tope», como lee la función
   de antes, y cuál tope fue va aparte.

   **En la base, la del sello va después de la de las preguntas**, aunque su archivo va antes: la de
   las preguntas (`20261129003000_sitio_preguntas_lo_que_se_publica.sql`) se aplicó el 28-nov-2026
   (hora de Lima). No comparten nada, así que ese orden no cambia lo que hacen. Lo que sí hay que
   cuidar: **mientras la del sello no esté aplicada, no se aplica ninguna migración nueva del
   libro.** Una que parta de lo que hay en el repositorio usaría funciones que crea la del sello y
   que la base todavía no tiene: el libro dejaría de recibir hojas. Una que cambie lo que la del
   sello reemplaza entero (`public.sitio_registrar_reclamacion`, `public.sitio_reclamaciones_equipo`
   y la regla de motivos de `sitio.reclamacion_envios`) perdería ese cambio al aplicarse la del
   sello. Las pruebas no verían ninguna de las dos cosas: aplican los archivos por nombre, y la del
   sello va antes. La del aviso de tope cumple esta regla sola: antes de cambiar nada pregunta por
   `sitio.sello_listo()`, que crea la del sello, y si no la encuentra se detiene con un mensaje que
   dice cuál falta.
5. Confirmar que la clave `resend_api_key` está en la bóveda (paso 6 de «Pasos para publicarlo»).
6. Con la del sello ya aplicada (paso 4), probar con una hoja propia y responderla desde el panel.
   Esa hoja queda en el libro con su número: en la respuesta, diga que fue una prueba del equipo. Si
   la copia llega, el sello funciona.
7. En Supabase → **Logs**, en los registros de la API y en los de Postgres, buscar el pedido de esa
   hoja y revisar si guardan el encabezado `x-coddvisor-sello`. Si lo guardan, quien vea los
   registros ve el sello: avise. Que guarden la IP (`x-coddvisor-ip`) ya lo dice el aviso de
   privacidad: Supabase la guarda un tiempo en sus registros técnicos.

### Fuentes

- Código del Consumidor (Ley 29571), texto consolidado al 12-feb-2026: https://diariooficial.elperuano.pe/Normas/obtenerDocumento?idNorma=17
- Ley 32495: https://busquedas.elperuano.pe/dispositivo/NL/2457203-1 y D. Leg. 1729: https://busquedas.elperuano.pe/dispositivo/NL/2486266-3
- D.S. 011-2011-PCM: https://www.gob.pe/institucion/indecopi/normas-legales/3462732-decreto-supremo-n-011-2011-pcm
- D.S. 006-2014-PCM: https://busquedas.elperuano.pe/dispositivo/NL/1041477-1
- D.S. 101-2022-PCM: https://busquedas.elperuano.pe/dispositivo/NL/2095978-1 y su Anexo I: https://cdn.www.gob.pe/uploads/document/file/3510113/Anexo%20I%20DS%20N%20101-2022-PCM_.pdf.pdf
- Código Civil, arts. 183 y 184: https://diariooficial.elperuano.pe/Normas/obtenerDocumento?idNorma=60
- Feriados (D. Leg. 713, art. 6, con las Leyes 31381, 31530, 31788 y 31822): https://www.gob.pe/feriados
- Proyecto de cambio del reglamento (R.M. 244-2026-PCM, todavía no aprobado): https://busquedas.elperuano.pe/dispositivo/NL/2536260-1.
  Si se aprueba, pide que el enlace lleve al formulario con una sola acción (ya lo hace) y prohíbe
  pedir una cuenta (ya no la pide).

No se encontró un texto consolidado oficial del reglamento: se armó desde cada decreto que lo cambió.
Tampoco una regla escrita sobre si la numeración vuelve a 1 cada año; por eso es una sola serie.

## Visitas y panel del equipo

Como en una tienda: **un contador en la puerta** (cuántos entraron y qué miraron), **el cuaderno de
pedidos** (quiénes dejaron sus datos) y **la conversión** (de cada 100 que entran, cuántos dejan sus
datos). Todo se ve en `/equipo/`, por día, semana o mes.

Todo vive en **Supabase**, proyecto `coddvisor` (organización Coddvisor, plan gratis), en el esquema
`sitio`: `supabase/migraciones/` dice cómo son las tablas y las funciones. Para el contador y el
panel no hay nada que configurar en Cloudflare.

### El contador de puerta

`public/contador.js` corre en el navegador al abrir cada página y llama a la función
`sitio_anotar_visita`. La base suma uno en `sitio.visitas_dia`: **una fila por día, página y
procedencia**, nunca una fila por persona.

- **Entrada:** la persona llegó desde fuera del sitio (Google, Facebook, un enlace de WhatsApp). Es
  como alguien que cruza la puerta. **Página vista:** toda página abierta, también al pasar de una
  página a otra del sitio.
- **No guarda nada de la persona:** ni IP, ni cookies, ni la dirección completa de donde vino. Solo
  el dominio (`google.com.pe`), el nombre de la campaña del enlace (`?utm_campaign=lanzamiento`), si
  es celular, tableta o computadora, y el país si Supabase lo informa.
- **No cuenta** robots, recargas de la página, el propio panel, ni el sitio abierto fuera de
  `www.coddvisor.com` (tu computadora o una versión de prueba).
- **Lo que no sabe:** si alguien volvió (no hay cookies) ni si leyó hasta el final. Quien tenga los
  programas de la página bloqueados no se cuenta. Las cifras son buenas para comparar semanas, no
  son exactas.
- **WhatsApp casi nunca dice de dónde viene la persona:** cae en «Directo, WhatsApp o una app». Para
  saber qué mensaje trajo gente, comparta el enlace con campaña:
  `https://www.coddvisor.com/blog/liquidacion/?utm_campaign=whatsapp-noviembre`.

### Quiénes dejaron sus datos y qué leyeron

`sitio.js` anota en el navegador de la persona las páginas que abre en esa visita (hasta 15). Esa
lista sale **solo si envía el formulario**, y se guarda con el pedido en `recorrido`. Así el panel
dice, por ejemplo: «Rosa leyó *Liquidación de beneficios* y la portada antes de escribir», y en «Lo
más visto» cuántas personas dejaron sus datos después de leer cada artículo.

### Entrar al panel, roles e invitaciones

Se entra con **correo y contraseña** de Supabase Auth, en `www.coddvisor.com/equipo/`.
Supabase guarda la contraseña cifrada; ni el sitio ni el repositorio la conocen. Cada vez que el panel
pide algo, la base revisa que la sesión sea de un correo activo en `sitio.colaboradores` y que su
**rol** tenga el permiso. (Del 24-nov-2026 hubo un código por correo como segundo paso; se quitó el
mismo día por decisión del equipo. Sus tablas quedan, sin uso.)

**Roles** (decisión del equipo, 24-nov-2026). Lo que puede cada uno es configurable desde la pestaña
**Configuración**; así empiezan:

| Puede… | Integrante | Líder | Administrador |
|---|:-:|:-:|:-:|
| Ver el análisis (sin nombres de personas) | ✓ | ✓ | ✓ |
| Ver quiénes dejaron sus datos | | ✓ | ✓ |
| Marcar «Ya le escribimos» | | ✓ | ✓ |
| Ver el equipo | | ✓ | ✓ |
| Invitar, cambiar roles y nombres, quitar acceso | | | ✓ |
| Configurar | | | ✓ |

Las pestañas aparecen según el rol, y la base no entrega lo que el rol no puede ver: a un integrante
no le llegan los nombres ni los WhatsApp de los pedidos. El administrador siempre conserva
«Administrar el equipo» y «Configurar». Nadie cambia su propio rol ni se quita el acceso a sí mismo.
Cada cambio queda en `sitio.equipo_historial`, que solo crece.

**Si le cambian el rol o le quitan el acceso mientras tiene el panel abierto** (28-nov-2026): el panel
vuelve a preguntar a la base quién es y qué puede cada 20 segundos (solo con la pestaña a la vista) y
al volver a la pestaña. Si cambió su rol, o lo que permite su rol, avisa «Su rol cambió. Actualizando
el panel…» y se recarga solo, así las pestañas y los botones quedan según lo nuevo. Si ya no tiene
acceso, lo manda a «Entrar». Es una consulta liviana (`sitio_estado_ingreso`) y no cambia la base. El
intervalo es `REVISAR_ROL_CADA` en `public/equipo/panel.js`.

**Invitar a alguien** (pestaña Equipo): nombre, correo y rol → **Invitar**. A la persona le llega un
correo de `avisos@coddvisor.com` (ajuste `correo_remitente`) con su enlace; lo abre, crea su
contraseña y entra. Si responde el correo, la respuesta le llega a quien la invitó. El panel también
muestra el enlace con **Copiar enlace** y **Enviar por WhatsApp**, por si el correo no llega. El
enlace sirve una vez y vence en 7 días (ajuste `dias_invitacion`). Si la persona ya tenía cuenta,
recibe el acceso al momento, sin correo.

**Listas por páginas:** «Quiénes pueden entrar» y «Invitaciones sin aceptar» muestran 10 filas por
página, y el historial de cambios 20, con «Anterior» y «Siguiente» debajo (solo aparecen si hay más de
una página). El historial se recorre entero, de lo más nuevo a lo más viejo. La base entrega una
página a la vez (`sitio_equipo_pagina`), así que sigue liviana con muchas filas. Los tamaños son los
ajustes `equipo_por_pagina`, `invitaciones_por_pagina` e `historial_por_pagina`, y se cambian en la
pestaña Configuración (de 1 a 100).

**Corregir un nombre:** en la pestaña Equipo, **Cambiar nombre** en la fila de la persona (también en
la suya): el nombre pasa a ser un campo, se escribe y **Guardar**. Cambia solo cómo se la ve en el
panel; no toca su correo, su rol ni su contraseña. El nombre anterior queda en el historial. Una
invitación que aún no se acepta no se edita: si trae el nombre mal, se corrige después de aceptada
(o se anula y se invita de nuevo).

**Olvidó su contraseña:** en la pestaña Equipo, **Contraseña nueva** junto a su nombre: le llega un
correo con un enlace igual al de la invitación para que cree una nueva (y el panel lo muestra).

**Cómo sale el correo:** lo manda la base con Resend (pg_net y la clave `resend_api_key` de la
bóveda de Supabase, la misma de los avisos de Preguntas). La clave no pasa por el navegador ni por
el repositorio. Sin esa clave, o si el correo no se puede encolar, la invitación se crea igual y el
panel dice «No salió por correo»: el enlace se manda a mano, como antes.

**Cómo se ve el correo:** con la marca del sitio (logotipo sobre cobalto, la franja de colores, un
botón ámbar «Crear mi contraseña» y el enlace de respaldo), más una versión de solo texto para quien
no ve diseño. El asunto, el texto y el HTML son filas de la tabla `sitio.correos` (`invitacion` y
`contrasena_nueva`), con marcas como `{{nombre}}`, `{{rol}}`, `{{url}}` y `{{plazo}}`: se cambian sin
tocar el programa (migración `20261128210000_sitio_correo_de_invitacion.sql`). El logotipo del correo
es `public/correo/coddvisor-logotipo-fondo-oscuro.png`, hecho de `marca/logo/png/` de Coddvisor/coddvisor.

**Entrar sin sesión:** quien abre `/equipo/` sin haber entrado va directo a «Entrar», antes de que se
vea nada del panel. Con una sesión guardada, el panel queda oculto hasta que la base la confirma.

**Cómo se crea la cuenta:** la crea la función de Supabase **`equipo-invitacion`**
(`supabase/funciones/equipo-invitacion/`), con la llave secreta que Supabase le entrega a la función
por dentro: no se copia a Cloudflare ni a ningún otro lado. Si se cambia `aceptar.js` o `index.ts`,
se vuelve a subir la función con el conector «Supabase Coddvisor» (o `supabase functions deploy
equipo-invitacion --no-verify-jwt`).

**El panel se actualiza solo** cada 5 minutos mientras la pestaña está a la vista, y al volver a la
pestaña si pasó más de un minuto. Cada actualización es una sola consulta sobre tablas ya sumadas
por día: no carga la base. También hay un botón «Actualizar».

### Fase 1: cifras honestas y lo pendiente primero (28-nov-2026)

Sale de la investigación «Contar sin reconocer, decidir sin ruido» (28-nov-2026). Usa solo lo que la
base ya guarda; no mide nada nuevo en el sitio (migración `20261128200000_sitio_panel_fase_1.sql`).

- **Con la estética del sitio y las cifras primero.** Arriba, una franja cobalto con el logotipo y la
  franja de colores de la marca, como la cabecera del sitio. Debajo, las cifras apenas se abre el
  panel: sin portada (pedido del equipo, 28-nov-2026). El panel queda en modo claro, como el sitio.
- **«Para hoy»**, en una franja angosta debajo de la cabecera, como el aviso de arriba del sitio:
  cuántos pedidos esperan respuesta y cuántas preguntas están sin responder, desde cuándo, con los
  estados del sitio (Al día, Al filo, Hay que actuar). Pasa a «Hay que actuar» cuando la espera supera
  `minutos_meta_respuesta` o `minutos_meta_preguntas`. Solo lo que el rol puede ver. «Ver pedidos»
  abre la pestaña Pedidos en «Esperan respuesta», que junta los pendientes de cualquier fecha.
- **«Pedidos del mes»**, quinta tarjeta: los pedidos del mes en curso frente a la meta
  (`meta_pedidos_mes`), con la franja de marca como barra.
- **Tarjetas honestas.** Con 5 a 15 entradas al día, casi todo cambio es azar. Las tarjetas muestran
  el conteo y dicen «más» o «menos» solo si la diferencia pasa `margen_azar` veces la raíz de la
  suma de los dos periodos; si no, «Parecido al día anterior». Nunca un porcentaje de cambio.
- **«Les escribimos en»** (cuarta tarjeta) y la tarjeta **«Qué tan rápido respondemos»**: mediana
  desde que llega el pedido hasta que alguien marca «Ya le escribimos», cuántos dentro de la meta
  (`minutos_meta_respuesta`) y por tramos (`tramos_respuesta`). Por eso conviene marcarlo apenas se
  le escribe a la persona.
- **El embudo llega hasta «Se volvieron clientes».** En Pedidos, «Se volvió cliente» marca a quien
  empezó a usar Coddvisor (permiso «Marcar «Ya le escribimos»»). Cada paso dice «2 de 74» mientras
  la base sea menor que `minimo_para_porcentaje`, y un porcentaje después.
- **Páginas que ayudaron:** lo que leyeron antes de escribir quienes dejaron sus datos.
- **Notas en el gráfico de entradas:** «publicamos la guía», «compartimos en un grupo». Con el
  permiso nuevo «Anotar el gráfico» (líder y administrador). Se archivan, nunca se borran
  (`sitio.notas`).
- **«¿Le sirvió?»** se ordena por «al menos»: el límite bajo del intervalo de Wilson al 95%, lo
  mínimo que se puede afirmar con esos votos. Así 2 «sí» de 2 no queda por encima de 18 de 22.

Las cuentas de azar, votos y tiempos están en `public/equipo/cifras.js`, con sus pruebas en
`pruebas/cifras.test.mjs`. Las de la base, en `pruebas/panel-fase-1.test.mjs`.

### Fase 2: medir un poco más, sin datos de la persona (28-nov-2026)

Migración `20261128234500_sitio_panel_fase_2.sql`. Todo son sumas, como el contador: ni IP, ni
cookies, ni lo que alguien escribe.

- **Por hora.** El contador también suma en `sitio.visitas_hora`: una fila por hora (en UTC) y
  equipo. Al mirar un día, el panel muestra sus 24 horas en la hora del ajuste `zona_horaria`, con
  la raya del **día típico**: el promedio de cada hora en los días anteriores (ajuste
  `dias_dia_tipico`). El primer día contado por hora empezó a medias y no entra en el promedio.
- **Qué día y a qué hora llegan.** Al mirar por semana o mes: el promedio de entradas de cada día
  de la semana y las entradas por parte del día (tabla `sitio.partes_del_dia`), en las últimas
  semanas (ajuste `semanas_dias_y_horas`), sin contar hoy.
- **Señales de cada página.** `public/contador.js` las manda a `sitio_anotar_senal` y la base las
  suma por día en `sitio.senales_dia`. Qué señales hay, su mínimo y sus tramos están en
  `sitio.senales`; la base guarda el tramo, nunca el valor exacto:
  - *Leyeron hasta el final:* vio el final de la guía (lo marcado con `data-fin-lectura`, el bloque
    «¿Le sirvió?») y estuvo al menos el mínimo de segundos con la página a la vista.
  - *Tiempo a la vista:* corre mientras la página se ve y la persona se movió en los últimos 30
    segundos (`QUIETO_MS` en `contador.js`).
  - *Tocaron WhatsApp:* cada clic en un enlace a WhatsApp, salvo los marcados con `data-sin-contacto`
    (el botón de enviar de «Aviso a un familiar»: ese mensaje no es para Coddvisor).
  - *Usaron la calculadora:* escribió o eligió algo en un formulario con `data-calculadora`.
  - *Tocaron la invitación a Talento* (`toque_talento`, migración `20261222120000`): cada toque en un
    enlace con `data-toque-talento` (las dos invitaciones a Talento). Hoy no suma nada: las invitaciones
    solo se pintan con la bandera de Talento prendida.
  - *Qué tan rápido se vio:* cuánto tardó en verse lo principal de la página.
  - *Dirección que no existe:* la página de error ya no se suma como visita: anota la dirección
    pedida (`noEncontrada` en `Base.astro`).
- **Topes.** `tope_senales_dia` (veces por día de una misma señal y página) y
  `tope_direcciones_dia` (direcciones distintas que no existen, por día) protegen la base de quien
  la llame sin parar.
- **«Ver como tabla», con filtro de fechas.** Pedido del equipo: cualquier rango, no solo los
  últimos 30 días, por día, semana o mes según la escala (`sitio_serie`). Como las listas de la
  pestaña Equipo, la base entrega una página a la vez y el panel usa el mismo paginador; cuántas
  filas tiene cada página es el ajuste `tabla_por_pagina` (15). Se pide solo con la tabla abierta.
- **La fecha de la nota sigue al gráfico:** al tocar un día, «Agregar una nota» queda en ese día
  (en una semana o un mes, hoy si cae ahí y si no su primer día).

El panel lo pide a `sitio_senales` aparte de `sitio_panel`: si falla, sus tarjetas no se muestran
y el resto sigue igual. Pruebas: `pruebas/panel-fase-2.test.mjs` y las de `contador.test.mjs`.

### Lo que se cambia sin tocar el programa

- **Qué dominio es «Buscadores», «Redes sociales» o «WhatsApp»:** la tabla `sitio.origenes_visita`.
  Para sumar uno: `INSERT INTO sitio.origenes_visita (patron, grupo) VALUES ('%.ejemplo.com', 'Redes sociales');`
  (`%` es cualquier texto).
- **La zona horaria del día y los días que dura una invitación:** pestaña Configuración → Ajustes.
- **Cuándo una cifra «subió» o «bajó», desde cuántas personas se muestran porcentajes, las metas
  para responder pedidos y preguntas, y la meta de pedidos del mes:** pestaña Configuración →
  Ajustes (`margen_azar`, `minimo_para_porcentaje`, `minutos_meta_respuesta`,
  `minutos_meta_preguntas`, `meta_pedidos_mes`). Los tramos de respuesta (`tramos_respuesta`) se
  cambian en la tabla `sitio.ajustes`.
- **Qué puede ver cada rol:** pestaña Configuración.

### Seguridad y la excepción a D30

Las tablas del esquema `sitio` no se pueden leer ni escribir desde fuera: la API de Supabase solo
publica el esquema `public`, donde no hay tablas, solo las funciones `public.sitio_*`, cada una con
su permiso. Las del navegador (anotar una visita, registrar un pedido) las puede llamar cualquiera;
las del panel, solo una sesión iniciada, y cada una revisa además quién es. **No se crean tablas en
`public`:** desde que está publicado, Supabase les daría acceso por la API.

En Supabase → **Project Settings → Data API**, «Exposed schemas» debe tener solo `public`.

La decisión D30 de la arquitectura dice que el sistema tendrá apagada la API de datos de Supabase.
**Excepción aprobada el 24-nov-2026:** el sitio usa esa API solo para sus funciones, nunca para
tablas. **Se revisa cuando llegue el sistema al mismo proyecto:** o el sitio pasa a su propio
proyecto, o sus funciones se sirven desde el servicio del sistema.

La llave que está en `servidor/supabase.js` es la **publicable**: está hecha para viajar a cada
navegador y no abre ninguna tabla. La llave secreta de Supabase nunca va en el repositorio.

Para el plan gratis: Supabase pausa un proyecto tras unos 7 días sin actividad. Mientras el sitio
tenga visitas, el contador lo mantiene activo; si se pausa, no se pierde nada, pero no cuenta hasta
reactivarlo desde el panel de Supabase.

## La calma (guía de marca, versión 6)

El sitio se lee como una revista bien ordenada: mucho aire, fondos planos que alternan, títulos de
un solo color y tarjetas sin caja. Lo que pide atención es el contenido, no el adorno. **Por qué:**
quien lo lee es el dueño de un negocio, muchas veces en un celular barato y con datos que paga; cada
brillo, sombra o animación le cuesta batería, atención y confianza, y no le dice nada sobre su
negocio. `pruebas/calma.test.mjs` lo revisa en las hojas y las páginas:

- **Sin brillo:** ni vidrio, ni desenfoque, ni resplandor, ni degradados. El único degradado es la
  franja de siete tonos (`--franja`), como línea de 4 px o menos.
- **Sin sombras en reposo:** una tarjeta se separa con un borde de 1 px (`--borde`) y su fondo.
  Quedan solo una línea hacia adentro, lo que flota (el menú y el aviso de las preguntas, con
  `--sombra-menu`) y el anillo del foco.
- **Un solo color por título** y peso 500; el color de un estado nunca rellena una barra: lleva su
  fondo claro y su texto.

### El movimiento

- **Nada se mueve solo:** ningún bucle, nada aparece, se desenfoca ni cuenta al bajar, las pestañas
  y el teléfono cambian solo con un clic o con el teclado, y las cifras se muestran quietas en su
  valor final, también el número grande de las herramientas (`M.contar` escribe la cifra de una
  vez). No hay barra de avance de lectura ni fondo que se desliza.
- **Lo poco que se mueve** responde a la persona (presionar un botón, abrir un panel o el índice del
  artículo), va dentro de `@media (prefers-reduced-motion: no-preference)`, mueve solo `transform` u
  `opacity` y usa los tiempos con nombre de `estilos.css` (`--duracion-presion`,
  `--duracion-puntero`, `--duracion-puntero-sale`, `--duracion-panel`, `--duracion-cierre` y
  `--curva-salida`, los mismos de `sistema/diseno/medidas.css`). Un cambio de color al pasar el
  puntero va sin transición.
- **El gato** queda quieto; parpadea una vez cuando el puntero pasa por el logotipo o por el gato de
  la 404.
- Un programa que use `requestAnimationFrame` o el reloj para algo que no es animar lo dice con un
  comentario «No anima»; si no, la prueba lo marca.

`public/sitio.js` tiene lo que responde a la persona:

- **Pestañas de «Qué hace»:** el clic, Enter y Espacio abren una. Al llegar con `/#vender`,
  `/#inventario` o `/#planilla` se abre esa pestaña y se muestra la sección entera. Un clic con Cmd, Ctrl,
  Mayús o Alt (otra pestaña o ventana) sigue su camino.
- **El teléfono:** cada botón muestra su pantalla.
- **La cabecera de las lecturas largas:** solo con `data-lectura`, se aparta al bajar (pasada su
  altura y más de 8 px) y vuelve al subir; nunca con el menú abierto ni con el foco dentro. El oyente
  es pasivo y junta los avisos en uno por cuadro; el movimiento lo pone el CSS.
- **Menú:** un grupo abierto a la vez; Escape lo cierra; en celular se cierra
  solo al tocar un enlace. Si `sitio.js` no carga, los grupos igual se abren
  (son `<details>`), y en celular el menú no aparece, como antes.

Las ilustraciones de la portada y de `/como-funciona/` son dibujos quietos, ya en su estado final.
Sus textos y montos salen de `src/datos/dia-de-ejemplo.ts`, los mismos del panel y de las pantallas
de «Qué hace»: si cambia una venta, cambia en todas partes.

- **Líneas bajo el 76.5 %** (`Hilos.astro`): los registros sueltos (cuaderno, Excel, WhatsApp...)
  que terminan en Coddvisor, «Un solo lugar»: un chip con el gato del logotipo, ya encendido. Las
  curvas se calculan al armar el sitio.
- **«A dónde va cada sol»** (`Flujo.astro`): un diagrama de Sankey con un día de ventas de ejemplo
  (sedes → medio de pago → IGV, costo, gastos y planilla, y lo que queda). Cuadra al céntimo: las
  sedes suman los S/ 4,320.50 del panel de la portada y el IGV es venta ÷ 1.18, como en la
  herramienta, y `Flujo.astro` no deja armar el sitio si los medios de pago de una sede no suman lo
  que vende. Al tocar una parte, o al pasar el mouse o el teclado, se marcan sus cintas, de golpe,
  y se explica con montos. Se arma alargado desde 960 px y vertical por debajo. Hay una tabla
  oculta con los mismos datos para lectores de pantalla.
- **«Lo que estamos construyendo»** (`Modulos.astro`): cada parte que la portada anuncia, contada
  en futuro, con una mini pantalla quieta. Compras y Producción en taller van «EN DESARROLLO».
- **«Todo conectado»** (`Conectado.astro`): el núcleo con cada parte alrededor y un mapa del Perú
  hecho de puntos con tres sedes ilustrativas. Los puntos salen de `src/datos/mapa-peru.ts`
  (Natural Earth, dominio público).
- **«Se registra una vez»** (`Recorrido.astro`, en `/como-funciona/`): la primera venta de ejemplo
  y lo que cambia en los otros tres pasos.

No entran logos de clientes, cifras de usuarios, reseñas, avisos de «alguien acaba de unirse» ni
ofertas con cuenta regresiva: van contra las reglas de contenido de abajo.

## La página de error (404)

Arriba, el encabezado claro con el mensaje, dos botones hielo y una escena quieta
(`src/components/GatoError.astro`): el gato del logo, de pie junto a su ovillo, en un recuadro
cobalto (sobre claro el gato nunca va en ámbar). La cabeza es el isotipo de la marca. Parpadea solo
cuando el puntero pasa por encima, como el de la cabecera, y no con «menos movimiento». El recuadro
es un dibujo, no una sección: la página no lleva bloque fuerte.

Debajo, sobre el gris azulado, los caminos en tres grupos (Producto, Herramientas y
Coddvisor), que salen de `navegacion.ts` y `herramientas.ts`. Al final, «Quiero probarlo»: el único
botón lleno.

Los buscadores no la guardan y no lleva dirección oficial (canonical): Cloudflare la muestra en
cualquier dirección que no existe, y ninguna es «la» suya. Lo hace el molde con `noEncontrada`.

## El mapa del sitio

`/sitemap.xml` es la lista de páginas que leen Google y los demás buscadores. Se arma al publicar
(`src/pages/sitemap.xml.ts`) con las mismas fuentes que arman las páginas, así que nadie la escribe
a mano: cada página de `src/pages` que usa el molde Base, cada artículo de `src/articulos` y cada
rubro de `src/datos/rubros.ts`. `robots.txt` les dice a los buscadores dónde está.

Deja fuera lo que no se guarda en los buscadores: toda página con `sinIndice` o `noEncontrada` en el
molde (hoy `/pregunta/`, la página de error y el inventario por talla y color, que todavía no se
muestra) y el panel `/equipo/`, que usa su propio molde. Cada dirección va completa y con barra
final, igual que su canonical. La fecha de cada página es la más nueva entre la publicada y la
verificada; una página sin fecha va sin ella.

`pruebas/mapa-del-sitio.test.mjs` compara el mapa con las páginas armadas: que no falte ninguna que
se deja guardar, que no entre ninguna con «noindex» y que cada dirección sea su canonical.

## Guías para buscar trabajo: `/talento/guias/` (infraestructura, 20-dic-2026)

Las guías de Talento (talento.coddvisor.com) se leen aquí, en el sitio, porque aquí está el lector
cómodo, el mapa del sitio y las pruebas. Se escriben en `arquitectura/talento/contenidos/guias/`
(repositorio del sistema) y se **copian** a `src/talento/guias/`, una por archivo, sin tocar el cuerpo
y con una sola diferencia en el encabezado: toda fecha va entre comillas. Esta
sección es solo la infraestructura: ninguna pieza se publica hasta que su estado lo permita.

**Qué se publica.** Solo las piezas con estado `verificado`, `con revisor` o `publicado en www`
(lista en `src/datos/talento-guias.ts`, `estadosPublicables`). Una pieza con `revision` distinta de
`ninguna` pide además `revisor` y `revisado` (AAAA-MM-DD) en su encabezado. Si ninguna se puede
publicar, no se arma ni el índice ni nada bajo `/talento/guias/` y nada de eso entra al mapa del sitio.
El 23-dic-2026 la fundadora leyó las nueve y las aprobó: están en `verificado` y se publican.
Pasar una pieza nueva a `verificado` lo decide una persona después de leerla, porque la plantilla
afirma que el equipo la leyó. Se publican juntas las que se enlazan entre sí: el armado falla si una
publicable enlaza a una que no se publica.

**Verlas antes (vista previa).** `TALENTO_VER_BORRADORES=1 npx astro build --outDir <carpeta>` arma
también los borradores, con la franja «Borrador: no publicar» y `noindex`. Es solo para mirar: no
se sube.

**`cierto_hasta`.** Una pieza publicable con `cierto_hasta` vencido hace fallar la publicación. La
primera fecha del campo es la que cuenta («2027-06-30, o antes si…» vence el 30 de junio). Las
fechas del encabezado van entre comillas (`redactado: "2026-12-15"`), para que ningún lector de YAML las
vuelva Date. La prueba «las piezas traen todas sus fechas entre comillas» está activa y detiene el
armado si una copia nueva trae una fecha sin ellas; además, el sitio normaliza las fechas al leerlas.
Al copiar una pieza de Talento, ponga las comillas en la copia (y, si puede, también en el original).

**La plantilla no inventa un sello.** Dice el grado de revisión real (borrador, sin revisión
externa, revisada por abogado, por abogado y contador; una pieza sin fuentes no dice que se leyó contra
ellas), «Cierto hasta» con su fecha y las fuentes con
su fecha de lectura. «Verificada contra la norma» es del blog y no se usa aquí.

**Datos y enlaces.** `[texto]{dato=clave}` se vuelve el texto con la marca `data-dato`; la clave debe
estar declarada en `datos:` y la misma clave debe decir lo mismo en toda la pieza. Un enlace a una
página de Talento que todavía no existe va en `src/datos/talento-pendientes.ts`: mientras tanto se
muestra solo su texto, sin enlace. Cuando la página exista, se quita de esa lista.

**La puerta.** `src/datos/talento.ts` (`abierto` y `href`) es el único lugar que dice si Talento ya
abrió. Apagada, el pie dice «Talento» en gris con «En desarrollo» y no se pinta ninguna invitación.
Prendida, el pie enlaza con `?de=sitio`, cada herramienta invita con `?de=herramienta` y cada guía, una sola vez, con `?de=articulo` (las marcas, en `marcas` de `src/datos/talento-guias.ts`); el cierre de «Arme su aviso» lleva a `/avisos/nuevo?de=herramienta`. Antes de prenderla, el catálogo `empleo.origen_de_visita` del sistema tiene que conocer esas marcas. Los textos están en
`src/datos/talento-guias.ts`.

**Pruebas.** `pruebas/talento-guias.test.mjs` (con `pruebas/talento-apoyo.mjs` y los ejemplos de
`pruebas/talento-guias/`). La página usa `src/components/LecturaLarga.astro`, una copia hecha a
propósito del molde del blog: tres pruebas (`lectura`, `calma`, `tablas`) leen el código de
`blog/[slug].astro`, y unir los dos moldes pide cambiarlas en otra solicitud.

**La página `/talento/` del sitio (fase 0 del plan de tráfico, 22-dic-2026).** `src/pages/talento/index.astro`,
con sus textos en `src/datos/buscar-trabajo.ts`: las seis herramientas de quien busca trabajo, en el orden de la
búsqueda, y las guías que se publican (o una línea, si todavía no hay ninguna); «Arme su aviso» y los cinco
artículos de contratación. Dice que Coddvisor Talento está en preparación, con la marca «En desarrollo», sin
formulario, sin lista de espera y sin enlace a talento.coddvisor.com. El pie la nombra «Guías para buscar
trabajo», el tema «Buscar trabajo» del blog la enlaza y la portada lleva la franja «¿Busca trabajo?» hacia
`/herramientas/#buscar-trabajo`. Pruebas: `pruebas/talento-centro.test.mjs` y `pruebas/siga-con.test.mjs`.

## El logotipo

El gato y la palabra «coddvisor» están dibujados dentro de la página (el
`<symbol id="logotipo">`), copiados del logotipo horizontal de la marca. Sus
colores salen de `--logo-gato` y `--logo-palabra` en `estilos.css`: en la
cabecera blanca y en el pie, todo en cobalto; dentro del bloque cobalto, el gato en ámbar y la
palabra clara (como manda la guía de marca: sobre oscuro, el gato siempre es ámbar). El punto de
la i siempre es ámbar. La palabra es un dibujo, no una tipografía: no la
reescribas con Space Grotesk. Alto mínimo: 24 px.

El gato de la cabecera parpadea una vez cuando el mouse pasa por la marca (`public/gato-vivo.js`
pone la clase `parpadea`; el parpadeo está en `Logotipo.astro`). Con el dedo, o con «menos
movimiento», se queda quieto.

## Reglas de contenido

Son las de hoy. Si una estorba una forma mejor, se cambia en la misma solicitud
que trae la mejora (`CLAUDE.md`, «Cómo se usan estas reglas»). Las que protegen
al público (lo que se promete, la información privada) se cambian con más
cuidado.

1. **Nada que prometa lo que no existe.** Lo que todavía no funciona va marcado
   «En desarrollo».
2. **Empresa independiente.** El sitio no habla en nombre de otro negocio, no
   lo pone de ejemplo ni lo compara, y no usa sus cifras. No hay clientes,
   logos de clientes ni testimonios. Única excepción (22-nov-2026): se nombra
   una plataforma o un medio de pago cuando hace falta para explicar cómo
   usarlo (Yape, Plin, WhatsApp, Instagram, Google Maps), sin opinar de él ni
   compararlo con otro. Las ideas de otras empresas pueden inspirar un
   artículo, pero no se nombran.
3. **Toda maqueta se rotula:** «Maqueta con datos inventados; no es una captura.»
4. **Solo información pública.** Nada de documentos internos ni planes
   financieros: este repositorio es público, y su historial también.
5. **Trato de usted, soles con formato `S/ 4,820.50`.** Sin el punto medio «·»
   como separador. El trato de usted y el punto medio los revisa
   `pruebas/textos.test.mjs` en `npm run verificar`; el formato de los soles, quien
   revisa el cambio.
6. **Vocabulario:** "cliente", "integrante", "sede".

---

## Pasos para publicarlo (los hace Felipe)

Todo lo de esta guía es gratis. Si en algún paso una pantalla te pide tarjeta o
un plan de pago, detente: no hace falta para este sitio.

### Paso 0: Cerrar con llave antes de abrir la tienda

Activa la **verificación en dos pasos** en GitHub, Cloudflare, GoDaddy y Zoho.
Son las cuatro llaves de tu presencia pública: con la contraseña de cualquiera,
alguien podría cambiar tu sitio o leer los correos de los interesados. La
verificación en dos pasos lo impide aunque tenga la contraseña.

### Paso 1: El repositorio en GitHub

El sitio vive en `Coddvisor/web` (público). Lo que está en `main` es lo que se publica. Cada cambio
va en su rama y entra por una solicitud de revisión (*pull request*) que revisa y aprueba un
administrador del repositorio: tú o cualquiera del equipo con ese rol, también quien la abrió
(desde el 2-dic-2026; antes, solo tú).

**Por qué así:** Cloudflare publica solo lo que está en `main`. La solicitud de revisión es la
puerta: nada llega a la vitrina sin que un administrador lo vea antes. Las demás ramas reciben una dirección de
prueba, como el probador de la tienda: ves la prenda puesta antes de sacarla a vitrina.

### Paso 2: Crear el sitio en Cloudflare Pages

1. Crea tu cuenta gratis en dash.cloudflare.com (si no la tienes).
2. En el menú: **Workers & Pages → Create → pestaña Pages → Connect to Git**.
   (Si la pantalla te ofrece crear un "Worker", busca la opción de **Pages**:
   es la que sirve aquí.)
3. Conecta GitHub. Cuando GitHub pregunte a qué repositorios puede entrar
   Cloudflare, elige **Only select repositories → `web`**, no todos.
4. Elige el repositorio `web` y completa así:
   - **Project name:** `coddvisor-web` (la dirección de prueba será
     `coddvisor-web.pages.dev`; si ese nombre está tomado, Cloudflare propone otro).
   - **Production branch:** `main`.
   - **Framework preset:** `Astro`.
   - **Build command:** `npm run build`.
   - **Build output directory:** `dist`.
   - **Root directory (advanced):** vacío. El sitio está en la raíz del repositorio.
   - La versión de Node sale de `.nvmrc`: no hace falta una variable.
5. **Variables and secrets:** las que lee el sitio son `RESEND_API_KEY` y `SITIO_SELLO`
   (secretos: ver los pasos 5 y «Libro de reclamaciones»), y si se quieren cambiar, `AVISO_DE`,
   `AVISO_PARA`, `SUPABASE_URL` y `SUPABASE_LLAVE_PUBLICA`. Las cuatro últimas tienen su valor en el
   programa y solo se agregan para reemplazarlo.
6. **Save and Deploy.** En un minuto te da la dirección `coddvisor-web.pages.dev`.
   Ábrela en el celular y en la computadora, y prueba el botón "Escríbanos".

### Paso 2b: La mudanza desde el repositorio anterior (2-dic-2026, una sola vez)

Hasta el 2-dic-2026 el sitio se publicaba desde la carpeta `web/` de `Coddvisor/coddvisor`, con el
proyecto `coddvisor` de Pages. Cloudflare no deja cambiar el repositorio de un proyecto, así que se
crea uno nuevo y se le pasa el dominio. En este orden, y sin unir cambios del sitio mientras dura:

1. **Anota lo del proyecto viejo.** `coddvisor` → **Settings → Variables and secrets**: los nombres
   de cada variable (los valores de los secretos no se pueden leer). **Settings → Runtime**: la
   fecha y las marcas de compatibilidad (*compatibility date* y *flags*).
2. **Crea el proyecto nuevo** como en el paso 2, con las mismas variables y el mismo *Runtime*:
   - `RESEND_API_KEY`: una clave nueva en Resend (**API Keys → Create API key**, permiso
     **Sending access**, dominio `coddvisor.com`). Cuando el sitio nuevo esté en el dominio, borra
     la vieja en Resend.
   - `SITIO_SELLO`: el mismo valor que `sitio_sello` en Supabase (**Integrations → Vault**, en el
     proyecto del sitio). Cópialo de ahí; nunca en un archivo ni en un chat.
   - Las demás, con el mismo valor que tenían.
3. **Pruébalo en `coddvisor-web.pages.dev`:** la portada, una guía con su «¿Le sirvió?», una
   herramienta, `/equipo/` (entrar) y el formulario de contacto. La dirección de prueba usa la base
   de verdad: el pedido de prueba es un pedido real; archívalo en el panel después.
4. **Apaga los despliegues del proyecto viejo:** `coddvisor` → **Settings → Build → Branch
   control**: apaga los despliegues automáticos de `main` y deja las vistas previas en **None**. El
   sitio publicado no cambia (Cloudflare sigue mostrando el último despliegue). Así, cuando
   `Coddvisor/coddvisor` quite su carpeta `web/`, el proyecto viejo no intenta armarla.
5. **Pasa el dominio, en una hora tranquila** (el sitio puede no responder unos minutos). El
   DNS de `coddvisor.com` está en Cloudflare (paso 3), así que todo se hace ahí: GoDaddy no se toca.
   1. Proyecto viejo `coddvisor` → **Custom domains**: anota qué dominios tiene. Si además de
      `www.coddvisor.com` está `coddvisor.com` (sin www), se mueve igual que `www`. Después,
      `www.coddvisor.com` → **Remove**.
   2. Proyecto nuevo `coddvisor-web` → **Custom domains → Set up a custom domain** →
      `www.coddvisor.com`. Como el dominio está en la misma cuenta de Cloudflare, ofrece hacer el
      registro solo: acéptalo.
   3. Cloudflare → `coddvisor.com` → **DNS → Records**: el registro `www` tiene que apuntar a
      `coddvisor-web.pages.dev`, con la nube naranja (*Proxied*). Si todavía dice
      `coddvisor.pages.dev`, edítalo. No toques nada más: ni `MX`, ni `TXT` (Zoho, Resend y
      DMARC), ni los registros de `coddvisor.com`, ni la regla que lo lleva a `www`.
   4. Espera a que Cloudflare marque el dominio como activo, con candado. Si el navegador sigue
      mostrando el sitio viejo o un error, compara con `dig @8.8.8.8 www.coddvisor.com` antes de
      cambiar algo: tu router puede guardar la respuesta vieja hasta una hora.
6. **Une la solicitud de `Coddvisor/coddvisor` que quita `web/`.** Recién ahora: antes, el sitio
   publicado todavía dependía de esa carpeta.
7. **Una semana después**, si todo anda, borra el proyecto viejo: `coddvisor` → **Settings →
   Delete project**. No borra la base D1 `coddvisor-contacto` ni nada de Supabase.

### Paso 3: coddvisor.com en Cloudflare (sin tocar el correo)

El dominio se compró y se renueva en GoDaddy, pero su DNS (la libreta de direcciones del dominio,
donde también viven los registros del correo de Zoho) **está en Cloudflare**: sus servidores de
nombres son `hadlee.ns.cloudflare.com` y `ajay.ns.cloudflare.com`. Hasta el 18-nov-2026 el DNS
estaba en GoDaddy; se mudó después. Así estaba el 2-dic-2026:

**3a. `www.coddvisor.com` → el proyecto de Pages**

1. En Cloudflare: el proyecto de Pages → **Custom domains → Set up a custom domain** → escribe
   `www.coddvisor.com`. Como el dominio está en la misma cuenta, Cloudflare hace el registro
   `www` solo: un `CNAME` hacia `<proyecto>.pages.dev`, con la nube naranja (*Proxied*).
2. Revísalo en Cloudflare → `coddvisor.com` → **DNS → Records**.
3. Espera a que el dominio salga activo. Cloudflare pone el candado (HTTPS) solo, sin costo.

**3b. `coddvisor.com` (sin www) → `www`**

Lo lleva a `https://www.coddvisor.com` una regla de redirección del dominio en Cloudflare (en sus
**Rules**), permanente (301) y con la misma dirección: `coddvisor.com/blog/` termina en
`www.coddvisor.com/blog/`. No depende del proyecto de Pages: no se toca al mover el sitio.

**No toques nunca** los registros `MX` ni `TXT`: son los del correo de Zoho (MX, SPF, DKIM
`zmail._domainkey` y un solo `_dmarc`) y los de Resend (`send` y `resend._domainkey`). Después de
cada cambio en el DNS, revisa que sigan ahí.

**Si algo se ve raro**, compara primero con `dig @8.8.8.8 www.coddvisor.com` y
`dig NS coddvisor.com @8.8.8.8`, antes de cambiar un registro: el router puede guardar la
respuesta vieja hasta una hora.

### Paso 4: Probar el correo antes de anunciar el sitio

El botón del sitio escribe a `equipo@coddvisor.com` (Zoho Mail). Antes de
compartir el sitio:

1. Desde un Gmail o un Hotmail que no sea tuyo de trabajo, escribe a
   `equipo@coddvisor.com`. Debe llegar.
2. Responde desde Zoho. Revisa que la respuesta **no** caiga en spam del otro
   lado. Si cae, a Zoho le falta un registro de autenticación (SPF o DKIM):
   Zoho te muestra cuál en su panel, en la sección de dominios.

### Paso 5: Encender los pedidos de contacto

Hasta que hagas estos pasos, el sitio publicado sigue funcionando como antes
(el formulario abre el correo). Hazlos en orden.

**5a. La base de datos**

Ya no se crea en Cloudflare: los pedidos se guardan en Supabase (ver «Pedidos de contacto» y el
paso 6). Si el proyecto ya tenía la base D1 `coddvisor-contacto` conectada como `DB`, puede quedarse
hasta copiar los pedidos de antes; después se quita en **Settings → Bindings**.

**5b. Crear la cuenta que manda el aviso (Resend)**

1. Crea tu cuenta gratis en resend.com (con verificación en dos pasos, como en
   el paso 0).
2. **Domains → Add domain** → `coddvisor.com`. Resend te muestra unos
   registros (normalmente tres: uno MX y uno TXT con nombre `send`, y un TXT
   con nombre `resend._domainkey`).
3. En Cloudflare → `coddvisor.com` → **DNS → Records**, **agrega** esos registros tal
   cual. **No borres ni cambies** los registros de Zoho: los de Resend viven en
   `send` y `resend._domainkey`, no chocan con el correo de `equipo@`.
4. Vuelve a Resend y pulsa **Verify**. Puede tardar unos minutos.
5. **API Keys → Create API key**, permiso **Sending access**, solo para
   `coddvisor.com`. Cópiala: Resend la muestra una sola vez.

**5c. Darle la clave a Cloudflare**

1. Proyecto de Pages → **Settings → Variables and secrets → Add**.
2. **Type:** `Secret`. **Name:** `RESEND_API_KEY`. **Value:** la clave.
   Para **Production** y **Preview**.
3. Nunca la pegues en un archivo del repositorio: es público.

**5d. Probar**

1. **Deployments** → en el último despliegue, **Retry deployment** (los
   cambios de los pasos anteriores solo entran con un despliegue nuevo).
2. Llena el formulario desde tu celular, con datos tuyos.
3. Debe decir «Listo, recibimos sus datos», llegar un correo a
   `equipo@coddvisor.com`, y aparecer en el panel `/equipo/`.
4. Si dice «No pudimos guardar sus datos», la base de Supabase no respondió:
   revisa en Supabase que el proyecto `coddvisor` no esté pausado. Si se guarda
   pero no llega el correo, el paso 5b o 5c no quedó bien: Resend → **Logs**
   te dice por qué.

### Paso 6: Encender el contador y el panel

Hecho el 24-nov-2026 (no se repite):
- Las migraciones de `supabase/migraciones/` están aplicadas en el proyecto `coddvisor` de
  Supabase, con el conector «Supabase Coddvisor». El conector solo ve ese proyecto.
- `soporte@coddvisor.com` existe en Supabase Auth y es administrador del panel.
- En Supabase → **Project Settings → Data API**, «Exposed schemas» tiene solo `public`.

- La función `equipo-invitacion` está subida en Supabase (Edge Functions), sin pedir sesión: la
  protege el enlace de un solo uso.

Lo que falta, una sola vez:

1. **Cerrar el registro público:** Supabase → **Authentication → Sign In / Providers** → apagar
   **Allow new users to sign up**. Las cuentas se crean solo por invitación.
2. **La clave de Resend en la bóveda**, para que las invitaciones salgan por correo: en Resend
   (equipo «coddvisor», dominio `coddvisor.com` verificado) → **API Keys → Create API key**, permiso
   **Sending access**, dominio `coddvisor.com`; copiarla al momento, porque Resend no la vuelve a
   mostrar. En Supabase → **Integrations → Vault → Secrets → Add new secret**: **Name**
   `resend_api_key`, **Secret value** la clave. Nunca en el repositorio ni en un chat.
3. **Probar:** en la pestaña Equipo, invítate con otro correo tuyo como Integrante. Revisa que llegue
   el correo, abre el enlace en una ventana privada, crea la contraseña y revisa que solo veas la
   pestaña Análisis.

---

## Lo que cuesta

- **GitHub** (organización gratuita, repositorios públicos): gratis.
- **Cloudflare Pages:** gratis, y sus condiciones permiten uso comercial.
  Integrantes adicionales en la cuenta tampoco cuestan.
- **GoDaddy:** solo el registro del dominio, ya pagado. Revisa la fecha de
  renovación del dominio.
- **Zoho Mail:** según el plan que ya tienes.
- **Supabase** (proyecto `coddvisor-web`, en la organización `Coddvisor`, plan Pro): la base de los
  pedidos, las visitas, las preguntas y el libro de reclamaciones. El plan es de la organización
  (US$ 25 al mes, junto con `coddvisor-sistema`); el cómputo de cada proyecto se cobra aparte. Trae
  una copia diaria de la base, que se guarda 7 días y no se pausa por falta de uso. La copia propia
  semanal está construida y apagada (`arquitectura/propuestas/copias-de-respaldo.md` de Coddvisor/coddvisor). (Corregido
  el 29-nov-2026: antes decía plan gratis y sin copias, que ya no es cierto.)
- **Cuándo revisar:** cuando llegue el sistema de Coddvisor al mismo proyecto (excepción D30, ver
  «Visitas y panel del equipo») o si el sitio pasa de unas 100 000 páginas vistas al día.
- **Resend:** gratis hasta 3 000 correos al mes y 100 al día. Cada pedido es un
  correo; cada pregunta, uno al equipo, y otro a quien preguntó si pidió aviso.

Cuándo revisar esta decisión: cuando exista la aplicación de Coddvisor (no esta
página). Si se construye con Next.js, Vercel Pro puede convenir para la
aplicación; esta página puede quedarse en Cloudflare igual.
