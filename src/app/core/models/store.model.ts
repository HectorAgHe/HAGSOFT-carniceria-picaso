export interface StoreHours {
  /** p. ej. "Lunes a sábado" */
  days: string;
  /** p. ej. "8:00 – 18:00" */
  time: string;
}

export interface StoreInfo {
  name: string;
  shortName: string;
  /** Título grande del hero. */
  heroTitle?: string;
  tagline?: string;
  /**
   * Número de WhatsApp en formato internacional, solo dígitos (p. ej. 52155XXXXXXXX).
   * Si está vacío, el botón abre WhatsApp para que el cliente elija a quién enviar.
   */
  whatsapp: string;
  phoneDisplay?: string;
  address?: string;
  mapsUrl?: string;
  hours: StoreHours[];
  delivery: {
    pickup: boolean;
    homeDelivery: boolean;
  };
  /** Nota que se agrega al pedido y al resumen (p. ej. sobre el peso variable). */
  orderNote?: string;
}

export const EMPTY_STORE: StoreInfo = {
  name: 'Carnicería',
  shortName: 'Carnicería',
  whatsapp: '',
  hours: [],
  delivery: { pickup: true, homeDelivery: false },
};
