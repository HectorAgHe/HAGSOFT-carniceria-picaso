import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CatalogService } from '../core/services/catalog.service';
import { IconComponent } from '../shared/icon.component';
import { LogoComponent } from './logo.component';

@Component({
  selector: 'app-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, LogoComponent],
  template: `
    @let s = catalog.store();
    <footer id="contacto" class="footer">
      <div class="container grid">
        <div class="brand">
          <app-logo [height]="84" />
          <div>
            <p class="name display">{{ s.name }}</p>
            @if (s.tagline) {
              <p class="muted">{{ s.tagline }}</p>
            }
          </div>
        </div>

        <ul class="info">
          @if (s.address) {
            <li>
              <app-icon name="pin" />
              @if (s.mapsUrl) {
                <a [href]="s.mapsUrl" target="_blank" rel="noopener">{{ s.address }}</a>
              } @else {
                <span>{{ s.address }}</span>
              }
            </li>
          }
          @if (s.phoneDisplay) {
            <li><app-icon name="phone" /><span>{{ s.phoneDisplay }}</span></li>
          }
          @for (h of s.hours; track h.days) {
            <li><app-icon name="clock" /><span><b>{{ h.days }}</b> {{ h.time }}</span></li>
          }
        </ul>

        @if (waLink()) {
          <a class="btn btn-wa" [href]="waLink()" target="_blank" rel="noopener">
            <app-icon name="whatsapp" /> Escríbenos
          </a>
        }
      </div>
      <div class="container legal">
        <span>© {{ year }} {{ s.name }}</span>
      </div>
    </footer>
  `,
  styles: `
    .footer {
      background: var(--ink-950);
      border-top: 1px solid var(--line);
      padding: 56px 0 24px;
    }
    .grid {
      display: grid;
      grid-template-columns: 1.3fr 1fr auto;
      gap: 32px;
      align-items: start;
    }
    .brand {
      display: flex;
      gap: 18px;
      align-items: center;
    }
    .name {
      font-size: 1.8rem;
    }
    .brand p {
      margin: 0;
    }
    .info {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      gap: 12px;
      color: var(--muted);
      --icon-size: 18px;
    }
    .info li {
      display: flex;
      gap: 10px;
      align-items: flex-start;
    }
    .info app-icon {
      color: var(--copper);
      margin-top: 2px;
    }
    .legal {
      margin-top: 40px;
      padding-top: 18px;
      border-top: 1px solid var(--line);
      font-size: 0.8rem;
      color: var(--muted);
    }
    @media (max-width: 760px) {
      .grid {
        grid-template-columns: 1fr;
      }
      .footer {
        padding-bottom: 110px;
      }
    }
  `,
})
export class FooterComponent {
  protected readonly catalog = inject(CatalogService);
  protected readonly year = new Date().getFullYear();
  protected readonly waLink = computed(() => {
    const n = this.catalog.store().whatsapp.replace(/\D/g, '');
    return n ? `https://wa.me/${n}` : '';
  });
}
