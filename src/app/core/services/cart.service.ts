import { Injectable, PLATFORM_ID, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { effectivePrice, productMinQty, productStep } from '../models/catalog.model';
import { CartLine, ResolvedLine } from '../models/order.model';
import { roundMoney, roundQty } from '../utils/format';
import { CatalogService } from './catalog.service';

const STORAGE_KEY = 'picaso.cart.v1';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly catalog = inject(CatalogService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Solo guarda id + cantidad + nota: los precios siempre salen del catálogo vigente. */
  readonly lines = signal<CartLine[]>([]);
  readonly drawerOpen = signal(false);
  /** true cuando ya se leyó el carrito guardado (solo navegador). */
  readonly ready = signal(false);
  private restored = false;

  /** Líneas resueltas contra el catálogo (se descartan productos que ya no existen). */
  readonly resolved = computed<ResolvedLine[]>(() => {
    const byId = this.catalog.itemsById();
    return this.lines().flatMap((l) => {
      const p = byId.get(l.productId);
      if (!p) return [];
      const unitPrice = effectivePrice(p);
      return [
        {
          productId: p.id,
          name: p.name,
          cut: p.cut,
          unit: p.unit,
          qty: l.qty,
          step: productStep(p),
          minQty: productMinQty(p),
          unitPrice,
          regularPrice: p.price,
          promoLabel: p.promo?.label,
          subtotal: roundMoney(unitPrice * l.qty),
          note: l.note,
          inStock: p.inStock,
        },
      ];
    });
  });

  /** Lo que realmente se puede pedir (con existencia). */
  readonly orderable = computed(() => this.resolved().filter((l) => l.inStock));
  readonly unavailable = computed(() => this.resolved().filter((l) => !l.inStock));

  readonly count = computed(() => this.orderable().length);
  readonly total = computed(() => roundMoney(this.orderable().reduce((s, l) => s + l.subtotal, 0)));
  readonly savings = computed(() =>
    roundMoney(this.orderable().reduce((s, l) => s + (l.regularPrice - l.unitPrice) * l.qty, 0)),
  );
  readonly isEmpty = computed(() => this.orderable().length === 0);

  constructor() {
    if (this.isBrowser) {
      // Se restaura después de la hidratación para no generar diferencias con el HTML del servidor.
      afterNextRender(() => this.restore());
      effect(() => {
        const lines = this.lines();
        if (!this.restored) return;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
        } catch {
          /* almacenamiento no disponible: el carrito vive solo en memoria */
        }
      });
    }
  }

  qtyOf(productId: string): number {
    return this.lines().find((l) => l.productId === productId)?.qty ?? 0;
  }

  add(productId: string, qty?: number): void {
    const p = this.catalog.itemsById().get(productId);
    if (!p || !p.inStock) return;
    const step = productStep(p);
    const amount = qty ?? productMinQty(p);
    const existing = this.lines().find((l) => l.productId === productId);
    if (existing) {
      this.setQty(productId, existing.qty + (qty ?? step));
    } else {
      this.lines.update((ls) => [...ls, { productId, qty: roundQty(amount) }]);
    }
  }

  increment(productId: string): void {
    const p = this.catalog.itemsById().get(productId);
    if (!p) return;
    this.setQty(productId, this.qtyOf(productId) + productStep(p));
  }

  decrement(productId: string): void {
    const p = this.catalog.itemsById().get(productId);
    if (!p) return;
    const next = this.qtyOf(productId) - productStep(p);
    if (next < productMinQty(p)) this.remove(productId);
    else this.setQty(productId, next);
  }

  setQty(productId: string, qty: number): void {
    const p = this.catalog.itemsById().get(productId);
    if (!p) return;
    const min = productMinQty(p);
    const value = roundQty(Math.max(min, qty));
    this.lines.update((ls) => ls.map((l) => (l.productId === productId ? { ...l, qty: value } : l)));
  }

  setNote(productId: string, note: string): void {
    this.lines.update((ls) =>
      ls.map((l) => (l.productId === productId ? { ...l, note: note.slice(0, 140) } : l)),
    );
  }

  remove(productId: string): void {
    this.lines.update((ls) => ls.filter((l) => l.productId !== productId));
  }

  removeUnavailable(): void {
    const unavailable = new Set(this.unavailable().map((l) => l.productId));
    this.lines.update((ls) => ls.filter((l) => !unavailable.has(l.productId)));
  }

  clear(): void {
    this.lines.set([]);
  }

  open(): void {
    this.drawerOpen.set(true);
  }

  close(): void {
    this.drawerOpen.set(false);
  }

  private restore(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartLine[];
        if (Array.isArray(parsed)) {
          this.lines.set(
            parsed.filter((l) => typeof l?.productId === 'string' && Number(l.qty) > 0),
          );
        }
      }
    } catch {
      /* datos corruptos: se ignoran */
    }
    this.restored = true;
    this.ready.set(true);
  }
}
