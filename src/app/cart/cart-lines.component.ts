import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { CartService } from '../core/services/cart.service';
import { IconComponent } from '../shared/icon.component';
import { MoneyPipe, QtyPipe, UnitLabelPipe } from '../shared/pipes';

/** Lista editable de productos del pedido (se usa en el panel lateral y en la página de pedido). */
@Component({
  selector: 'app-cart-lines',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, MoneyPipe, QtyPipe, UnitLabelPipe],
  template: `
    <ul class="lines">
      @for (l of cart.orderable(); track l.productId) {
        <li class="line">
          <div class="top">
            <div class="info">
              <strong>{{ l.name }}</strong>
              <span class="unit">
                {{ l.unitPrice | money: currency() }}/{{ l.unit | unitLabel }}
                @if (l.unitPrice < l.regularPrice) {
                  <s>{{ l.regularPrice | money: currency() }}</s>
                }
              </span>
            </div>
            <button type="button" class="icon-btn remove" (click)="cart.remove(l.productId)" [attr.aria-label]="'Quitar ' + l.name">
              <app-icon name="trash" />
            </button>
          </div>
          <div class="bottom">
            <div class="stepper" role="group" [attr.aria-label]="'Cantidad de ' + l.name">
              <button type="button" (click)="cart.decrement(l.productId)" aria-label="Menos">−</button>
              <output>{{ l.qty | qty: l.unit }}</output>
              <button type="button" (click)="cart.increment(l.productId)" aria-label="Más">+</button>
            </div>
            <span class="subtotal">{{ l.subtotal | money: currency() }}</span>
          </div>
          @if (l.note || editing() === l.productId) {
            <input
              class="input note"
              type="text"
              maxlength="140"
              placeholder="Ej. bisteces delgados, en trozos para guisar…"
              [value]="l.note ?? ''"
              (input)="cart.setNote(l.productId, $any($event.target).value)"
              (blur)="editing.set(null)"
            />
          } @else {
            <button type="button" class="add-note" (click)="editing.set(l.productId)">+ Indicaciones de corte</button>
          }
        </li>
      }
    </ul>

    @if (cart.lines().length > 1) {
      <div class="clear-all">
        @if (confirmClear()) {
          <span>¿Quitar todos los productos?</span>
          <button type="button" class="btn btn-red btn-sm" (click)="clearAll()">Sí, vaciar</button>
          <button type="button" class="btn btn-ghost btn-sm" (click)="confirmClear.set(false)">Cancelar</button>
        } @else {
          <button type="button" class="clear-link" (click)="confirmClear.set(true)">
            <app-icon name="trash" /> Vaciar carrito
          </button>
        }
      </div>
    }

    @if (cart.unavailable().length) {
      <div class="warn">
        <p>
          Ya no hay existencia de:
          @for (l of cart.unavailable(); track l.productId; let last = $last) {
            <b>{{ l.name }}</b>{{ last ? '.' : ', ' }}
          }
          No se incluirá en tu pedido.
        </p>
        <button type="button" class="btn btn-ghost btn-sm" (click)="cart.removeUnavailable()">Quitar</button>
      </div>
    }
  `,
  styles: `
    .clear-all {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      padding-top: 10px;
      font-size: 0.88rem;
    }
    .clear-all span {
      margin-right: auto;
    }
    .clear-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 0;
      background: none;
      color: var(--muted);
      cursor: pointer;
      padding: 6px 0;
      font: inherit;
      --icon-size: 16px;
    }
    .clear-link:hover {
      color: var(--red-500);
    }
    .lines {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
    }
    .line {
      display: grid;
      gap: 10px;
      padding: 16px 0;
      border-bottom: 1px solid var(--line);
    }
    .top,
    .bottom {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .info {
      display: grid;
    }
    .info strong {
      font-weight: 600;
    }
    .unit {
      font-size: 0.84rem;
      color: var(--muted);
    }
    .unit s {
      margin-left: 6px;
      opacity: 0.8;
    }
    .remove {
      width: 36px;
      height: 36px;
      border-color: transparent;
      color: var(--muted);
      --icon-size: 18px;
    }
    .remove:hover {
      color: #ff7b7b;
    }
    .subtotal {
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .add-note {
      justify-self: start;
      padding: 0;
      border: 0;
      background: none;
      color: var(--copper);
      font-size: 0.85rem;
      cursor: pointer;
    }
    .note {
      min-height: 40px;
      padding: 8px 12px;
      font-size: 0.9rem;
    }
    .warn {
      display: flex;
      gap: 12px;
      align-items: center;
      justify-content: space-between;
      margin-top: 14px;
      padding: 12px 14px;
      border-radius: 12px;
      background: rgba(224, 38, 44, 0.12);
      border: 1px solid rgba(224, 38, 44, 0.35);
      font-size: 0.88rem;
    }
    .warn p {
      margin: 0;
    }
  `,
})
export class CartLinesComponent {
  protected readonly cart = inject(CartService);
  readonly currency = input('MXN');
  protected readonly editing = signal<string | null>(null);
  /** Pide confirmación antes de vaciar (evita borrar el pedido por un toque accidental). */
  protected readonly confirmClear = signal(false);

  protected clearAll(): void {
    this.cart.clear();
    this.confirmClear.set(false);
  }
}
