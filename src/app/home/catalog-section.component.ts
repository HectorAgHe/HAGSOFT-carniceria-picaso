import { ChangeDetectionStrategy, Component, computed, inject, isDevMode, signal } from '@angular/core';
import { CatalogItem } from '../core/models/catalog.model';
import { CatalogService } from '../core/services/catalog.service';
import { IconComponent } from '../shared/icon.component';
import { ProductCardComponent } from './product-card.component';

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

@Component({
  selector: 'app-catalog-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProductCardComponent, IconComponent],
  template: `
    <section id="catalogo" class="section catalog">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Nuestros cortes</span>
            <h2 class="section-title display">Catálogo <span class="accent">de productos</span></h2>
          </div>
          <label class="search">
            <app-icon name="search" />
            <span class="sr-only">Buscar producto</span>
            <input
              type="search"
              placeholder="Buscar corte o producto…"
              [value]="query()"
              (input)="query.set($any($event.target).value)"
            />
          </label>
        </div>

        <div class="tabs" role="tablist" aria-label="Categorías">
          <button type="button" role="tab" [attr.aria-selected]="active() === 'all'" (click)="active.set('all')">
            Todo
          </button>
          @for (c of catalog.categories(); track c.id) {
            <button type="button" role="tab" [attr.aria-selected]="active() === c.slug" (click)="active.set(c.slug)">
              {{ c.name }}
            </button>
          }
        </div>

        @if (catalog.loading()) {
          <div class="grid">
            @for (i of skeleton; track i) {
              <div class="skeleton"></div>
            }
          </div>
        } @else if (catalog.error()) {
          <div class="empty card">
            <p>{{ catalog.error() }}</p>
            <button type="button" class="btn btn-red btn-sm" (click)="catalog.load(true)">Reintentar</button>
          </div>
        } @else if (grouped()) {
          @for (c of visibleCategories(); track c.id) {
            <div class="group">
              <h3 class="group-title">{{ c.name }} <span>{{ c.products.length }}</span></h3>
              <div class="grid">
                @for (p of c.items; track p.id) {
                  <app-product-card [item]="p" [currency]="catalog.currency()" />
                }
              </div>
            </div>
          }
        } @else {
          @if (filtered().length) {
            <div class="grid">
              @for (p of filtered(); track p.id) {
                <app-product-card [item]="p" [currency]="catalog.currency()" />
              }
            </div>
          } @else {
            <div class="empty card">
              <p>No encontramos productos con “{{ query() }}”.</p>
              <button type="button" class="btn btn-ghost btn-sm" (click)="reset()">Ver todo el catálogo</button>
            </div>
          }
        }

        @if (dev && catalog.catalog(); as cat) {
          <p class="dev-source">
            [dev] Fuente del catálogo: <b>{{ cat.source }}</b> · leído {{ cat.fetchedAt }} ·
            imágenes: {{ withImage() }}/{{ catalog.items().length }} productos ·
            <a href="/api/catalog/imagenes" target="_blank" rel="noopener">ver reporte de imágenes</a>
          </p>
        }
      </div>
    </section>
  `,
  styles: `
    .catalog {
      background:
        radial-gradient(80% 50% at 85% 0%, rgba(160, 18, 24, 0.14), transparent 70%),
        var(--ink-900);
    }
    .search {
      display: flex;
      align-items: center;
      gap: 10px;
      width: min(100%, 340px);
      height: 48px;
      padding: 0 16px;
      border: 1px solid var(--line-strong);
      border-radius: 999px;
      background: var(--ink-950);
      color: var(--muted);
    }
    .search:focus-within {
      border-color: var(--copper);
    }
    .search input {
      flex: 1;
      min-width: 0;
      border: 0;
      background: transparent;
      outline: none;
      color: var(--cream);
    }
    .tabs {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 6px;
      margin-bottom: 28px;
      scrollbar-width: none;
    }
    .tabs button {
      flex: none;
      padding: 10px 18px;
      border-radius: 999px;
      border: 1px solid var(--line-strong);
      background: transparent;
      cursor: pointer;
      font-weight: 500;
      color: var(--muted);
      transition: all 0.15s;
    }
    .tabs button:hover {
      color: var(--cream);
    }
    .tabs button[aria-selected='true'] {
      background: var(--cream);
      border-color: var(--cream);
      color: var(--ink-900);
    }
    .group + .group {
      margin-top: 48px;
    }
    .group-title {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0 0 18px;
      font-family: var(--font-display);
      font-weight: 400;
      font-size: 1.6rem;
      text-transform: uppercase;
      letter-spacing: 0.02em;
    }
    .group-title::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--line);
    }
    .group-title span {
      font-family: var(--font-body);
      font-size: 0.8rem;
      color: var(--muted);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
      gap: 18px;
    }
    @media (max-width: 520px) {
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
    }
    .skeleton {
      aspect-ratio: 3 / 4;
      border-radius: var(--radius);
      background: linear-gradient(100deg, var(--ink-850) 30%, var(--ink-800) 50%, var(--ink-850) 70%);
      background-size: 300% 100%;
      animation: shimmer 1.4s infinite linear;
    }
    @keyframes shimmer {
      to {
        background-position: -150% 0;
      }
    }
    .empty {
      display: grid;
      justify-items: center;
      gap: 12px;
      padding: 40px 20px;
      text-align: center;
    }
    .empty p {
      margin: 0;
      color: var(--muted);
    }
    .dev-source {
      margin: 32px 0 0;
      font-size: 0.75rem;
      color: var(--muted);
      opacity: 0.7;
    }
  `,
})
export class CatalogSectionComponent {
  protected readonly catalog = inject(CatalogService);
  protected readonly dev = isDevMode();
  protected readonly skeleton = [1, 2, 3, 4];

  protected readonly withImage = computed(() => this.catalog.items().filter((i) => i.image).length);

  protected readonly query = signal('');
  protected readonly active = signal<string>('all');

  /** Agrupado por categoría solo cuando se ve "Todo" sin búsqueda. */
  protected readonly grouped = computed(() => this.active() === 'all' && !this.query().trim());

  protected readonly visibleCategories = computed(() =>
    this.catalog.categories().map((c) => ({
      ...c,
      items: c.products.map<CatalogItem>((p) => ({ ...p, categoryId: c.id, categoryName: c.name })),
    })),
  );

  protected readonly filtered = computed(() => {
    const q = normalize(this.query().trim());
    const slug = this.active();
    const cats = this.catalog.categories();
    const allowed = slug === 'all' ? null : cats.find((c) => c.slug === slug)?.id;
    return this.catalog
      .items()
      .filter((i) => !allowed || i.categoryId === allowed)
      .filter((i) => !q || normalize(`${i.name} ${i.cut ?? ''} ${i.categoryName}`).includes(q));
  });

  protected reset(): void {
    this.query.set('');
    this.active.set('all');
  }
}
