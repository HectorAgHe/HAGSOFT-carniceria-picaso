import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type Tone = { base: string; dark: string; fat: string };

const TONES: Tone[] = [
  { base: '#b3262c', dark: '#6e1116', fat: '#f3dcd2' }, // res
  { base: '#e07a76', dark: '#a8423f', fat: '#fbe9e2' }, // cerdo
  { base: '#f0b48e', dark: '#c47a52', fat: '#fff1e4' }, // pollo
  { base: '#9b3a2a', dark: '#5a1d12', fat: '#efd4c4' }, // otros / embutidos
];

/**
 * Ilustración genérica de un corte, usada cuando el producto no tiene imagen.
 * Se elige el tono por palabra clave de la categoría.
 */
@Component({
  selector: 'app-meat-art',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 200 150" aria-hidden="true">
      <ellipse cx="100" cy="128" rx="74" ry="10" fill="rgba(0,0,0,.35)" />
      <path
        [attr.d]="shape()"
        [attr.fill]="tone().base"
        [attr.stroke]="tone().fat"
        stroke-width="7"
        stroke-linejoin="round"
      />
      <g [attr.stroke]="tone().fat" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".75">
        <path d="M62 70 C80 60 92 82 112 72 S140 60 148 74" />
        <path d="M70 92 C86 86 98 100 118 94" />
        <path d="M96 52 C104 60 102 70 110 76" />
        <path d="M128 92 C134 98 132 104 140 106" />
      </g>
      <path [attr.d]="shape()" fill="none" [attr.stroke]="tone().dark" stroke-width="1.5" opacity=".6" />
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }
    svg {
      width: 100%;
      height: 100%;
    }
  `,
})
export class MeatArtComponent {
  readonly category = input('');
  readonly seed = input('');

  protected readonly tone = computed<Tone>(() => {
    const c = this.category().toLowerCase();
    if (c.includes('res')) return TONES[0];
    if (c.includes('cerdo')) return TONES[1];
    if (c.includes('pollo') || c.includes('ave')) return TONES[2];
    return TONES[3];
  });

  protected readonly shape = computed(() => {
    // Variación ligera de forma según el id para que no todas las tarjetas se vean iguales.
    const s = [...this.seed()].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 3;
    const shapes = [
      'M44 78 C40 46 76 30 110 34 C150 38 168 58 162 86 C156 112 120 122 88 116 C60 111 47 100 44 78 Z',
      'M38 84 C34 58 58 36 96 36 C128 36 166 46 164 76 C162 104 136 120 100 118 C66 116 42 108 38 84 Z',
      'M50 70 C54 44 88 30 120 38 C152 46 170 72 156 96 C142 118 104 122 76 112 C54 104 46 90 50 70 Z',
    ];
    return shapes[s];
  });
}
