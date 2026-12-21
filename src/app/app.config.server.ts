import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { ssrApiInterceptor } from '../server/ssr-api.interceptor';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    // En el servidor, /api/* se resuelve en memoria (ver ssr-api.interceptor.ts).
    provideHttpClient(withFetch(), withInterceptors([ssrApiInterceptor])),
  ]
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
