// Apoyo para las pruebas de las guías de Talento (pruebas/talento-guias.test.mjs): leer una pieza como
// la lee el sitio, armar su cuerpo con el mismo programa y la misma configuración que usa el sitio, y
// juntar las rutas que existen. Es un apoyo, no una prueba: node --test no lo corre.
import { readdirSync, readFileSync } from 'node:fs';
import { parseYaml } from '@astrojs/internal-helpers/yaml';
import config from '../astro.config.mjs';

const SITIO = new URL('../', import.meta.url);
export const CARPETA_PIEZAS = new URL('src/talento/guias/', SITIO);
export const CARPETA_FIXTURES = new URL('pruebas/talento-guias/', SITIO);

/** Separa una pieza en su encabezado (el texto entre los dos ---) y su cuerpo. */
export function separar(texto) {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(texto);
  if (!m) throw new Error('la pieza no empieza con un encabezado entre dos líneas ---');
  return { yaml: m[1], cuerpo: m[2] };
}

/** El encabezado como lo lee el sitio: el mismo lector de YAML que usa Astro (las fechas sin comillas
    salen como Date). */
export const leerEncabezado = (texto) => parseYaml(separar(texto).yaml);

const procesador = await config.markdown.processor.createRenderer({ syntaxHighlight: false });

/** El HTML de una pieza armado como lo arma el sitio, con su encabezado ya leído. */
export async function armar(texto) {
  const { cuerpo } = separar(texto);
  const frontmatter = leerEncabezado(texto);
  return (await procesador.render(cuerpo, { frontmatter })).code;
}

/** Cada pieza de una carpeta: su nombre, su texto, su encabezado leído y su HTML armado. */
export async function piezasDe(carpeta) {
  const nombres = readdirSync(carpeta).filter((n) => n.endsWith('.md')).sort();
  return Promise.all(nombres.map(async (archivo) => {
    const texto = readFileSync(new URL(archivo, carpeta), 'utf8');
    return { archivo, texto, encabezado: leerEncabezado(texto), html: await armar(texto) };
  }));
}

/** Los artículos del blog: su nombre, su titulo y su resumen (para ver que una consulta no se repita). */
export function articulos() {
  const carpeta = new URL('src/articulos/', SITIO);
  return readdirSync(carpeta).filter((n) => n.endsWith('.md')).map((archivo) => {
    const encabezado = leerEncabezado(readFileSync(new URL(archivo, carpeta), 'utf8'));
    return { ruta: `/blog/${archivo.replace(/\.md$/, '')}/`, titulo: encabezado.titulo, resumen: encabezado.resumen };
  });
}
