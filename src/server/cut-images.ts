import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Catalog, ImageSource } from '../app/core/models/catalog.model';

/**
 * Asignación de imágenes genéricas por corte (data/cortes.json).
 *
 * Orden para cada producto:
 *  1. Manual: `image` con una clave de corte ("costilla-cerdo") → esa imagen.
 *     Si `image` parece ruta o URL ("/img/x.webp", "https://…"), se respeta tal cual.
 *  2. Automática: se busca algún alias del corte dentro del nombre (y luego del campo "corte"),
 *     primero entre los cortes de la categoría del producto y, si no hay, en todos.
 *  3. Sin imagen: la UI muestra la ilustración genérica.
 *
 * Solo se asigna una imagen si el archivo existe; así nunca aparecen imágenes rotas
 * mientras la biblioteca se va completando.
 */

interface CutDef {
  key: string;
  categoria: string;
  imagen: string;
  alias: string[];
}

interface CutsFile {
  basePath?: string;
  categorias?: Record<string, string[]>;
  cortes: CutDef[];
}

export interface ImageReportRow {
  productId: string;
  product: string;
  category: string;
  status: ImageSource | 'falta-archivo' | 'clave-desconocida';
  cutKey?: string;
  image?: string;
  /** Archivo que hay que agregar en public/ para que el producto tenga foto. */
  missingFile?: string;
}

const normalize = (s: string) =>
  ` ${s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;

/** Carpetas donde puede estar `public/` (desarrollo) o su copia compilada (producción). */
function publicDirs(): string[] {
  const cwd = process.cwd();
  return [
    process.env['PUBLIC_DIR'],
    join(cwd, 'public'),
    process.env['BROWSER_DIR'], // lo define src/server.ts (build de Angular)
    join(cwd, 'dist/carniceria-picaso/browser'),
  ].filter((d): d is string => !!d);
}

function fileExists(webPath: string): boolean {
  if (/^https?:\/\//.test(webPath)) return true; // URL externa: no se puede verificar
  const rel = webPath.replace(/^\//, '');
  return publicDirs().some((d) => existsSync(join(d, rel)));
}

async function loadCuts(dataDir: string): Promise<CutsFile | null> {
  try {
    return JSON.parse(await readFile(join(dataDir, 'cortes.json'), 'utf8')) as CutsFile;
  } catch (err) {
    if ((err as { code?: string }).code !== 'ENOENT') {
      console.error('[cortes] No se pudo leer data/cortes.json:', (err as Error).message);
    }
    return null;
  }
}

/** Busca el alias que aparece más temprano en el texto (empate: el más largo). */
function findCut(text: string, cuts: CutDef[]): CutDef | undefined {
  const hay = normalize(text);
  let best: { cut: CutDef; pos: number; len: number } | undefined;
  for (const cut of cuts) {
    for (const alias of cut.alias) {
      const needle = normalize(alias); // con espacios alrededor = palabra completa
      const pos = hay.indexOf(needle);
      if (pos === -1) continue;
      const len = needle.length;
      if (!best || pos < best.pos || (pos === best.pos && len > best.len)) {
        best = { cut, pos, len };
      }
    }
  }
  return best?.cut;
}

/** Aplica las imágenes al catálogo (muta y devuelve el mismo objeto) y genera el reporte. */
export async function applyCutImages(
  catalog: Catalog,
  dataDir: string,
): Promise<{ catalog: Catalog; report: ImageReportRow[] }> {
  const file = await loadCuts(dataDir);
  const report: ImageReportRow[] = [];
  const base = (file?.basePath ?? '/img/cortes/').replace(/\/?$/, '/');
  const cuts = file?.cortes ?? [];
  const byKey = new Map(cuts.map((c) => [c.key, c]));
  const catAliases = file?.categorias ?? {};
  const pathOf = (c: CutDef) => base + c.imagen.replace(/^\//, '');

  for (const category of catalog.categories) {
    const catText = normalize(`${category.name} ${category.slug}`);
    const catKeys = Object.entries(catAliases)
      .filter(([key, aliases]) => [key, ...aliases].some((a) => catText.includes(normalize(a))))
      .map(([key]) => key);
    const scoped = cuts.filter((c) => catKeys.includes(c.categoria));

    for (const p of category.products) {
      const row: ImageReportRow = { productId: p.id, product: p.name, category: category.name, status: 'none' };
      const manual = p.image?.trim();

      if (manual && (manual.includes('/') || manual.includes('.'))) {
        // Ruta o URL explícita
        row.image = manual;
        if (fileExists(manual)) {
          row.status = 'path';
          p.imageSource = 'path';
        } else {
          row.status = 'falta-archivo';
          row.missingFile = `public${manual.startsWith('/') ? '' : '/'}${manual}`;
          p.image = undefined;
        }
        report.push(row);
        continue;
      }

      let cut: CutDef | undefined;
      let source: ImageSource = 'auto';
      if (manual) {
        cut = byKey.get(manual);
        source = 'manual';
        if (!cut) {
          console.warn(`[cortes] "${p.name}": la clave de imagen "${manual}" no existe en data/cortes.json`);
          row.status = 'clave-desconocida';
          row.cutKey = manual;
        }
      }
      if (!cut) {
        source = 'auto';
        cut =
          findCut(p.name, scoped) ??
          (p.cut ? findCut(p.cut, scoped) : undefined) ??
          findCut(p.name, cuts) ??
          (p.cut ? findCut(p.cut, cuts) : undefined);
      }

      p.image = undefined;
      if (cut) {
        const path = pathOf(cut);
        row.cutKey = cut.key;
        row.image = path;
        if (fileExists(path)) {
          p.image = path;
          p.imageSource = source;
          if (row.status !== 'clave-desconocida') row.status = source;
        } else {
          row.status = 'falta-archivo';
          row.missingFile = `public${path}`;
        }
      }
      report.push(row);
    }
  }
  return { catalog, report };
}
