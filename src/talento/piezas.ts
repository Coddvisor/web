// Las guías de Talento, leídas de src/talento/guias/*.md y elegidas para armar (qué se publica, qué se ve
// solo en la vista previa). Es lo único que lee los archivos; las reglas viven en src/talento/reglas.ts, que
// las pruebas cargan sin Astro. Las usan las dos páginas de src/pages/talento/guias/ y el mapa del sitio.
//
// El armado de producción se detiene, con el nombre de la pieza y lo que falta, si una pieza que se publica:
// tiene un encabezado incompleto, pasó su «cierto_hasta», enlaza a una guía que no se publica, deja a la vista
// un «[POR CONFIRMAR]» o un «{dato=», o usa una clave de dato que no declaró (o declara una que no usa).
// Con TALENTO_VER_BORRADORES=1 se arman también los borradores, para ver cómo quedan; esas páginas
// llevan «noindex» y su franja, y no entran al mapa.
import { hoyISO } from '../datos/vence';
import { seccion } from '../datos/talento-guias';
import { MARCA_INVITACION } from './cuerpo';
import {
  clavesUsadas, elegir, minutosDeLectura, normalizarEncabezado, problemasDeCuerpo, problemasDeEncabezado, slugDeArchivo,
} from './reglas';

export type PiezaArmada = {
  archivo: string;
  slug: string;
  ruta: string;
  encabezado: Record<string, any>;
  /** El cuerpo, en dos mitades: la invitación a Talento va en medio, si la pieza la trae. `despues` es null si no hay marca. */
  antes: string;
  despues: string | null;
  indice: { slug: string; text: string }[];
  minutos: number;
  publicable: boolean;
  motivo: string | null;
};

export const verBorradores = (): boolean => process.env.TALENTO_VER_BORRADORES === '1';

let memoria: Promise<{ armadas: PiezaArmada[]; indiceEnMapa: boolean; publicables: string[] }> | undefined;

export function cargarPiezas() {
  memoria ??= armar();
  return memoria;
}

async function armar() {
  const archivos = import.meta.glob('./guias/*.md', { eager: true }) as Record<string, any>;
  const todas = await Promise.all(Object.entries(archivos).map(async ([ruta, md]) => {
    const archivo = ruta.split('/').pop()!;
    const encabezado = normalizarEncabezado(md.frontmatter);
    const faltas = problemasDeEncabezado(encabezado, archivo);
    if (faltas.length > 0) throw new Error(`${archivo}: ${faltas.join('; ')}.`);
    return { archivo, encabezado, html: (await md.compiledContent()) as string, indice: md.getHeadings().filter((h: { depth: number }) => h.depth === 2) as { slug: string; text: string }[] };
  }));
  const { armadas, publicables, indiceEnMapa } = elegir(todas, { verBorradores: verBorradores(), hoy: hoyISO() });
  const piezas = armadas.map((p): PiezaArmada => {
    const resto = todas.find((t) => t.archivo === p.archivo)!;
    if (p.publicable) revisarCuerpo(p.archivo, p.encabezado, p.html);
    const [antes, ...otras] = p.html.split(MARCA_INVITACION);
    return {
      archivo: p.archivo, slug: slugDeArchivo(p.archivo), ruta: p.ruta, encabezado: p.encabezado,
      antes, despues: otras.length > 0 ? otras.join('') : null,
      indice: resto.indice, minutos: minutosDeLectura(p.html), publicable: p.publicable, motivo: p.motivo,
    };
  }).sort((a, b) => String(a.encabezado.codigo).localeCompare(String(b.encabezado.codigo)));
  return { armadas: piezas, publicables, indiceEnMapa };
}

/** Lo que una pieza que se publica no puede traer en su cuerpo armado ni en sus claves de dato. */
function revisarCuerpo(archivo: string, encabezado: Record<string, any>, html: string) {
  const faltas = problemasDeCuerpo(html);
  const declaradas = ((encabezado.datos ?? []) as { clave: string }[]).map((d) => d.clave).sort();
  const usadas = clavesUsadas(html);
  for (const c of usadas.filter((u) => !declaradas.includes(u))) faltas.push(`usa la clave «${c}» y no la declaró en «datos»`);
  for (const c of declaradas.filter((d) => !usadas.includes(d))) faltas.push(`declara la clave «${c}» y el texto no la usa`);
  if (faltas.length > 0) throw new Error(`${archivo} no puede publicarse: ${faltas.join('; ')}. Corrija la pieza en el repositorio de Talento y cópiela de nuevo (${seccion.ruta}).`);
}
