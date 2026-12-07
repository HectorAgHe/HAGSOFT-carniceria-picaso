import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  PLATFORM_ID,
  effect,
  inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { CartService } from '../core/services/cart.service';
import { CatalogService } from '../core/services/catalog.service';
import { IconComponent } from '../shared/icon.component';
import { MoneyPipe } from '../shared/pipes';
import { CartLinesComponent } from './cart-lines.component';

@Component({
  selector: 'app-cart-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, MoneyPipe, CartLinesComponent],
  host: { '(document:keydown.escape)': 'cart.close()' },
  template: `
    <div class="overlay" [class.open]="cart.drawerOpen()" (click)="cart.close()" aria-hidden="true"></div>
    <aside
      class="panel"
      [class.open]="cart.drawerOpen()"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-title"
      [attr.inert]="cart.drawerOpen() ? null : ''"
    >
      <header class="head">
        <h2 id="cart-title" class="display">Tu pedido</h2>
        <button type="button" class="icon-btn" (click)="cart.close()" aria-label="Cerrar">
          <app-icon name="close" />
        </button>
      </header>

      <div class="content">
        @if (cart.isEmpty() && !cart.unavailable().length) {
          <div class="empty">
            <app-icon name="cart" />
            <p>Tu pedido está vacío.</p>
            <button type="button" class="btn btn-ghost btn-sm" (click)="cart.close()">Ver catálogo</button>
          </div>
        } @else {
          <app-cart-lines [currency]="catalog.currency()" />
        }
      </div>

      @if (!cart.isEmpty()) {
        <footer class="foot">
          @if (cart.savings() > 0) {
            <div class="row save"><span>Ahorras</span><span>{{ cart.savings() | money: catalog.currency() }}</span></div>
          }
          <div class="row total"><span>Total estimado</span><span>{{ cart.total() | money: catalog.currency() }}</span></div>
          @if (catalog.store().orderNote) {
            <p class="note">{{ catalog.store().orderNote }}</p>
          }
          <button type="button" class="btn btn-red btn-block" (click)="checkout()">
            Continuar con el pedido <app-icon name="arrow" />
          </button>
        </footer>
      }
    </aside>
  `,
  styles: `
    .overlay {
      position: fixed;
      inset: 0;
      z-index: 60;
      background: rgba(0, 0, 0, 0.55);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.25s;
    }
    .overlay.open {
      opacity: 1;
      pointer-events: auto;
    }
    .panel {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      z-index: 61;
      width: min(440px, 100%);
      display: flex;
      flex-direction: column;
      background: var(--ink-900);
      border-left: 1px solid var(--line);
      box-shadow: var(--shadow);
      transform: translateX(100%);
      transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .panel.open {
      transform: translateX(0);
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 18px 20px;
      border-bottom: 1px solid var(--line);
    }
    .head h2 {
      font-size: 1.8rem;
    }
    .content {
      flex: 1;
      overflow-y: auto;
      padding: 0 20px 16px;
    }
    .empty {
      display: grid;
      justify-items: center;
      gap: 12px;
      padding: 64px 0;
      color: var(--muted);
      --icon-size: 40px;
    }
    .empty p {
      margin: 0;
    }
    .foot {
      display: grid;
      gap: 10px;
      padding: 16px 20px calc(16px + env(safe-area-inset-bottom));
      border-top: 1px solid var(--line);
      background: var(--ink-950);
    }
    .row {
      display: flex;
      justify-content: space-between;
      font-variant-numeric: tabular-nums;
    }
    .save {
      color: var(--ok);
      font-size: 0.92rem;
    }
    .total {
      font-size: 1.2rem;
      font-weight: 700;
    }
    .note {
      margin: 0;
      font-size: 0.8rem;
      color: var(--muted);
    }
  `,
})
export class CartDrawerComponent {
  protected readonly cart = inject(CartService);
  protected readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  constructor() {
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      effect(() => {
        this.document.body.style.overflow = this.cart.drawerOpen() ? 'hidden' : '';
      });
    }
  }

  protected checkout(): void {
    this.cart.close();
    this.router.navigateByUrl('/pedido');
  }
}
