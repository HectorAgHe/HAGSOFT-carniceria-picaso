import { Pipe, PipeTransform } from '@angular/core';
import { ProductUnit, UNIT_LABEL } from '../core/models/catalog.model';
import { formatMoney, formatQty } from '../core/utils/format';

@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(value: number | null | undefined, currency = 'MXN'): string {
    return value === null || value === undefined ? '' : formatMoney(value, currency);
  }
}

@Pipe({ name: 'qty' })
export class QtyPipe implements PipeTransform {
  transform(value: number, unit: ProductUnit): string {
    return formatQty(value, unit);
  }
}

@Pipe({ name: 'unitLabel' })
export class UnitLabelPipe implements PipeTransform {
  transform(unit: ProductUnit, form: 'short' | 'long' = 'short'): string {
    return UNIT_LABEL[unit][form];
  }
}

/** "2026-12-31" → "31 dic 2026" (sin desfase de zona horaria). */
@Pipe({ name: 'isoDate' })
export class IsoDatePipe implements PipeTransform {
  private static readonly fmt = new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  transform(value: string | undefined): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
    if (!m) return value ?? '';
    return IsoDatePipe.fmt.format(new Date(+m[1], +m[2] - 1, +m[3]));
  }
}
