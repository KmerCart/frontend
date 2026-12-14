import api from './api';

export interface PickupPoint {
  id: string;
  name: string;
  landmark: string;
  city: string;
}

export interface SellerQuote {
  vendorId: string;
  vendorName: string;
  originCity: string;
  weightGrams: number;
  feeXaf: number;
  expiresAt: string;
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
  | 'collected'
  | 'ready_for_pickup'
  | 'delivered'
  | 'failed'
  | 'cancelled';

export interface OrderShipment {
  fulfilmentId: string;
  vendorId: string;
  pickupPoint: PickupPoint;
  feeXaf: number;
  shipmentId?: string;
  trackingNumber?: string;
  status: ShipmentStatus;
  sequence?: number;
  events: { sequence: number; type: string; receivedAt: string }[];
  bookedAt?: string;
  lastEventAt?: string;
  lastError?: string;
  live?: {
    status?: string;
    estimatedDeliveryDate?: string;
    lastSuccessfulUpdate?: string;
    events?: { sequence: number; eventType: string; occurredAt: string }[];
    error?: string;
  };
}

export interface OrderShipments {
  deliveryMethod: 'address' | 'pickup';
  canSimulatePayment: boolean;
  shipments: OrderShipment[];
}

const isPoint = (p: any): p is PickupPoint =>
  p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.city === 'string';

const logisticsApi = {
  async getConfig(): Promise<{ enabled: boolean; cities: string[] }> {
    const res = await api.get('/logistics/config');
    return {
      enabled: res.data?.enabled === true,
      cities: Array.isArray(res.data?.cities) ? res.data.cities.filter((c: any) => typeof c === 'string') : [],
    };
  },

  async getPickupPoints(city: string): Promise<PickupPoint[]> {
    const res = await api.get('/logistics/pickup-points', { params: { city } });
    return (Array.isArray(res.data) ? res.data : []).filter(isPoint).map((p: PickupPoint) => ({
      id: p.id,
      name: p.name,
      landmark: typeof p.landmark === 'string' ? p.landmark : '',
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

  async simulatePayment(orderId: string) {
    const res = await api.post(`/logistics/orders/${orderId}/simulate-payment`);
    return res.data;
  },
};

export default logisticsApi;
