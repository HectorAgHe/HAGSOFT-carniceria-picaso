import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../core/services/catalog.service';
import { LogoComponent } from '../layout/logo.component';
import { IconComponent } from '../shared/icon.component';

/**
 * Hero con fotografía de fondo:
 * - Escritorio / horizontal: img-hero-1 (cortes a los lados, centro libre para el texto).
 * - Celular / vertical: img-hero-2-movil (imagen vertical, cortes alrededor y centro libre).
 */
@Component({
  selector: 'app-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, LogoComponent],
  template: `
    <section class="hero">
      <picture class="bg" aria-hidden="true">
        <source media="(orientation: portrait) and (max-width: 900px)" srcset="assets/hero/img-hero-2-movil.webp" type="image/webp" />
        <source media="(orientation: portrait) and (max-width: 900px)" srcset="assets/hero/img-hero-2-movil.jpg" />
        <source srcset="assets/hero/img-hero-1.webp" type="image/webp" />
        <img src="assets/hero/img-hero-1.jpg" alt="" fetchpriority="high" decoding="async" />
      </picture>
      <div class="shade" aria-hidden="true"></div>

      <div class="container stage">
        <h1 class="sr-only">{{ catalog.store().name }}</h1>
        <app-logo class="logo" [height]="228" [fluid]="true" [priority]="true" />

        <p class="title display">{{ catalog.store().heroTitle || 'Cortes frescos para tu mesa' }}</p>
        @if (catalog.store().tagline) {
          <p class="tagline">{{ catalog.store().tagline }}</p>
        }

        <div class="ctas">
          <a class="btn btn-red" routerLink="/" fragment="catalogo">
            Ver catálogo <app-icon name="arrow" />
          </a>
          <a class="btn btn-ghost light" routerLink="/" fragment="como-pedir">¿Cómo pedir?</a>
        </div>

        <ul class="chips" aria-label="Formas de pedido">
          <li><app-icon name="whatsapp" /> Pedido por WhatsApp</li>
          @if (catalog.store().delivery.pickup) {
            <li><app-icon name="store" /> Recoge en tienda</li>
          }
          @if (catalog.store().delivery.homeDelivery) {
            <li><app-icon name="truck" /> Entrega a domicilio</li>
          }
        </ul>
      </div>
    </section>
  `,
  styles: `
    .hero {
      position: relative;
      overflow: hidden;
      isolation: isolate;
      background: var(--red-900);
      min-height: min(820px, calc(100svh - var(--header-h)));
      display: grid;
      align-items: center;
    }
    .bg,
    .bg img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: -2;
    }
    .bg img {
      object-fit: cover;
      object-position: center;
    }
    /* Viñeta: oscurece el centro lo justo para leer el texto sin tapar los cortes de los lados */
    .shade {
      position: absolute;
      inset: 0;
      z-index: -1;
      background:
        radial-gradient(55% 60% at 50% 50%, rgba(40, 2, 6, 0.55), rgba(40, 2, 6, 0.15) 70%, transparent),
        linear-gradient(180deg, rgba(14, 12, 11, 0.25), transparent 25%, transparent 75%, rgba(21, 18, 17, 0.9));
    }
    .stage {
      display: grid;
      justify-items: center;
      text-align: center;
      padding-block: clamp(40px, 7vw, 88px);
    }
    .logo {
      width: min(380px, 72vw);
      justify-content: center;
      animation: rise 0.7s ease-out both;
    }
    .title {
      margin-top: 22px;
      font-size: clamp(2.3rem, 6.4vw, 4.6rem);
      color: #fff;
      max-width: 14ch;
      text-shadow: 0 6px 28px rgba(0, 0, 0, 0.55);
      animation: rise 0.7s 0.1s ease-out both;
    }
    .tagline {
      margin: 12px 0 0;
      font-size: clamp(1.02rem, 2.2vw, 1.22rem);
      color: rgba(255, 255, 255, 0.92);
      text-shadow: 0 2px 12px rgba(0, 0, 0, 0.6);
      animation: rise 0.7s 0.18s ease-out both;
    }
    .ctas {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
      margin-top: 26px;
      animation: rise 0.7s 0.26s ease-out both;
    }
    .btn-ghost.light {
      border-color: rgba(255, 255, 255, 0.55);
      --fg: #fff;
      background: rgba(20, 4, 6, 0.25);
      backdrop-filter: blur(6px);
    }
    .btn-ghost.light:hover {
      --bg: rgba(255, 255, 255, 0.14);
      --fg: #fff;
    }
    .chips {
      list-style: none;
      margin: 28px 0 0;
      padding: 0;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
    }
    .chips li {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      border-radius: 999px;
      background: rgba(20, 4, 6, 0.45);
      border: 1px solid rgba(255, 255, 255, 0.22);
      backdrop-filter: blur(8px);
      font-size: 0.88rem;
      font-weight: 500;
      --icon-size: 18px;
    }
    @keyframes rise {
      from {
        opacity: 0;
        transform: translateY(14px);
      }
    }
    @media (orientation: portrait) and (max-width: 900px) {
      .hero {
        min-height: calc(100svh - var(--header-h));
      }
      .shade {
        background:
          radial-gradient(80% 45% at 50% 50%, rgba(30, 6, 6, 0.6), rgba(30, 6, 6, 0.25) 75%, transparent),
          linear-gradient(180deg, transparent 80%, rgba(21, 18, 17, 0.9));
      }
    }
  `,
})
export class HeroComponent {
  protected readonly catalog = inject(CatalogService);
}
