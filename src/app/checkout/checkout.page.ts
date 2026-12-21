import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { CustomerInfo, DeliveryMode, Order } from '../core/models/order.model';
import { CartService } from '../core/services/cart.service';
import { CatalogService } from '../core/services/catalog.service';
import { OrderService } from '../core/services/order.service';
import { CartLinesComponent } from '../cart/cart-lines.component';
import { IconComponent } from '../shared/icon.component';
import { MoneyPipe } from '../shared/pipes';
import { OrderTicketComponent } from './order-ticket.component';

type Busy = 'image' | 'send' | null;
type SendMode = 'share' | 'paste' | 'download';

@Component({
  selector: 'app-checkout-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IconComponent,
    MoneyPipe,
    CartLinesComponent,
    OrderTicketComponent,
  ],
  templateUrl: './checkout.page.html',
  styleUrl: './checkout.page.css',
})
export class CheckoutPage {
  protected readonly cart = inject(CartService);
  protected readonly catalog = inject(CatalogService);
  private readonly orders = inject(OrderService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  private readonly ticket = viewChild(OrderTicketComponent);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    phone: ['', [Validators.pattern(/^[\d\s()+-]{10,20}$/)]],
    delivery: ['pickup' as DeliveryMode],
    address: ['', [Validators.maxLength(200)]],
    when: ['', [Validators.maxLength(80)]],
    notes: ['', [Validators.maxLength(300)]],
  });

  private readonly deliveryValue = toSignal(this.form.controls.delivery.valueChanges, {
    initialValue: this.form.controls.delivery.value,
  });
  protected readonly isDelivery = computed(() => this.deliveryValue() === 'delivery');

  /** Pedido generado (fija el folio). Mientras exista, se muestra la pantalla de envío. */
  protected readonly order = signal<Order | null>(null);
  protected readonly busy = signal<Busy>(null);
  protected readonly toast = signal<string | null>(null);
  protected readonly submitted = signal(false);
  /** Forma de enviar la imagen en este dispositivo (ver OrderService.imageSendMode). */
  protected readonly sendMode = signal<SendMode>('download');
  /** PNG del ticket generado por adelantado, para que el clic de envío sea inmediato. */
  protected readonly imageBlob = signal<Blob | null>(null);
  protected readonly imageFailed = signal(false);
  /** Instrucción que queda visible después de abrir WhatsApp en computadora. */
  protected readonly pasteHint = signal<SendMode | null>(null);

  protected readonly hasWhatsappNumber = computed(() => !!this.catalog.store().whatsapp.replace(/\D/g, ''));
  /** Celular/tableta: cambia las instrucciones de pegado (mantener presionado en vez de Ctrl+V). */
  protected readonly isTouch = signal(false);
  /** Ofrecer "Compartir imagen" como alternativa cuando el modo principal es pegar en el chat. */
  protected readonly canShareAlt = signal(false);
  /** El cliente ya descargó la imagen de este pedido (paso 1). */
  protected readonly downloaded = signal(false);

  constructor() {
    // Si la tienda solo ofrece una modalidad, se preselecciona.
    const d = this.catalog.store().delivery;
    if (!d.pickup && d.homeDelivery) this.form.controls.delivery.setValue('delivery');
    if (typeof window !== 'undefined') {
      this.sendMode.set(this.orders.imageSendMode());
      this.isTouch.set(this.orders.isTouch());
      this.canShareAlt.set(this.orders.canShareFiles());
    }

    // Al generar el pedido se renderiza el PNG en segundo plano.
    // Safari y los permisos de portapapeles exigen que share/copy ocurran justo en el clic,
    // así que la imagen debe estar lista antes de que el cliente presione "Enviar".
    effect(() => {
      const order = this.order();
      this.imageBlob.set(null);
      this.imageFailed.set(false);
      this.pasteHint.set(null);
      this.downloaded.set(false);
      if (order) void this.prerender(order.folio);
    });

    // La dirección solo es obligatoria para entrega a domicilio.
    effect(() => {
      const address = this.form.controls.address;
      address.setValidators(
        this.isDelivery()
          ? [Validators.required, Validators.pattern(/\S/), Validators.maxLength(200)]
          : [Validators.maxLength(200)],
      );
      address.updateValueAndValidity({ emitEvent: false });
    });
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.submitted());
  }

  /** Valida y genera el pedido. Devuelve null si falta información. */
  private prepare(): Order | null {
    this.submitted.set(true);
    if (this.form.invalid || this.cart.isEmpty()) {
      this.form.markAllAsTouched();
      this.scrollToFirstError();
      return null;
    }
    if (this.order()) return this.order();
    const v = this.form.getRawValue();
    const customer: CustomerInfo = {
      name: v.name,
      phone: v.phone.trim() || undefined,
      delivery: v.delivery,
      address: v.delivery === 'delivery' ? v.address.trim() : undefined,
      when: v.when.trim() || undefined,
      notes: v.notes.trim() || undefined,
    };
    const order = this.orders.buildOrder(customer);
    this.order.set(order);
    return order;
  }

  /** Paso 1 → paso 2: valida, fija el folio y muestra la vista previa del ticket. */
  protected continueToSend(): void {
    if (this.prepare()) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** Envío principal: la imagen del pedido. */
  protected async sendImage(): Promise<void> {
    const order = this.order();
    const blob = this.imageBlob();
    if (!order || !blob || this.busy()) return;
    const caption = this.orders.captionText(order);
    this.busy.set('send');
    try {
      switch (this.sendMode()) {
        case 'share':
          await this.orders.shareImage(blob, order);
          break;
        case 'paste':
          // Primero copiar (requiere que la página tenga el foco) y luego abrir el chat.
          await this.orders.copyImage(blob);
          // En celular, además, la imagen queda en la galería por si el cliente
          // no se salta el paso 1: el saludo le pide adjuntarla desde ahí.
          if (this.isTouch() && !this.downloaded()) this.saveImage(blob, order);
          this.orders.openWhatsapp(this.orders.whatsappUrl(order, caption));
          this.pasteHint.set('paste');
          break;
        case 'download':
          if (!this.downloaded()) this.saveImage(blob, order);
          this.orders.openWhatsapp(this.orders.whatsappUrl(order, caption));
          this.pasteHint.set('download');
          break;
      }
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return; // el cliente cerró el menú
      console.error(err);
      if (this.sendMode() === 'paste') {
        // Sin permiso de portapapeles: en celular se cambia al menú de compartir;
        // en computadora, a descargar + adjuntar.
        const fallback: SendMode = this.isTouch() && this.canShareAlt() ? 'share' : 'download';
        this.sendMode.set(fallback);
        this.flash(
          fallback === 'share'
            ? 'No se pudo copiar la imagen. Presiona de nuevo para compartirla.'
            : 'No se pudo copiar la imagen. Presiona de nuevo para descargarla y adjuntarla.',
        );
      } else {
        this.flash('No se pudo enviar la imagen. Usa “Enviar como texto”.');
      }
    } finally {
      this.busy.set(null);
    }
  }

  /** Alternativa en celular: menú de compartir (el cliente elige el chat). */
  protected async shareImage(): Promise<void> {
    const order = this.order();
    const blob = this.imageBlob();
    if (!order || !blob || this.busy()) return;
    this.busy.set('send');
    try {
      await this.orders.shareImage(blob, order);
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') {
        console.error(err);
        this.flash('No se pudo compartir la imagen. Usa “Descargar imagen”.');
      }
    } finally {
      this.busy.set(null);
    }
  }

  /** Respaldo: el pedido completo como texto en WhatsApp. */
  protected sendText(): void {
    const order = this.prepare();
    if (!order) return;
    this.orders.openWhatsapp(this.orders.whatsappUrl(order));
  }

  protected async downloadImage(): Promise<void> {
    const order = this.prepare();
    if (!order) return;
    await this.withTicket(async (el) => {
      this.busy.set('image');
      const blob = this.imageBlob() ?? (await this.orders.renderImage(el));
      this.saveImage(blob, order);
      this.flash('Imagen guardada. Ahora envíala por WhatsApp.');
    });
  }

  private saveImage(blob: Blob, order: Order): void {
    this.orders.downloadBlob(blob, this.orders.fileName(order));
    this.downloaded.set(true);
  }

  protected async copyText(): Promise<void> {
    const order = this.prepare();
    if (!order) return;
    try {
      await this.orders.copyText(order);
      this.flash('Texto del pedido copiado.');
    } catch {
      this.flash('No se pudo copiar. Mantén presionado el texto para copiarlo.');
    }
  }

  protected editOrder(): void {
    this.order.set(null);
  }

  protected finish(): void {
    this.cart.clear();
    this.order.set(null);
    this.form.reset();
    this.submitted.set(false);
    this.router.navigateByUrl('/');
  }

  private async withTicket(fn: (el: HTMLElement) => Promise<void>): Promise<void> {
    if (this.busy()) return;
    try {
      // Esperar a que el ticket esté en el DOM (aparece al generar el pedido).
      await new Promise((r) => setTimeout(r, 60));
      const el = this.ticket()?.host.nativeElement.querySelector<HTMLElement>('.ticket');
      if (!el) throw new Error('Ticket no disponible');
      await fn(el);
    } catch (err) {
      console.error(err);
      this.flash('No se pudo generar la imagen. Usa “Copiar texto” como alternativa.');
    } finally {
      this.busy.set(null);
    }
  }

  private async prerender(folio: string): Promise<void> {
    try {
      await new Promise((r) => setTimeout(r, 80)); // esperar a que el ticket esté en el DOM
      const el = this.ticket()?.host.nativeElement.querySelector<HTMLElement>('.ticket');
      if (!el) throw new Error('Ticket no disponible');
      const blob = await this.orders.renderImage(el);
      if (this.order()?.folio === folio) this.imageBlob.set(blob); // ignorar si el pedido cambió
    } catch (err) {
      console.error('[prerender]', err);
      if (this.order()?.folio === folio) this.imageFailed.set(true);
    }
  }

  private flash(msg: string): void {
    this.toast.set(msg);
    setTimeout(() => this.toast.set(null), 3500);
  }

  private scrollToFirstError(): void {
    setTimeout(() => {
      document.querySelector('.input.invalid')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }
}
