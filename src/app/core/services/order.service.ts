import { Injectable, inject } from '@angular/core';
import { CustomerInfo, Order } from '../models/order.model';
import { formatMoney, formatQty } from '../utils/format';
import { UNIT_LABEL } from '../models/catalog.model';
import { CartService } from './cart.service';
import { CatalogService } from './catalog.service';

const FOLIO_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0/O/1/I para dictarlo fácil

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly cart = inject(CartService);
  private readonly catalog = inject(CatalogService);

  buildOrder(customer: CustomerInfo): Order {
    const now = new Date();
    return {
      folio: this.newFolio(now),
      createdAt: now,
      currency: this.catalog.currency(),
      lines: this.cart.orderable(),
      total: this.cart.total(),
      savings: this.cart.savings(),
      customer: { ...customer, name: customer.name.trim() },
    };
  }

  /** Texto del pedido con formato de WhatsApp (*negritas*, _cursivas_). */
  toText(order: Order): string {
    const store = this.catalog.store();
    const money = (n: number) => formatMoney(n, order.currency);
    const c = order.customer;
    const out: string[] = [];

    out.push(`*Pedido ${order.folio}*`);
    out.push(store.name);
    out.push(this.formatDate(order.createdAt));
    out.push('');
    out.push(`*Cliente:* ${c.name}`);
    if (c.phone) out.push(`*Teléfono:* ${c.phone}`);
    out.push(`*Entrega:* ${c.delivery === 'delivery' ? 'A domicilio' : 'Recoger en tienda'}`);
    if (c.delivery === 'delivery' && c.address) out.push(`*Dirección:* ${c.address}`);
    if (c.when) out.push(`*Para cuándo:* ${c.when}`);
    out.push('');
    out.push('*Productos*');
    for (const l of order.lines) {
      out.push(`• ${formatQty(l.qty, l.unit)} ${l.name} — ${money(l.subtotal)}`);
      const promo =
        l.unitPrice < l.regularPrice
          ? ` (${l.promoLabel || 'oferta'}, antes ${money(l.regularPrice)})`
          : '';
      out.push(`   _${money(l.unitPrice)}/${UNIT_LABEL[l.unit].short}${promo}_`);
      if (l.note) out.push(`   Indicaciones: ${l.note}`);
    }
    out.push('');
    out.push(`*Total estimado: ${money(order.total)}*`);
    if (order.savings > 0) out.push(`Ahorras: ${money(order.savings)}`);
    if (c.notes) {
      out.push('');
      out.push(`*Notas:* ${c.notes}`);
    }
    if (store.orderNote) {
      out.push('');
      out.push(`_${store.orderNote}_`);
    }
    return out.join('\n');
  }

  /**
   * Saludo que acompaña a la imagen. Invita al cliente a adjuntar la imagen del pedido
   * (ya descargada en su galería y copiada al portapapeles). El folio permite a la
   * carnicería relacionar el mensaje con la imagen y buscarlo después en el chat.
   */
  captionText(order: Order): string {
    return [
      `¡Hola! 👋 Acabo de hacer un pedido en ${this.catalog.store().name}.`,
      `Folio: *${order.folio}*`,
      `Fecha: ${this.formatDate(order.createdAt)}`,
      'Te envío la imagen con el detalle 👇',
    ].join('\n');
  }

  /**
   * Enlace wa.me con texto prellenado (por defecto el pedido completo).
   * Sin número configurado, WhatsApp deja elegir el chat.
   */
  whatsappUrl(order: Order, text = this.toText(order)): string {
    const phone = this.whatsappPhone();
    text = encodeURIComponent(text);
    return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
  }

  /**
   * Número de WhatsApp de la tienda en formato internacional, solo dígitos.
   * wa.me exige la lada del país: un número mexicano de 10 dígitos se completa con 52.
   */
  whatsappPhone(): string {
    const digits = (this.catalog.store().whatsapp || '').replace(/\D/g, '');
    return digits.length === 10 ? `52${digits}` : digits;
  }

  fileName(order: Order): string {
    return `pedido-${order.folio}.png`;
  }

  /** Renderiza un elemento del DOM (el ticket) como PNG. Solo en navegador. */
  async renderImage(element: HTMLElement): Promise<Blob> {
    const { toBlob } = await import('html-to-image');
    // Esperar a que las fuentes estén listas para que el PNG no salga con tipografía de respaldo.
    await document.fonts?.ready;
    const blob = await toBlob(element, {
      pixelRatio: Math.min(3, Math.max(2, window.devicePixelRatio || 1)),
      backgroundColor: '#ffffff',
      cacheBust: true,
    });
    if (!blob) throw new Error('No se pudo generar la imagen');
    return blob;
  }

  downloadBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /** true si el navegador puede compartir archivos (la mayoría de los celulares). */
  canShareFiles(): boolean {
    try {
      const probe = new File([new Blob()], 'p.png', { type: 'image/png' });
      return typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [probe] });
    } catch {
      return false;
    }
  }

  async shareImage(blob: Blob, order: Order): Promise<void> {
    const file = new File([blob], this.fileName(order), { type: 'image/png' });
    await navigator.share({
      files: [file],
      title: `Pedido ${order.folio}`,
      text: this.captionText(order),
    });
  }

  /** true si se puede copiar una imagen al portapapeles (Chrome, Edge, Safari, Firefox reciente). */
  canCopyImage(): boolean {
    return typeof ClipboardItem !== 'undefined' && typeof navigator.clipboard?.write === 'function';
  }

  async copyImage(blob: Blob): Promise<void> {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
  }

  /** Abre WhatsApp en otra pestaña (o en la misma si el navegador bloquea ventanas). */
  openWhatsapp(url: string): void {
    const win = window.open(url, '_blank');
    if (win) win.opener = null;
    else window.location.href = url;
  }

  /** true en celulares y tabletas (pantalla táctil como puntero principal). */
  isTouch(): boolean {
    return window.matchMedia?.('(pointer: coarse)').matches ?? false;
  }

  /**
   * Cómo enviar la imagen en este dispositivo:
   * - paste: copiar al portapapeles + abrir el chat de la tienda (wa.me con su número)
   *   → el cliente pega la imagen. Es el modo preferido porque el chat ya va elegido.
   * - share: menú nativo de compartir → el cliente elige WhatsApp y el chat.
   *   Se usa en celular cuando no hay número configurado o no se puede copiar.
   * - download: descargar el PNG + abrir el chat → el cliente adjunta el archivo.
   */
  imageSendMode(): 'share' | 'paste' | 'download' {
    const touch = this.isTouch();
    const canCopy = this.canCopyImage();
    if (touch) {
      if (this.whatsappPhone() && canCopy) return 'paste';
      if (this.canShareFiles()) return 'share';
    }
    if (canCopy) return 'paste';
    return 'download';
  }

  async copyText(order: Order): Promise<void> {
    await navigator.clipboard.writeText(this.toText(order));
  }

  private newFolio(d: Date): string {
    const ymd =
      String(d.getFullYear()).slice(2) +
      String(d.getMonth() + 1).padStart(2, '0') +
      String(d.getDate()).padStart(2, '0');
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    const rand = Array.from(bytes, (b) => FOLIO_ALPHABET[b % FOLIO_ALPHABET.length]).join('');
    return `PIC-${ymd}-${rand}`;
  }

  formatDate(d: Date): string {
    return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
  }
}
