// Navegación del sitio: UN solo lugar.
// El menú de arriba, el menú del celular y el pie de página salen de esta lista.
// Para agregar una página al menú se agrega una línea aquí, y aparece en los tres lugares a la vez.
//
// Regla: solo entra lo que ya existe. Un enlace que lleva a una página vacía le enseña a la
// persona que el menú no es confiable. Por eso, mientras no tengan página propia, los productos
// llevan a su parte de la portada. Las herramientas gratis salen de src/datos/herramientas.ts.
// Lo que se está construyendo puede anunciarse con `enDesarrollo`: sale como texto marcado
// «En desarrollo», sin enlace, igual que Compras en la portada. No lleva a ninguna parte, así que
// no promete una página. Cuando exista, se le quita la marca y se le pone su `href`.
import { herramientas } from './herramientas';
import { caminos } from './caminos';
import { rubros, hrefDeRubro } from './rubros';
import { talento } from './talento';
import { entradaDelPie } from '../talento/enlaces';
import { centro } from './buscar-trabajo';

export type Enlace = {
  texto: string;
  href: string;
  /** Frase corta bajo el nombre: qué gana la persona, no qué hace el software. */
  frase?: string;
};

export type Grupo = {
  texto: string;
  /** Si el grupo tiene enlaces, se abre como menú; si no, `href` es un enlace directo. */
  enlaces?: Enlace[];
  href?: string;
  /** Enlace al pie del panel que se abre: el recorrido que une todas las partes. */
  recorrido?: Enlace;
  /** Se está construyendo: sale como texto con la marca «En desarrollo», sin enlace ni `href`. */
  enDesarrollo?: boolean;
};

// Los productos se nombran con un verbo: la persona busca qué puede hacer, no un módulo.
// Son las mismas tres partes de «Qué hace» en la portada: el menú y la portada cuentan lo mismo.
// PENDIENTE: cuando cada producto tenga su página (/producto/vender/, etc.), solo cambia su href.
export const productos: Enlace[] = [
  { texto: 'Venda y cobre', frase: 'En desarrollo: boleta o factura electrónica, efectivo, Yape, Plin y tarjeta', href: '/#vender' },
  { texto: 'Controle el inventario', frase: 'En desarrollo: stock por talla y color, en el piso y el almacén', href: '/#inventario' },
  { texto: 'Pague la planilla', frase: 'En desarrollo: asistencia con código y planilla de la pequeña empresa', href: '/#planilla' },
];

// La primera puerta es el rubro: la persona se reconoce por lo que vende (decisión del 6-dic-2026).
// Sale de src/datos/rubros.ts; quien vende otra cosa nos cuenta qué vende.
export const porRubro: Enlace[] = rubros.map((r) => ({ texto: r.nombre, frase: r.frase, href: hrefDeRubro(r) }));

export const menu: Grupo[] = [
  {
    texto: 'Rubros',
    enlaces: porRubro,
    recorrido: { texto: '¿Su negocio es de otro rubro? Cuéntenos', href: caminos.probar.href },
  },
  {
    texto: 'Producto',
    enlaces: productos,
    recorrido: { texto: 'Cómo funcionará, parte por parte', href: caminos.funciona.href },
  },
  {
    texto: 'Recursos',
    enlaces: [
      ...herramientas.map((h) => ({ texto: h.nombre, frase: h.frase, href: h.href })),
      { texto: 'Blog', frase: 'Guías prácticas de caja, ventas, planilla y SUNAT', href: '/blog/' },
    ],
    recorrido: { texto: 'Todas las herramientas', href: caminos.herramienta.href },
  },
  { texto: 'Nosotros', href: '/nosotros/' },
];
// Talento (la bolsa de trabajo gratis, talento.coddvisor.com) salió del menú de arriba el 6-dic-2026:
// un lugar del menú que no lleva a nada le quita sitio a lo que sí existe. Se anuncia en el pie.

// El único botón lleno del sitio (ámbar): el tercer camino, «Quiero probarlo» (src/datos/caminos.ts).
export const llamado: Enlace = caminos.probar;

/** Una entrada del pie: un enlace, o algo que se está construyendo (texto con su marca, sin enlace). */
export type EntradaPie = Enlace | { texto: string; enDesarrollo: true };

// Pie de página: repite el menú agrupado, para quien llega al final y no encontró lo que buscaba.
// `conLibro`: el grupo termina con el enlace al libro de reclamaciones (EnlaceLibro). Uno solo lo lleva.
export const pie: { titulo: string; enlaces: EntradaPie[]; conLibro?: boolean }[] = [
  {
    titulo: 'Producto (en desarrollo)',
    enlaces: [
      ...porRubro.map(({ texto, href }) => ({ texto: `Para ${texto.toLowerCase()}`, href })),
      ...productos,
      { texto: 'Cómo una venta moverá todo', href: '/como-funciona/#recorrido' },
      { texto: 'Cómo funcionará', href: caminos.funciona.href },
    ],
  },
  {
    titulo: 'Herramientas',
    enlaces: [
      ...herramientas.map((h) => ({ texto: h.nombre, href: h.href })),
      { texto: 'Todas las herramientas', href: caminos.herramienta.href },
      { texto: 'Blog', href: '/blog/' },
    ],
  },
  {
    titulo: 'Coddvisor',
    conLibro: true,
    enlaces: [
      { texto: 'En qué etapa estamos', href: '/#etapa' },
      { texto: 'Preguntas frecuentes', href: '/#preguntas' },
      { texto: 'Nosotros', href: '/nosotros/' },
      // La página /talento/ del sitio: las herramientas y las guías para buscar trabajo y para contratar. No
      // lleva a talento.coddvisor.com (decisión de la fundadora del 22-dic-2026).
      { texto: centro.nombre, href: centro.ruta },
      // Talento: «En desarrollo» mientras la bandera esté apagada; un enlace cuando abra (src/datos/talento.ts).
      entradaDelPie(talento),
      { texto: 'Manifiesto', href: '/manifiesto/' },
      { texto: 'Constitución', href: '/constitucion/' },
      { texto: 'Privacidad', href: '/privacidad/' },
    ],
  },
];
