import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';
import { getCatalog, getImageReport, getStoreInfo } from './server/catalog-source';

const browserDistFolder = join(import.meta.dirname, '../browser');
// cut-images.ts lo usa para verificar fotos; no usa import.meta para poder correr también
// en las funciones de Vercel (api/), que se compilan como CommonJS.
process.env['BROWSER_DIR'] ??= browserDistFolder;

const app = express();
const angularApp = new AngularNodeAppEngine();

/**
 * API "mock": simula el backend real.
 * Hoy lee `data/*.json` (o un Google Sheet publicado como CSV, ver data/store.json → catalog).
 * Mañana se puede apuntar a un backend real sin tocar los componentes.
 */
app.get('/api/catalog', async (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json(await getCatalog());
  } catch (err) {
    console.error('[api/catalog]', err);
    res.status(500).json({ error: 'No se pudo cargar el catálogo' });
  }
});

/** Reporte de imágenes por corte (qué productos tienen foto y qué archivos faltan). */
app.get('/api/catalog/imagenes', async (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json(await getImageReport());
  } catch (err) {
    console.error('[api/catalog/imagenes]', err);
    res.status(500).json({ error: 'No se pudo generar el reporte' });
  }
});

app.get('/api/store', async (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json(await getStoreInfo());
  } catch (err) {
    console.error('[api/store]', err);
    res.status(500).json({ error: 'No se pudo cargar la información de la tienda' });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado' });
});

/**
 * Imágenes de productos/cortes leídas directo de public/img.
 * Así una foto nueva aparece sin reiniciar `ng serve` ni recompilar en producción
 * (el servidor de desarrollo solo conoce los archivos de public/ que existían al arrancar).
 */
app.use(
  '/img',
  express.static(join(process.env['PUBLIC_DIR'] || join(process.cwd(), 'public'), 'img'), {
    maxAge: '1d',
    index: false,
    redirect: false,
  }),
);

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
