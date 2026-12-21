import { getCatalog } from '../src/server/catalog-source';
import { respond } from './_respond';

/** GET /api/catalog en Vercel (equivale a la ruta de src/server.ts). */
export function GET() {
  return respond('api/catalog', getCatalog, 'No se pudo cargar el catálogo');
}
