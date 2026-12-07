import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CatalogSectionComponent } from './catalog-section.component';
import { HeroComponent } from './hero.component';
import { HowToSectionComponent } from './how-to-section.component';
import { PromosSectionComponent } from './promos-section.component';

@Component({
  selector: 'app-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HeroComponent, PromosSectionComponent, CatalogSectionComponent, HowToSectionComponent],
  template: `
    <app-hero />
    <app-promos-section />
    <app-catalog-section />
    <app-how-to-section />
  `,
})
export class HomePage {}
