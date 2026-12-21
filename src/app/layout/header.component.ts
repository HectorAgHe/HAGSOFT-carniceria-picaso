import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/services/cart.service';
import { CatalogService } from '../core/services/catalog.service';
import { IconComponent } from '../shared/icon.component';
import { MoneyPipe } from '../shared/pipes';
import { LogoComponent } from './logo.component';

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, LogoComponent, MoneyPipe],
  template: `
    <header class="bar">
      <div class="container inner">
        <a routerLink="/" class="brand" (click)="menu.set(false)">
          <app-logo [height]="52" [priority]="true" />
        </a>

        <nav class="nav" [class.open]="menu()" aria-label="Principal">
          <a routerLink="/" fragment="catalogo" (click)="menu.set(false)">Catálogo</a>
          @if (catalog.promos().length) {
            <a routerLink="/" fragment="ofertas" (click)="menu.set(false)">Ofertas</a>
          }
          <a routerLink="/" fragment="como-pedir" (click)="menu.set(false)">Cómo pedir</a>
          <a routerLink="/" fragment="contacto" (click)="menu.set(false)">Contacto</a>
        </nav>

        <div class="actions">
          <button type="button" class="cart-btn" (click)="cart.open()" [attr.aria-label]="'Ver pedido, ' + cart.count() + ' productos'">
            <app-icon name="cart" />
            <span class="cart-total">{{ cart.total() | money: catalog.currency() }}</span>
            @if (cart.count() > 0) {
              <span class="count">{{ cart.count() }}</span>
            }
          </button>
          <button type="button" class="icon-btn menu-btn" (click)="menu.update((v) => !v)" aria-label="Menú" [attr.aria-expanded]="menu()">
            <app-icon [name]="menu() ? 'close' : 'list'" />
          </button>
        </div>
      </div>
    </header>
  `,
  styles: `
    .bar {
      position: sticky;
      top: 0;
      z-index: 40;
      height: var(--header-h);
      background: rgba(21, 18, 17, 0.82);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--line);
    }
    .inner {
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      text-decoration: none;
    }
    .brand-text {
      display: grid;
      line-height: 1;
    }
    .brand-text strong {
      font-family: var(--font-display);
      font-weight: 400;
      font-size: 1.5rem;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .brand-text small {
      font-size: 0.7rem;
      letter-spacing: 0.3em;
      text-transform: uppercase;
      color: var(--copper);
      margin-top: 4px;
    }
    .nav {
      display: flex;
      gap: 4px;
      padding: 5px;
      border: 1px solid var(--line);
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.03);
    }
    .nav a {
      padding: 8px 16px;
      border-radius: 999px;
      text-decoration: none;
      font-size: 0.92rem;
      color: var(--muted);
      transition: color 0.15s, background 0.15s;
    }
    .nav a:hover {
      color: var(--cream);
      background: rgba(255, 255, 255, 0.06);
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    /*
     * Botón rectangular con esquinas biseladas (cortadas a 45°).
     * El bisel se dibuja en ::before con clip-path para no recortar el contador,
     * que sobresale de la esquina.
     */
    .cart-btn {
      --bevel: 9px;
      --cart-bg: var(--red-600);
      position: relative;
      isolation: isolate;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      height: 44px;
      padding: 0 18px 0 14px;
      border: 0;
      background: none;
      color: #fff;
      font-weight: 600;
      cursor: pointer;
    }
    .cart-btn::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0) 45%, rgba(0, 0, 0, 0.18)),
        var(--cart-bg);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.25),
        inset 0 -2px 0 rgba(0, 0, 0, 0.25);
      clip-path: polygon(
        var(--bevel) 0,
        calc(100% - var(--bevel)) 0,
        100% var(--bevel),
        100% calc(100% - var(--bevel)),
        calc(100% - var(--bevel)) 100%,
        var(--bevel) 100%,
        0 calc(100% - var(--bevel)),
        0 var(--bevel)
      );
      transition: background-color 0.15s;
    }
    .cart-btn:hover {
      --cart-bg: var(--red-500);
    }
    .cart-btn:focus-visible {
      outline: 2px solid var(--copper-2);
      outline-offset: 3px;
    }
    .cart-total {
      font-variant-numeric: tabular-nums;
    }
    .count {
      position: absolute;
      top: -6px;
      right: -6px;
      min-width: 22px;
      height: 22px;
      padding: 0 6px;
      display: grid;
      place-items: center;
      border-radius: 999px;
      background: var(--cream);
      color: var(--red-700);
      font-size: 0.75rem;
      font-weight: 800;
    }
    .menu-btn {
      display: none;
    }
    @media (max-width: 820px) {
      .menu-btn {
        display: inline-grid;
      }
      .nav {
        position: absolute;
        top: calc(var(--header-h) - 1px);
        left: 0;
        right: 0;
        flex-direction: column;
        gap: 0;
        padding: 8px 16px 16px;
        border-radius: 0;
        border: 0;
        border-bottom: 1px solid var(--line);
        background: var(--ink-900);
        display: none;
      }
      .nav.open {
        display: flex;
      }
      .nav a {
        padding: 14px 8px;
        border-radius: 8px;
        font-size: 1.05rem;
      }
    }
    @media (max-width: 480px) {
      .cart-total {
        display: none;
      }
      .cart-btn {
        padding: 0 14px;
      }
      .brand-text strong {
        font-size: 1.3rem;
      }
    }
  `,
})
export class HeaderComponent {
  protected readonly cart = inject(CartService);
  protected readonly catalog = inject(CatalogService);
  protected readonly menu = signal(false);
}
