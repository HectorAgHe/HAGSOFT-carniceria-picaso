import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type {
  Catalog,
  Category,
  Product,
  ProductPromo,
  ProductUnit,
} from '../app/core/models/catalog.model';
import type { StoreInfo } from '../app/core/models/store.model';
import { csvToRecords } from './csv';
import { applyCutImages, ImageReportRow } from './cut-images';

/**
 * Carpeta de datos. Por defecto `./data` relativo a donde se ejecuta el proceso
 * (la raíz del proyecto con `ng serve` o `npm run serve:ssr:...`).
 */
export const DATA_DIR = process.env['DATA_DIR'] || join(process.cwd(), 'data');
const TIME_ZONE = process.env['STORE_TZ'] || 'America/Mexico_City';

interface CatalogConfig {
  source: 'json' | 'sheet';
  sheetCsvUrl: string;
  cacheSeconds: number;
}

type StoreFile = StoreInfo & { catalog?: Partial<CatalogConfig> };

async function readJson<T>(file: string): Promise<T> {
  const raw = await readFile(join(DATA_DIR, file), 'utf8');
  return JSON.parse(raw) as T;
}

async function readStoreFile(): Promise<StoreFile> {
  return readJson<StoreFile>('store.json');
}

/** Datos públicos de la tienda (sin la configuración interna de la fuente del catálogo). */
export async function getStoreInfo(): Promise<StoreInfo> {
  const { catalog: _ignored, ...store } = await readStoreFile();
  return store;
}

async function getCatalogConfig(): Promise<CatalogConfig> {
  const store = await readStoreFile().catch(() => ({}) as StoreFile);
  const cfg = store.catalog ?? {};
  // Las variables de entorno tienen prioridad (útil en el servidor de producción).
  const url = process.env['CATALOG_SHEET_CSV_URL'] || cfg.sheetCsvUrl || '';
  const source = (process.env['CATALOG_SOURCE'] as CatalogConfig['source']) || cfg.source || 'json';
  return {
    source: source === 'sheet' && url ? 'sheet' : 'json',
    sheetCsvUrl: url,
    cacheSeconds: Number(process.env['CATALOG_CACHE_SECONDS'] ?? cfg.cacheSeconds ?? 60),
  };
}

// ---------------------------------------------------------------------------
// Normalización (misma regla para JSON y Sheets)
// ---------------------------------------------------------------------------

function todayIso(): string {
  // en-CA formatea como YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date());
}

function toNumber(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string') return NaN;
  const clean = v.replace(/[$\s]/g, '').replace(/,/g, '');
  return clean === '' ? NaN : Number(clean);
}

function toBool(v: unknown, fallback = true): boolean {
  if (typeof v === 'boolean') return v;
  if (v === undefined || v === null) return fallback;
  const s = String(v).trim().toLowerCase();
  if (s === '') return fallback;
  return !['no', 'false', '0', 'agotado', 'n'].includes(s);
}

function toUnit(v: unknown): ProductUnit {
  const s = String(v ?? '').trim().toLowerCase();
  if (['pz', 'pza', 'pieza', 'piezas'].includes(s)) return 'pz';
  if (['paq', 'paquete', 'paquetes'].includes(s)) return 'paquete';
  return 'kg';
}

export function slugify(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Acepta "2026-12-31" o el formato que Sheets exporta en México "31/12/2026".
 * Devuelve YYYY-MM-DD, undefined si viene vacío, o null si no se reconoce.
 */
function toIsoDate(v: unknown): string | undefined | null {
  const s = String(v ?? '').trim();
  if (!s) return undefined;
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  console.warn(`[catalog] Fecha de promoción no reconocida: "${s}" (usa AAAA-MM-DD o DD/MM/AAAA); se oculta la promoción`);
  return null;
}

function normalizePromo(price: number, promo: Partial<ProductPromo> | undefined): ProductPromo | undefined {
  if (!promo) return undefined;
  const promoPrice = toNumber(promo.price);
  if (!(promoPrice > 0) || promoPrice >= price) return undefined;
  const endsAt = toIsoDate(promo.endsAt);
  if (endsAt === null) return undefined; // fecha ilegible: mejor no mostrar un precio dudoso
  if (endsAt && endsAt < todayIso()) return undefined; // promoción vencida
  return { price: promoPrice, label: promo.label?.trim() || undefined, endsAt };
}

function normalizeProduct(p: Partial<Product>): Product | null {
  const price = toNumber(p.price);
  if (!p.id || !p.name || !(price >= 0)) return null;
  const step = toNumber(p.step);
  const minQty = toNumber(p.minQty);
  return {
    id: String(p.id).trim(),
    name: String(p.name).trim(),
    cut: p.cut?.trim() || undefined,
    description: p.description?.trim() || undefined,
    unit: toUnit(p.unit),
    price,
    inStock: toBool(p.inStock),
    image: p.image?.trim() || undefined,
    step: step > 0 ? step : undefined,
    minQty: minQty > 0 ? minQty : undefined,
    promo: normalizePromo(price, p.promo),
  };
}

function normalizeCatalog(raw: Partial<Catalog>): Catalog {
  const categories: Category[] = (raw.categories ?? [])
    .map((c) => ({
      id: c.id || `cat-${slugify(c.name)}`,
      name: c.name,
      slug: c.slug || slugify(c.name),
      products: (c.products ?? [])
        .map(normalizeProduct)
        .filter((p): p is Product => p !== null),
    }))
    .filter((c) => c.products.length > 0);
  return { currency: raw.currency || 'MXN', categories };
}

// ---------------------------------------------------------------------------
// Fuentes
// ---------------------------------------------------------------------------

async function loadFromJson(): Promise<Catalog> {
  return normalizeCatalog(await readJson<Catalog>('catalog.json'));
}

/**
 * Columnas esperadas en el Sheet (encabezados, sin importar mayúsculas ni acentos):
 * categoria | id | nombre | corte | unidad | precio | disponible |
 * precio_promo | etiqueta_promo | promo_hasta | descripcion | imagen | incremento | minimo
 */
export function catalogFromCsv(csv: string, currency = 'MXN'): Catalog {
  const records = csvToRecords(csv);
  const byCategory = new Map<string, Category>();

  for (const r of records) {
    const catName = r['categoria'] || 'Otros';
    const slug = slugify(catName);
    let cat = byCategory.get(slug);
    if (!cat) {
      cat = { id: `cat-${slug}`, name: catName, slug, products: [] };
      byCategory.set(slug, cat);
    }
    cat.products.push({
      id: r['id'],
      name: r['nombre'],
      cut: r['corte'],
      description: r['descripcion'],
      unit: r['unidad'] as ProductUnit,
      price: r['precio'] as unknown as number,
      inStock: r['disponible'] as unknown as boolean,
      image: r['imagen'],
      step: r['incremento'] as unknown as number,
      minQty: r['minimo'] as unknown as number,
      promo: r['precio_promo']
        ? {
            price: r['precio_promo'] as unknown as number,
            label: r['etiqueta_promo'],
            endsAt: r['promo_hasta'],
          }
        : undefined,
    });
  }
  return normalizeCatalog({ currency, categories: [...byCategory.values()] });
}

let sheetCache: { at: number; catalog: Catalog } | null = null;

async function loadFromSheet(url: string, cacheSeconds: number): Promise<Catalog> {
  if (sheetCache && Date.now() - sheetCache.at < cacheSeconds * 1000) {
    return sheetCache.catalog;
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Google Sheets respondió ${res.status}`);
  const text = await res.text();
  if (/^\s*</.test(text)) {
    throw new Error('La URL no devolvió CSV (¿el sheet está publicado como CSV?)');
  }
  const catalog = catalogFromCsv(text);
  if (!catalog.categories.length) throw new Error('El sheet no tiene productos válidos');
  sheetCache = { at: Date.now(), catalog };
  return catalog;
}

/** Catálogo sin imágenes resueltas, desde la fuente configurada. */
async function loadCatalogRaw(): Promise<Catalog> {
  const cfg = await getCatalogConfig();
  const fetchedAt = new Date().toISOString();

  if (cfg.source === 'sheet') {
    try {
      const catalog = await loadFromSheet(cfg.sheetCsvUrl, cfg.cacheSeconds);
      return { ...catalog, source: 'sheet', fetchedAt };
    } catch (err) {
      console.error('[catalog] Error leyendo Google Sheet:', (err as Error).message);
      if (sheetCache) return { ...sheetCache.catalog, source: 'sheet-cache', fetchedAt };
      return { ...(await loadFromJson()), source: 'json-fallback', fetchedAt };
    }
  }
  return { ...(await loadFromJson()), source: 'json', fetchedAt };
}

/**
 * Punto único para obtener el catálogo.
 * Orden: Sheet (si está configurado) → último Sheet bueno en caché → data/catalog.json.
 * Después se asignan las imágenes por corte (data/cortes.json).
 */
export async function getCatalog(): Promise<Catalog> {
  // structuredClone: no tocar el objeto en caché del Sheet al resolver imágenes.
  const { catalog } = await applyCutImages(structuredClone(await loadCatalogRaw()), DATA_DIR);
  return catalog;
}

/** Reporte de imágenes: qué producto tiene foto, de dónde salió y qué archivos faltan. */
export async function getImageReport(): Promise<{
  summary: Record<string, number>;
  missingFiles: { file: string; products: string[] }[];
  products: ImageReportRow[];
}> {
  const { report } = await applyCutImages(structuredClone(await loadCatalogRaw()), DATA_DIR);
  const summary: Record<string, number> = {};
  const missing = new Map<string, string[]>();
  for (const r of report) {
    summary[r.status] = (summary[r.status] ?? 0) + 1;
    if (r.missingFile) missing.set(r.missingFile, [...(missing.get(r.missingFile) ?? []), r.product]);
  }
  return {
    summary,
    missingFiles: [...missing].map(([file, products]) => ({ file, products })),
    products: report,
  };
}
