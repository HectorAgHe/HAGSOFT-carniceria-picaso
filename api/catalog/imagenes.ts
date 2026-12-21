import { getImageReport } from '../../src/server/catalog-source';
import { respond } from '../_respond';

/** GET /api/catalog/imagenes en Vercel (equivale a la ruta de src/server.ts). */
export function GET() {
  return respond('api/catalog/imagenes', getImageReport, 'No se pudo generar el reporte');
}
