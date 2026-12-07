// Genera data/plantilla-google-sheets.csv a partir de data/catalog.json.
// Importa ese CSV en Google Sheets (Archivo → Importar) para arrancar el catálogo del dueño.
// Uso: npm run catalog:csv
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dataDir = join(process.cwd(), 'data');
const catalog = JSON.parse(readFileSync(join(dataDir, 'catalog.json'), 'utf8'));

const header = [
  'categoria',
  'id',
  'nombre',
  'corte',
  'unidad',
  'precio',
  'disponible',
  'precio_promo',
  'etiqueta_promo',
  'promo_hasta',
  'descripcion',
  'imagen',
  'incremento',
  'minimo',
];

const esc = (v) => {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const rows = [header];
for (const cat of catalog.categories) {
  for (const p of cat.products) {
    rows.push([
      cat.name,
      p.id,
      p.name,
      p.cut,
      p.unit,
      p.price,
      p.inStock === false ? 'no' : 'si',
      p.promo?.price,
      p.promo?.label,
      p.promo?.endsAt,
      p.description,
      p.image,
      p.step,
      p.minQty,
    ]);
  }
}

const out = join(dataDir, 'plantilla-google-sheets.csv');
writeFileSync(out, '﻿' + rows.map((r) => r.map(esc).join(',')).join('\n') + '\n', 'utf8');
console.log(`OK → ${out} (${rows.length - 1} productos)`);
