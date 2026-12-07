import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Carnicería Picazo · Cortes frescos y pedidos por WhatsApp',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'pedido',
    title: 'Tu pedido · Carnicería Picazo',
    loadComponent: () => import('./checkout/checkout.page').then((m) => m.CheckoutPage),
  },
  { path: '**', redirectTo: '' },
];
