import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Catalog } from '../app/core/models/catalog.model';
import { applyCutImages } from './cut-images';

describe('applyCutImages', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cortes-'));
  const pub = join(dir, 'public');
  mkdirSync(join(pub, 'img/cortes/cerdo'), { recursive: true });
  mkdirSync(join(pub, 'img/cortes/res'), { recursive: true });
  writeFileSync(join(pub, 'img/cortes/cerdo/costilla.webp'), 'x');
  writeFileSync(join(pub, 'img/cortes/res/costilla.webp'), 'x');
  writeFileSync(
    join(dir, 'cortes.json'),
    JSON.stringify({
      categorias: { res: ['res'], cerdo: ['cerdo'] },
      cortes: [
        { key: 'costilla-res', categoria: 'res', imagen: 'res/costilla.webp', alias: ['costilla'] },
        { key: 'costilla-cerdo', categoria: 'cerdo', imagen: 'cerdo/costilla.webp', alias: ['costilla'] },
        { key: 'lomo-cerdo', categoria: 'cerdo', imagen: 'cerdo/lomo.webp', alias: ['lomo'] },
      ],
    }),
  );
  process.env['PUBLIC_DIR'] = pub;

  const catalog = (): Catalog => ({
    currency: 'MXN',
    categories: [
      {
        id: 'c1',
        name: 'Carne de cerdo',
        slug: 'carne-de-cerdo',
        products: [
          { id: 'a', name: 'Costilla cargada', unit: 'kg', price: 1, inStock: true },
          { id: 'b', name: 'Lomo entero', unit: 'kg', price: 1, inStock: true },
          { id: 'c', name: 'Otra cosa', unit: 'kg', price: 1, inStock: true, image: 'costilla-res' },
        ],
      },
    ],
  });

  it('asigna por categoría, respeta la clave manual y no usa archivos inexistentes', async () => {
    const { catalog: out, report } = await applyCutImages(catalog(), dir);
    const [a, b, c] = out.categories[0].products;
    expect(a.image).toBe('/img/cortes/cerdo/costilla.webp');
    expect(a.imageSource).toBe('auto');
    expect(b.image).toBeUndefined();
    expect(report[1].status).toBe('falta-archivo');
    expect(c.image).toBe('/img/cortes/res/costilla.webp');
    expect(c.imageSource).toBe('manual');
  });
});
