// Los rubros: la puerta por tipo de negocio. UN solo lugar.
// De esta lista salen el grupo «Rubros» del menú, el pie, la sección de rubros de la portada y una
// página por rubro (/rubros/<clave>/, armada por src/pages/rubros/[rubro].astro).
//
// Regla: mientras dure el primer alcance hay un solo rubro: ropa y calzado (decisión de la fundadora,
// 6-dic-2026). Sumar otro es agregar una entrada aquí, sin tocar páginas. El sistema todavía no está
// disponible: la bajada lo dice y cada problema cuenta en futuro lo que estamos construyendo. Nada se
// presenta como disponible (pruebas/cierres.test.mjs).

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
    titulo: 'Software en desarrollo para tiendas de ropa y calzado | Coddvisor',
    descripcion:
      'Estamos construyendo un sistema para tiendas de ropa y calzado: venta, gastos, caja e inventario por talla y color. Las boletas electrónicas y la planilla vendrán después.',
    encabezado: ['Para tiendas de ropa y calzado,', 'talla por talla.'],
    bajada:
      'Estamos construyendo Coddvisor para que cada venta descuente la talla y el color que salió, en su sede, y usted vea qué hay en el piso, qué hay en el almacén y qué falta. Todavía no está disponible.',
    problemas: [
      {
        dice: 'Me piden una talla y no sé si la tengo.',
        cambia: 'Verá cuánto hay de cada producto, por talla y color, en el piso y en el almacén de cada sede.',
      },
      {
        dice: 'En el piso falta lo que sobra en el almacén.',
        cambia: 'Verá de un vistazo qué talla no está en el piso y podrá trasladarla del almacén o de otra sede.',
      },
      {
        dice: 'Los cambios y las devoluciones me descuadran la caja.',
        cambia: 'Se registrarán en la venta: el stock volverá a su talla y la caja sabrá cuánto debe haber.',
      },
      {
        dice: 'Tengo dos tiendas y cada una lleva sus cuentas.',
        cambia: 'Cada sede tendrá su caja y su stock, con un resumen de todas en una sola pantalla.',
      },
    ],
    lecturas: ['/blog/inventario-talla-color/', '/herramientas/cierre-de-caja/', '/herramientas/igv/'],
  },
];

export const hrefDeRubro = (r: Rubro) => `/rubros/${r.clave}/`;
