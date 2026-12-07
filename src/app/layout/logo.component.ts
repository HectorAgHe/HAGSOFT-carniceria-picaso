import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { CatalogService } from '../core/services/catalog.service';

/** Logotipo oficial (óvalo). `height` en px; el ancho se ajusta solo (proporción ≈ 1.67:1). */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <img
      src="assets/logos/logo-carniceria-400.webp"
      [alt]="catalog.store().name"
      [style.height.px]="fluid() ? null : height()"
      [class.fluid]="fluid()"
      [class.flat]="flat()"
      [attr.width]="width()"
      [attr.height]="height()"
      [attr.fetchpriority]="priority() ? 'high' : null"
      decoding="async"
    />
  `,
  styles: `
    :host {
      display: inline-flex;
    }
    img {
      width: auto;
      max-width: 100%;
      filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.35));
    }
    img.flat {
      filter: none;
    }
    img.fluid {
      width: 100%;
      height: auto;
      filter: drop-shadow(0 18px 30px rgba(0, 0, 0, 0.55));
    }
  `,
})
export class LogoComponent {
  protected readonly catalog = inject(CatalogService);
  readonly height = input(48);
  readonly priority = input(false);
  /** Ocupa el ancho del contenedor (alto automático). */
  readonly fluid = input(false);
  /** Sin sombra (p. ej. en el ticket blanco). */
  readonly flat = input(false);
  protected width(): number {
    return Math.round(this.height() * (884 / 529));
  }
}
