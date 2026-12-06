// Los rubros: la puerta por tipo de negocio. UN solo lugar.
// De esta lista salen el grupo «Rubros» del menú, el pie, la sección de rubros de la portada y una
// página por rubro (/rubros/<clave>/, armada por src/pages/rubros/[rubro].astro).
//
// Regla: un rubro entra cuando el sistema ya sirve para él, con su plantilla. Mientras dure el primer
// alcance hay uno solo: ropa y calzado (decisión de la fundadora, 6-dic-2026). Sumar otro es agregar
// una entrada aquí, sin tocar páginas. Cada problema dice lo que el sistema ya hace hoy, nada más.
// Lo que todavía no está va marcado «En desarrollo» o no va.

export type Problema = {
  /** Lo que dice el dueño, con sus palabras. */
  dice: string;
  /** Lo que cambia con Coddvisor, en una o dos líneas. */
  cambia: string;
};

export type Rubro = {
  /** La dirección: /rubros/<clave>/. */
  clave: string;
  /** Nombre corto para el menú y el pie. */
  nombre: string;
  /** Una línea bajo el nombre en el menú. */
  frase: string;
  /** Lo que dice la pestaña y Google. */
  titulo: string;
  descripcion: string;
  /** El título de su página. La segunda parte va resaltada. */
  encabezado: [string, string];
  bajada: string;
  /** Lo que le pasa hoy a un negocio de este rubro. */
  problemas: Problema[];
  /** Guías y herramientas del sitio que le sirven, en orden: solo su dirección. El nombre y la
   *  frase salen de src/datos/herramientas.ts o del encabezado del artículo, sin copiarlos aquí. */
  lecturas: string[];
};

export const rubros: Rubro[] = [
  {
    clave: 'ropa-y-calzado',
    nombre: 'Ropa y calzado',
    frase: 'Tallas y colores, piso y almacén, cambios y devoluciones',
    titulo: 'Software para tiendas de ropa y calzado | Coddvisor',
    descripcion:
      'Venta con boleta o factura, stock por talla y color en el piso y el almacén de cada sede, caja que cuadra al cierre y la planilla de su equipo.',
    encabezado: ['Para tiendas de ropa y calzado,', 'talla por talla.'],
    bajada:
      'Cada venta descuenta la talla y el color que salió, en la sede donde salió. Usted ve qué hay en el piso, qué hay en el almacén y qué falta, sin contar a mano.',
    problemas: [
      {
        dice: 'Me piden una talla y no sé si la tengo.',
        cambia: 'Ve cuánto hay de cada producto, por talla y color, en el piso y en el almacén de cada sede.',
      },
      {
        dice: 'En el piso falta lo que sobra en el almacén.',
        cambia: 'Ve de un vistazo qué talla no está en el piso y traslada del almacén o de otra sede.',
      },
      {
        dice: 'Los cambios y las devoluciones me descuadran la caja.',
        cambia: 'Se registran en la venta: el stock vuelve a su talla y la caja sabe cuánto debe haber.',
      },
      {
        dice: 'Tengo dos tiendas y cada una lleva sus cuentas.',
        cambia: 'Cada sede con su caja y su stock, y un resumen de todas en una sola pantalla.',
      },
    ],
    lecturas: ['/blog/inventario-talla-color/', '/herramientas/cierre-de-caja/', '/herramientas/igv/'],
  },
];

export const hrefDeRubro = (r: Rubro) => `/rubros/${r.clave}/`;
