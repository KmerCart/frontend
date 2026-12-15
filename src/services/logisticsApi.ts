import api from './api';

export interface PickupPoint {
  id: string;
  code?: string;
  name: string;
  landmark: string;
  address?: string;
  neighbourhood?: string;
  openingHours?: string;
  city: string;
}

export interface SellerQuote {
  vendorId: string;
  vendorName: string;
  originCity: string;
  weightGrams: number;
  itemCount?: number;
  feeXaf: number;
  expiresAt: string;
  serviceLevel?: string;
  estimatedDeliveryDate?: string;
}

export interface CartQuote {
  pickupPoint: PickupPoint;
  sellers: SellerQuote[];
  totalFee: number;
  currency: 'XAF';
}

export type ShipmentStatus =
  | 'quoted'
  | 'booked'
  | 'seller_ready'
  | 'assigned'
  | 'collected'
  | 'in_transit'
  | 'arrived'
  | 'ready_for_pickup'
  | 'delivered'
  | 'failed'
  | 'cancelled'
  | 'booking_failed';

export interface OrderShipment {
  fulfilmentId: string;
  vendorId: string;
  vendorName?: string;
  environment?: 'sandbox' | 'production';
  pickupPoint: PickupPoint;
  originCity?: string;
  feeXaf: number;
  serviceLevel?: string;
  shipmentId?: string;
  shipmentCode?: string;
  trackingNumber?: string;
  estimatedDeliveryDate?: string;
  status: ShipmentStatus;
  sequence?: number;
  events: { sequence?: number; type: string; occurredAt?: string; receivedAt: string }[];
  bookedAt?: string;
  sellerReadyAt?: string;
  lastEventAt?: string;
  lastError?: string;
  returnTrackingNumber?: string;
  returnStatus?: string;
  /** Only sent to the order's customer while the parcel is ready for pickup. */
  collectionCode?: string;
  collectionCodeExpiresAt?: string;
  live?: {
    status?: string;
    estimatedDeliveryDate?: string;
    timeline?: { sequence?: number; eventType?: string; status?: string; occurredAt?: string }[];
    error?: string;
  };
}

export interface OrderShipments {
  deliveryMethod: 'address' | 'pickup';
  mode: 'sandbox' | 'production';
  canBook: boolean;
  shipments: OrderShipment[];
}

export interface LogisticsConfig {
  enabled: boolean;
  mode: 'sandbox' | 'production' | null;
  cities: string[];
}

const str = (v: any) => (typeof v === 'string' ? v : '');
const isPoint = (p: any): p is PickupPoint =>
  p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.city === 'string';

const logisticsApi = {
  async getConfig(): Promise<LogisticsConfig> {
    const res = await api.get('/logistics/config');
    const mode = res.data?.mode;
    return {
      enabled: res.data?.enabled === true,
      mode: mode === 'sandbox' || mode === 'production' ? mode : null,
      cities: Array.isArray(res.data?.cities) ? res.data.cities.filter((c: any) => typeof c === 'string') : [],
    };
  },

  async getPickupPoints(city: string): Promise<PickupPoint[]> {
    const res = await api.get('/logistics/pickup-points', { params: { city } });
    return (Array.isArray(res.data) ? res.data : []).filter(isPoint).map((p: PickupPoint) => ({
      id: p.id,
      code: str(p.code),
      name: p.name,
      landmark: str(p.landmark),
      address: str(p.address),
      neighbourhood: str(p.neighbourhood),
      openingHours: str(p.openingHours),
      city: p.city,
    }));
  },

  async quote(city: string, pudoId: string): Promise<CartQuote> {
    const res = await api.post('/logistics/quote', { city, pudoId });
    const q = res.data;
    if (!q || !isPoint(q.pickupPoint) || !Number.isInteger(q.totalFee) || !Array.isArray(q.sellers)) {
      throw new Error('Invalid delivery quote');
    }
    return q;
  },

  async getOrderShipments(orderId: string, live = false): Promise<OrderShipments> {
    const res = await api.get(`/logistics/orders/${orderId}`, { params: live ? { live: 1 } : {} });
    return res.data;
  },

  /** Admin: book (or retry) the parcels of a confirmed order. */
  async bookOrder(orderId: string) {
    const res = await api.post(`/logistics/orders/${orderId}/book`);
    return res.data;
  },

  /** Seller: parcel packed and ready for collection. */
  async markReady(fulfilmentId: string, note?: string) {
    const res = await api.post(`/logistics/shipments/${encodeURIComponent(fulfilmentId)}/ready`, note ? { note } : {});
    return res.data;
  },
};

export default logisticsApi;
