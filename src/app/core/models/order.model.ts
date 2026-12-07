import { ProductUnit } from './catalog.model';

export interface CartLine {
  productId: string;
  qty: number;
  /** Instrucciones de corte para esta línea, p. ej. "bisteces delgados". */
  note?: string;
}

/** Línea del carrito ya resuelta contra el catálogo vigente. */
export interface ResolvedLine {
  productId: string;
  name: string;
  cut?: string;
  unit: ProductUnit;
  qty: number;
  step: number;
  minQty: number;
  unitPrice: number;
  regularPrice: number;
  promoLabel?: string;
  subtotal: number;
  note?: string;
  inStock: boolean;
}

export type DeliveryMode = 'pickup' | 'delivery';

export interface CustomerInfo {
  name: string;
  phone?: string;
  delivery: DeliveryMode;
  address?: string;
  when?: string;
  notes?: string;
}

export interface Order {
  folio: string;
  createdAt: Date;
  currency: string;
  lines: ResolvedLine[];
  total: number;
  /** Ahorro total por promociones. */
  savings: number;
  customer: CustomerInfo;
}
