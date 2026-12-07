import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { CartDrawerComponent } from './cart/cart-drawer.component';
import { CartService } from './core/services/cart.service';
import { CatalogService } from './core/services/catalog.service';
import { FooterComponent } from './layout/footer.component';
import { HeaderComponent } from './layout/header.component';
import { IconComponent } from './shared/icon.component';
import { MoneyPipe } from './shared/pipes';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, HeaderComponent, FooterComponent, CartDrawerComponent, IconComponent, MoneyPipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly cart = inject(CartService);
  protected readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** Barra inferior de pedido en móvil (no se muestra en la página de pedido). */
  protected readonly showMobileBar = computed(
    () => this.cart.count() > 0 && !this.url().startsWith('/pedido'),
  );

  constructor() {
    this.catalog.load();
  }
}
