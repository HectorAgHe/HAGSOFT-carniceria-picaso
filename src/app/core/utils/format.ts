import { ProductUnit, UNIT_LABEL } from '../models/catalog.model';

const moneyFormatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(value: number, currency = 'MXN'): string {
  let f = moneyFormatters.get(currency);
  if (!f) {
    f = new Intl.NumberFormat('es-MX', { style: 'currency', currency, minimumFractionDigits: 2 });
    moneyFormatters.set(currency, f);
  }
  return f.format(value);
}

const qtyFormatter = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 3 });

export function formatQty(qty: number, unit: ProductUnit): string {
  return `${qtyFormatter.format(qty)} ${UNIT_LABEL[unit].short}`;
}

/** Redondea a 3 decimales para evitar errores de punto flotante (0.1 + 0.2). */
export function roundQty(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}
