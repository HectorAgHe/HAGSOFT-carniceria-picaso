import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { from, map } from 'rxjs';
import { getCatalog, getStoreInfo } from './catalog-source';

/**
 * Solo en el render del servidor: responde `/api/catalog` y `/api/store` llamando
 * directo a las funciones del servidor, sin hacer una petición HTTP a sí mismo.
 * Evita depender de la URL con la que entró el cliente (IP, HTTPS con
 * certificado autofirmado, proxy, etc.) y ahorra un viaje de red.
 */
const HANDLERS: Record<string, () => Promise<unknown>> = {
  '/api/catalog': getCatalog,
  '/api/store': getStoreInfo,
};

export const ssrApiInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method !== 'GET') return next(req);
  const path = new URL(req.url, 'http://ssr.local').pathname;
  const handler = HANDLERS[path];
  if (!handler) return next(req);
  return from(handler()).pipe(map((body) => new HttpResponse({ status: 200, body, url: req.url })));
};
