import { ChangeDetectionStrategy, Component, ElementRef, inject, input } from '@angular/core';
import { Order } from '../core/models/order.model';
import { StoreInfo } from '../core/models/store.model';
import { LogoComponent } from '../layout/logo.component';
import { MoneyPipe, QtyPipe, UnitLabelPipe } from '../shared/pipes';

/**
 * Ticket del pedido. Es lo que se exporta como imagen PNG,
 * por eso usa colores claros y un ancho fijo (se lee bien en el celular).
 */
@Component({
  selector: 'app-order-ticket',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LogoComponent, MoneyPipe, QtyPipe, UnitLabelPipe],
  template: `
    @let o = order();
    @let s = store();
    <div class="ticket">
      <header class="head">
        <app-logo [height]="58" [flat]="true" />
        <div>
          <p class="store">{{ s.name }}</p>
          @if (s.phoneDisplay) {
            <p class="small">WhatsApp / Tel: {{ s.phoneDisplay }}</p>
          }
        </div>
      </header>

      <div class="folio">
        <span>Pedido</span>
        <strong>{{ o.folio }}</strong>
        <small>{{ dateLabel() }}</small>
      </div>

      <dl class="customer">
        <div><dt>Cliente</dt><dd>{{ o.customer.name }}</dd></div>
        @if (o.customer.phone) {
          <div><dt>Teléfono</dt><dd>{{ o.customer.phone }}</dd></div>
        }
        <div><dt>Entrega</dt><dd>{{ o.customer.delivery === 'delivery' ? 'A domicilio' : 'Recoger en tienda' }}</dd></div>
        @if (o.customer.delivery === 'delivery' && o.customer.address) {
          <div><dt>Dirección</dt><dd>{{ o.customer.address }}</dd></div>
        }
        @if (o.customer.when) {
          <div><dt>Para cuándo</dt><dd>{{ o.customer.when }}</dd></div>
        }
      </dl>

      <table class="items">
        <thead>
          <tr><th>Cant.</th><th>Producto</th><th class="r">Importe</th></tr>
        </thead>
        <tbody>
          @for (l of o.lines; track l.productId) {
            <tr>
              <td class="qty">{{ l.qty | qty: l.unit }}</td>
              <td>
                <b>{{ l.name }}</b>
                <span class="sub">
                  {{ l.unitPrice | money: o.currency }}/{{ l.unit | unitLabel }}
                  @if (l.unitPrice < l.regularPrice) {
                    · {{ l.promoLabel || 'Oferta' }} (antes {{ l.regularPrice | money: o.currency }})
                  }
                </span>
                @if (l.note) {
                  <span class="sub note">↳ {{ l.note }}</span>
                }
              </td>
              <td class="r">{{ l.subtotal | money: o.currency }}</td>
            </tr>
          }
        </tbody>
      </table>

      <div class="totals">
        @if (o.savings > 0) {
          <div class="save"><span>Ahorras</span><span>{{ o.savings | money: o.currency }}</span></div>
        }
        <div class="total"><span>Total estimado</span><span>{{ o.total | money: o.currency }}</span></div>
      </div>

      @if (o.customer.notes) {
        <p class="notes"><b>Notas:</b> {{ o.customer.notes }}</p>
      }
      @if (s.orderNote) {
        <p class="fine">{{ s.orderNote }}</p>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .ticket {
      width: 400px;
      max-width: 100%;
      padding: 26px 24px 18px;
      background: #fffdf9;
      color: #1d1716;
      font-family: var(--font-body);
      border-radius: 4px;
    }
    .head {
      display: flex;
      align-items: center;
      gap: 14px;
      padding-bottom: 14px;
      border-bottom: 2px solid #a01218;
    }
    .store {
      margin: 0;
      font-family: var(--font-display);
      font-size: 1.5rem;
      text-transform: uppercase;
      letter-spacing: 0.02em;
      line-height: 1.05;
      color: #a01218;
    }
    .small {
      margin: 2px 0 0;
      font-size: 0.8rem;
      color: #6b5f5a;
    }
    .folio {
      display: grid;
      justify-items: center;
      margin: 16px 0 14px;
      padding: 10px;
      background: #f6efe8;
      border-radius: 10px;
    }
    .folio span {
      font-size: 0.7rem;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: #6b5f5a;
    }
    .folio strong {
      font-size: 1.3rem;
      letter-spacing: 0.06em;
    }
    .folio small {
      font-size: 0.78rem;
      color: #6b5f5a;
    }
    .customer {
      margin: 0 0 12px;
      display: grid;
      gap: 4px;
      font-size: 0.88rem;
    }
    .customer div {
      display: grid;
      grid-template-columns: 96px 1fr;
      gap: 8px;
    }
    .customer dt {
      color: #6b5f5a;
    }
    .customer dd {
      margin: 0;
      font-weight: 600;
      word-break: break-word;
    }
    .items {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.86rem;
    }
    .items th {
      text-align: left;
      font-size: 0.7rem;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #6b5f5a;
      padding: 8px 0 6px;
      border-bottom: 1px dashed #cbbdb4;
    }
    .items td {
      padding: 8px 0;
      vertical-align: top;
      border-bottom: 1px dashed #e4d8cf;
    }
    .items td + td,
    .items th + th {
      padding-left: 8px;
    }
    .qty {
      white-space: nowrap;
      font-weight: 700;
    }
    .sub {
      display: block;
      font-size: 0.76rem;
      color: #6b5f5a;
    }
    .sub.note {
      color: #a01218;
    }
    .r {
      text-align: right;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .totals {
      margin-top: 10px;
      display: grid;
      gap: 4px;
    }
    .totals div {
      display: flex;
      justify-content: space-between;
      font-variant-numeric: tabular-nums;
    }
    .save {
      font-size: 0.86rem;
      color: #1f8a53;
    }
    .total {
      font-size: 1.15rem;
      font-weight: 800;
      padding-top: 6px;
      border-top: 2px solid #1d1716;
    }
    .notes {
      margin: 12px 0 0;
      font-size: 0.85rem;
    }
    .fine {
      margin: 10px 0 0;
      font-size: 0.74rem;
      color: #6b5f5a;
      font-style: italic;
    }
  `,
})
export class OrderTicketComponent {
  readonly order = input.required<Order>();
  readonly store = input.required<StoreInfo>();
  readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected dateLabel(): string {
    return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(
      this.order().createdAt,
    );
  }
}
