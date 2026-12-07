import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * El catálogo cambia (JSON / Google Sheets), así que NO se prerenderiza en build:
 * - Inicio: render en servidor en cada petición (bueno para SEO y primera carga).
 * - Pedido: solo cliente (depende del carrito guardado en el navegador).
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Server },
  { path: 'pedido', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server },
];
