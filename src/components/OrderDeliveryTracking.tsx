'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import logisticsApi, { OrderShipment, OrderShipments } from '@/services/logisticsApi';
import { useToast } from '@/contexts/ToastContext';

const STEPS: { key: string; label: string }[] = [
  { key: 'booked', label: 'Booked' },
  { key: 'collected', label: 'Collected' },
  { key: 'ready_for_pickup', label: 'Ready for pickup' },
  { key: 'delivered', label: 'Delivered' },
];
const STEP_INDEX: Record<string, number> = { quoted: -1, failed: -1, cancelled: -1, booked: 0, collected: 1, ready_for_pickup: 2, delivered: 3 };
const EVENT_STEP: Record<string, string> = {
  'shipment.collected': 'collected',
  'shipment.ready_for_pickup': 'ready_for_pickup',
  'shipment.delivered': 'delivered',
};
const POLL_MS = 10_000;

const fmt = (d?: string) => (d ? new Date(d).toLocaleString() : '');

function ShipmentCard({ s, index, total }: { s: OrderShipment; index: number; total: number }) {
  const current = STEP_INDEX[s.status] ?? -1;
  const timeFor = (key: string) =>
    key === 'booked' ? s.bookedAt : s.events.find((e) => EVENT_STEP[e.type] === key)?.receivedAt;

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div>
          <p className="font-medium">
            Parcel {total > 1 ? `${index + 1} of ${total}` : ''}
          </p>
          {s.trackingNumber ? (
            <p className="text-sm text-gray-600">
              Tracking number <span className="font-mono text-gray-900">{s.trackingNumber}</span>
            </p>
          ) : s.status === 'failed' ? (
            <p className="text-sm text-red-600">Booking failed ({s.lastError || 'error'}). We will retry.</p>
          ) : (
            <p className="text-sm text-gray-500">Booked automatically once payment is received</p>
          )}
        </div>
        {s.live?.estimatedDeliveryDate && s.status !== 'delivered' && (
          <p className="text-sm text-gray-600">Estimated: {s.live.estimatedDeliveryDate}</p>
        )}
      </div>

      <ol className="grid grid-cols-4 gap-2" aria-label="Delivery progress">
        {STEPS.map((step, i) => {
          const done = i <= current;
          return (
            <li key={step.key} className="flex flex-col items-center text-center">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                  done ? 'bg-allegro-orange text-white' : 'bg-gray-200 text-gray-500'
                }`}
                aria-current={i === current ? 'step' : undefined}
              >
                {done ? '✓' : i + 1}
              </span>
              <span className={`mt-1 text-xs ${done ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>{step.label}</span>
              {done && <span className="text-[11px] text-gray-500">{fmt(timeFor(step.key))}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function OrderDeliveryTracking({
  orderId,
  onOrderChange,
}: {
  orderId: string;
  onOrderChange: () => void;
}) {
  const [data, setData] = useState<OrderShipments | null>(null);
  const [paying, setPaying] = useState(false);
  const lastKey = useRef('');
  const { success: toastSuccess, error: toastError } = useToast();

  const load = useCallback(
    async (live = false) => {
      try {
        const res = await logisticsApi.getOrderShipments(orderId, live);
        setData(res);
        const key = res.shipments.map((s) => `${s.status}:${s.sequence ?? ''}`).join('|');
        if (lastKey.current && key !== lastKey.current) onOrderChange();
        lastKey.current = key;
      } catch {
        // Not a pickup order, or no access: show nothing
      }
    },
    [orderId, onOrderChange],
  );

  useEffect(() => {
    load(true);
  }, [load]);

  // Follow parcels in transit
  const inTransit = data?.shipments.some((s) => ['booked', 'collected', 'ready_for_pickup'].includes(s.status));
  useEffect(() => {
    if (!inTransit) return;
    const t = setInterval(() => load(false), POLL_MS);
    return () => clearInterval(t);
  }, [inTransit, load]);

  if (!data || data.deliveryMethod !== 'pickup' || data.shipments.length === 0) return null;
  const pudo = data.shipments[0].pickupPoint;

  async function pay() {
    setPaying(true);
    try {
      await logisticsApi.simulatePayment(orderId);
      toastSuccess('Test payment received. Parcel booked with KmerCart Logistics.');
      await load(true);
      onOrderChange();
    } catch (error: any) {
      toastError(error.response?.data?.message || 'Test payment failed');
    } finally {
      setPaying(false);
    }
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4 gap-2">
        <h2 className="text-xl font-semibold">Pickup-point delivery</h2>
        <span className="text-xs font-medium uppercase tracking-wide bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Sandbox</span>
      </div>

      <div className="text-sm text-gray-700 mb-4">
        <p className="font-medium">{pudo.name}</p>
        {pudo.landmark && <p className="text-gray-600">{pudo.landmark}</p>}
        <p className="text-gray-600">{pudo.city}</p>
      </div>

      {data.canSimulatePayment && (
        <div className="mb-4 p-4 rounded-lg bg-yellow-50 border border-yellow-200 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-yellow-900">This is a sandbox order. Use a test payment to book the parcel.</p>
          <button
            type="button"
            onClick={pay}
            disabled={paying}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-allegro-orange text-white disabled:opacity-50"
          >
            {paying ? 'Processing…' : 'Pay (test)'}
          </button>
        </div>
      )}

      <div className="space-y-4">
        {data.shipments.map((s, i) => (
          <ShipmentCard key={s.fulfilmentId} s={s} index={i} total={data.shipments.length} />
        ))}
      </div>

      {inTransit && (
        <button type="button" onClick={() => load(true)} className="mt-4 text-sm text-allegro-orange hover:underline">
          Refresh tracking
        </button>
      )}
    </div>
  );
}
