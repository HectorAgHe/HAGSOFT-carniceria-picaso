import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Catalog, CatalogItem } from '../models/catalog.model';
import { EMPTY_STORE, StoreInfo } from '../models/store.model';

/**
 * Fuente única de catálogo e información de la tienda para la UI.
 * Consume la API "mock" del servidor (`/api/catalog`, `/api/store`).
 */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);

  readonly catalog = signal<Catalog | null>(null);
  readonly store = signal<StoreInfo>(EMPTY_STORE);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly currency = computed(() => this.catalog()?.currency ?? 'MXN');
  readonly categories = computed(() => this.catalog()?.categories ?? []);

  /** Todos los productos aplanados con su categoría. */
  readonly items = computed<CatalogItem[]>(() =>
    this.categories().flatMap((c) =>
      c.products.map((p) => ({ ...p, categoryId: c.id, categoryName: c.name })),
    ),
  );

  readonly itemsById = computed(() => new Map(this.items().map((i) => [i.id, i])));

  readonly promos = computed(() => this.items().filter((i) => i.promo && i.inStock));

  private loaded = false;

  /** Carga una sola vez (idempotente). */
  async load(force = false): Promise<void> {
    if (this.loaded && !force) return;
    this.loaded = true;
    this.loading.set(true);
    this.error.set(null);
    try {
      const [catalog, store] = await Promise.all([
        firstValueFrom(this.http.get<Catalog>('/api/catalog')),
        firstValueFrom(this.http.get<StoreInfo>('/api/store')),
      ]);
      this.catalog.set(catalog);
      this.store.set({ ...EMPTY_STORE, ...store });
    } catch (err) {
      console.error('[CatalogService]', err);
      this.error.set('No pudimos cargar el catálogo. Intenta de nuevo en un momento.');
      this.loaded = false;
    } finally {
      this.loading.set(false);
    }
  }
}
