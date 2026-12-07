/**
 * Modelos del catálogo. Son los mismos que devuelve `/api/catalog`,
 * sin importar si la fuente es `data/catalog.json` o un Google Sheet publicado como CSV.
 */

export type ProductUnit = 'kg' | 'pz' | 'paquete';

/** Cómo se asignó la imagen: clave de corte escrita a mano, coincidencia automática o ruta explícita. */
export type ImageSource = 'manual' | 'auto' | 'path' | 'none';

export interface ProductPromo {
  /** Precio de oferta (debe ser menor al precio normal). */
  price: number;
  /** Texto corto para la etiqueta, p. ej. "Fin de semana". */
  label?: string;
  /** Fecha fin de vigencia (YYYY-MM-DD, inclusive). Vacío = sin fecha de fin. */
  endsAt?: string;
}

export interface Product {
  id: string;
  name: string;
  cut?: string;
  description?: string;
  unit: ProductUnit;
  /** Precio normal por unidad. */
  price: number;
  inStock: boolean;
  /**
   * Entrada: clave de corte de data/cortes.json ("costilla-cerdo"), ruta ("/img/x.webp") o URL.
   * Salida de la API: ruta final de la imagen, o vacío si no hay archivo (la UI usa la ilustración).
   */
  image?: string;
  /** Lo llena el servidor: de dónde salió la imagen. */
  imageSource?: ImageSource;
  /** Incremento del selector de cantidad. Por defecto 0.5 para kg y 1 para piezas. */
  step?: number;
  /** Cantidad mínima. Por defecto igual a `step`. */
  minQty?: number;
  promo?: ProductPromo;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  products: Product[];
}

export type CatalogSourceKind = 'json' | 'sheet' | 'json-fallback' | 'sheet-cache';

export interface Catalog {
  currency: string;
  categories: Category[];
  /** De dónde salió la información (útil para depurar). */
  source?: CatalogSourceKind;
  /** Momento en que el servidor leyó la fuente (ISO). */
  fetchedAt?: string;
}

/** Producto con su categoría, cómodo para búsquedas y el carrito. */
export interface CatalogItem extends Product {
  categoryId: string;
  categoryName: string;
}

export const UNIT_LABEL: Record<ProductUnit, { short: string; long: string }> = {
  kg: { short: 'kg', long: 'kilo' },
  pz: { short: 'pz', long: 'pieza' },
  paquete: { short: 'paq', long: 'paquete' },
};

export function defaultStep(unit: ProductUnit): number {
  return unit === 'kg' ? 0.5 : 1;
}

export function productStep(p: Pick<Product, 'unit' | 'step'>): number {
  return p.step && p.step > 0 ? p.step : defaultStep(p.unit);
}

export function productMinQty(p: Pick<Product, 'unit' | 'step' | 'minQty'>): number {
  return p.minQty && p.minQty > 0 ? p.minQty : productStep(p);
}

/** Precio vigente: el de promoción si existe (el servidor ya filtró promos vencidas). */
export function effectivePrice(p: Pick<Product, 'price' | 'promo'>): number {
  return p.promo ? p.promo.price : p.price;
}
