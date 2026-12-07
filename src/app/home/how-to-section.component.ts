import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-how-to-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <section id="como-pedir" class="section how">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Fácil y rápido</span>
            <h2 class="section-title display">Cómo <span class="accent">pedir</span></h2>
          </div>
        </div>
        <ol class="steps">
          @for (s of steps; track s.title; let i = $index) {
            <li class="step card">
              <span class="num display">0{{ i + 1 }}</span>
              <span class="ico"><app-icon [name]="s.icon" /></span>
              <h3>{{ s.title }}</h3>
              <p>{{ s.text }}</p>
            </li>
          }
        </ol>
      </div>
    </section>
  `,
  styles: `
    .how {
      background: var(--ink-950);
    }
    .steps {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 18px;
      counter-reset: step;
    }
    .step {
      position: relative;
      padding: 26px 22px 24px;
      overflow: hidden;
    }
    .num {
      position: absolute;
      right: 14px;
      top: 6px;
      font-size: 4.2rem;
      color: rgba(210, 154, 109, 0.12);
    }
    .ico {
      display: inline-grid;
      place-items: center;
      width: 52px;
      height: 52px;
      border-radius: 14px;
      background: rgba(193, 18, 31, 0.16);
      color: #ff8a8a;
      --icon-size: 26px;
    }
    h3 {
      margin: 18px 0 6px;
      font-size: 1.1rem;
    }
    p {
      margin: 0;
      color: var(--muted);
      font-size: 0.95rem;
    }
  `,
})
export class HowToSectionComponent {
  protected readonly steps = [
    { icon: 'cart', title: 'Arma tu pedido', text: 'Elige tus cortes y la cantidad en kilos o piezas. Puedes agregar indicaciones de corte.' },
    { icon: 'list', title: 'Completa tus datos', text: 'Tu nombre, si recoges o es a domicilio, y para cuándo lo quieres.' },
    { icon: 'whatsapp', title: 'Envíalo por WhatsApp', text: 'Revisas tu pedido como imagen y lo mandas al chat de la carnicería.' },
    { icon: 'image', title: '¿Algo falló?', text: 'Envíalo como texto, descarga la imagen o copia el pedido y mándalo por el medio que prefieras.' },
  ];
}
