import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CatalogService } from '../core/services/catalog.service';
import { ProductCardComponent } from './product-card.component';

@Component({
  selector: 'app-promos-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProductCardComponent],
  template: `
    @if (catalog.promos().length) {
      <section id="ofertas" class="section promos">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="eyebrow">Precios especiales</span>
              <h2 class="section-title display">Ofertas <span class="accent">de la semana</span></h2>
            </div>
          </div>
          <div class="row">
            @for (p of catalog.promos(); track p.id) {
              <app-product-card [item]="p" [currency]="catalog.currency()" />
            }
          </div>
        </div>
      </section>
    }
  `,
  styles: `
    .promos {
      background: var(--ink-950);
      border-bottom: 1px solid var(--line);
    }
    .row {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(240px, 280px);
      gap: 18px;
      overflow-x: auto;
      padding-bottom: 8px;
      scroll-snap-type: x mandatory;
    }
    .row > * {
      scroll-snap-align: start;
    }
  `,
})
export class PromosSectionComponent {
  protected readonly catalog = inject(CatalogService);
}
