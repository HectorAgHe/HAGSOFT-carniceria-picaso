import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CatalogItem, productMinQty } from '../core/models/catalog.model';
import { CartService } from '../core/services/cart.service';
import { IconComponent } from '../shared/icon.component';
import { MeatArtComponent } from '../shared/meat-art.component';
import { IsoDatePipe, MoneyPipe, QtyPipe, UnitLabelPipe } from '../shared/pipes';

@Component({
  selector: 'app-product-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, MeatArtComponent, MoneyPipe, QtyPipe, UnitLabelPipe, IsoDatePipe],
  template: `
    @let p = item();
    <article class="card" [class.out]="!p.inStock">
      <div class="media">
        @if (p.image) {
          <img [src]="p.image" [alt]="p.name" loading="lazy" decoding="async" />
        } @else {
          <app-meat-art [category]="p.categoryName" [seed]="p.id" />
        }
        <div class="badges">
          @if (!p.inStock) {
            <span class="badge badge-out">Agotado</span>
          } @else if (p.promo) {
            <span class="badge badge-promo"><app-icon name="tag" /> {{ p.promo.label || 'Oferta' }}</span>
          }
        </div>
      </div>

      <div class="body">
        <h3 class="name">{{ p.name }}</h3>
        @if (p.cut) {
          <p class="cut">{{ p.cut }}</p>
        }

        <div class="price">
          @if (p.promo) {
            <span class="before">Antes <s>{{ p.price | money: currency() }}</s></span>
            <span class="now">Ahora {{ p.promo.price | money: currency() }}<small>/{{ p.unit | unitLabel }}</small></span>
          } @else {
            <span class="now">{{ p.price | money: currency() }}<small>/{{ p.unit | unitLabel }}</small></span>
          }
        </div>
        @if (p.promo?.endsAt) {
          <p class="until">Válido hasta el {{ p.promo!.endsAt | isoDate }}</p>
        }

        <div class="actions">
          @if (!p.inStock) {
            <button type="button" class="btn btn-ghost btn-sm btn-block" disabled>No disponible</button>
          } @else if (inCart() > 0) {
            <div class="stepper" role="group" [attr.aria-label]="'Cantidad de ' + p.name">
              <button type="button" (click)="cart.decrement(p.id)" aria-label="Menos">−</button>
              <output>{{ inCart() | qty: p.unit }}</output>
              <button type="button" (click)="cart.increment(p.id)" aria-label="Más">+</button>
            </div>
            <span class="in-cart"><app-icon name="check" /> En tu pedido</span>
          } @else {
            <button type="button" class="btn btn-red btn-sm btn-block" (click)="cart.add(p.id)">
              Agregar {{ minQty() | qty: p.unit }}
            </button>
          }
        </div>
      </div>
    </article>
  `,
  styles: `
    :host {
      display: block;
    }
    .card {
      height: 100%;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border-radius: var(--radius);
      transition: border-color 0.2s, transform 0.2s;
    }
    .card:hover {
      border-color: rgba(210, 154, 109, 0.45);
    }
    .card.out .media {
      filter: grayscale(0.9) brightness(0.7);
    }
    .media {
      position: relative;
      aspect-ratio: 4 / 3;
      background: radial-gradient(circle at 50% 45%, #2b2423, var(--ink-950) 75%);
      display: grid;
      place-items: center;
      padding: 12px 18px 4px;
    }
    /* Imágenes de corte recortadas (fondo transparente): se muestran completas, centradas */
    .media img {
      position: absolute;
      inset: 8% 10% 4%;
      width: 80%;
      height: 88%;
      object-fit: contain;
      filter: drop-shadow(0 14px 18px rgba(0, 0, 0, 0.5));
      transition: transform 0.3s ease;
    }
    .card:hover .media img {
      transform: scale(1.04);
    }
    .media app-meat-art {
      width: 86%;
    }
    .badges {
      position: absolute;
      top: 12px;
      left: 12px;
      --icon-size: 14px;
    }
    .body {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 16px 16px 18px;
    }
    .name {
      margin: 0;
      font-size: 1.08rem;
      font-weight: 700;
      letter-spacing: 0.01em;
      text-transform: uppercase;
    }
    .cut {
      margin: 0;
      font-size: 0.82rem;
      color: var(--copper);
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .price {
      display: grid;
      margin-top: 10px;
    }
    .before {
      font-size: 0.85rem;
      color: var(--muted);
    }
    .now {
      font-size: 1.35rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .now small {
      font-size: 0.85rem;
      font-weight: 500;
      color: var(--muted);
      margin-left: 2px;
    }
    .until {
      margin: 2px 0 0;
      font-size: 0.76rem;
      color: var(--muted);
    }
    .actions {
      margin-top: auto;
      padding-top: 14px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .in-cart {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 0.8rem;
      color: var(--ok);
      --icon-size: 16px;
    }
  `,
})
export class ProductCardComponent {
  protected readonly cart = inject(CartService);
  readonly item = input.required<CatalogItem>();
  readonly currency = input('MXN');

  protected readonly inCart = computed(() => this.cart.qtyOf(this.item().id));
  protected readonly minQty = computed(() => productMinQty(this.item()));
}
