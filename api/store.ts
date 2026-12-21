import { getStoreInfo } from '../src/server/catalog-source';
import { respond } from './_respond';

/** GET /api/store en Vercel (equivale a la ruta de src/server.ts). */
export function GET() {
  return respond('api/store', getStoreInfo, 'No se pudo cargar la información de la tienda');
}
