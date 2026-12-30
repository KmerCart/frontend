'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import logisticsApi, { OrderShipment, OrderShipments } from '@/services/logisticsApi';
import { useToast } from '@/contexts/ToastContext';

type Viewer = 'customer' | 'vendor' | 'admin';

const STEPS: { key: string; label: string }[] = [
  { key: 'booked', label: 'Booked' },
  { key: 'collected', label: 'Collected' },
  { key: 'ready_for_pickup', label: 'Ready for pickup' },
  { key: 'delivered', label: 'Delivered' },
];
/** Parcel status → index of the last completed step (-1 = none). */
const STEP_INDEX: Record<string, number> = {
  quoted: -1,
  booking_failed: -1,
  cancelled: -1,
  booked: 0,
  seller_ready: 0,
  assigned: 0,
  collected: 1,
  in_transit: 1,
  arrived: 1,
  ready_for_pickup: 2,
  delivered: 3,
};
/** First event that completes each step. */
const STEP_EVENTS: Record<string, string[]> = {
  collected: ['shipment.collected', 'shipment.in_transit', 'shipment.arrived'],
  ready_for_pickup: ['shipment.ready_for_pickup'],
  delivered: ['shipment.delivered'],
};
const STATUS_LABEL: Record<string, string> = {
  quoted: 'Waiting for order confirmation',
  booked: 'Booked — waiting for the seller to pack',
  seller_ready: 'Packed — waiting for a driver',
  assigned: 'Driver assigned',
  collected: 'Collected from the seller',
  in_transit: 'In transit',
  arrived: 'Arrived at the pickup point',
  ready_for_pickup: 'Ready for pickup',
  delivered: 'Collected by the customer',
  failed: 'Delivery problem',
  cancelled: 'Cancelled',
  booking_failed: 'Booking failed',
};
const EVENT_LABEL: Record<string, string> = {
  'shipment.created': 'Parcel booked',
  'shipment.seller_accepted': 'Seller is preparing your parcel',
  'shipment.seller_ready': 'Seller packed the parcel',
  'shipment.assigned': 'Driver assigned',
  'shipment.collected': 'Collected from the seller',
  'shipment.in_transit': 'In transit',
  'shipment.arrived': 'Arrived at the pickup point',
  'shipment.ready_for_pickup': 'Ready for pickup',
  'shipment.delivered': 'Collected by the customer',
  'shipment.delayed': 'Delayed',
  'shipment.failed': 'Delivery problem',
  'shipment.cancelled': 'Cancelled',
  'return.created': 'Return booked',
  'return.in_transit': 'Return in transit',
  'return.completed': 'Return delivered to the seller',
};
const ACTIVE = ['booked', 'seller_ready', 'assigned', 'collected', 'in_transit', 'arrived', 'ready_for_pickup'];
const POLL_MS = 15_000;

const fmt = (d?: string) => (d ? new Date(d).toLocaleString() : '');

function ShipmentCard({
  s,
  index,
  total,
  viewer,
  onReady,
  busy,
}: {
  s: OrderShipment;
  index: number;
  total: number;
  viewer: Viewer;
  onReady: (s: OrderShipment) => void;
  busy: boolean;
}) {
  const [showTimeline, setShowTimeline] = useState(false);
  const current = s.status === 'failed' ? 0 : STEP_INDEX[s.status] ?? -1;
  const timeFor = (key: string) => {
    if (key === 'booked') return s.bookedAt;
    const e = s.events.find((x) => STEP_EVENTS[key]?.includes(x.type));
    return e?.occurredAt || e?.receivedAt;
  };
  const timeline = [...s.events].sort((a, b) =>
    String(a.occurredAt || a.receivedAt).localeCompare(String(b.occurredAt || b.receivedAt)),
  );
  const eta = s.live?.estimatedDeliveryDate || s.estimatedDeliveryDate;

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div>
          <p className="font-medium">
            Parcel {total > 1 ? `${index + 1} of ${total}` : ''}
            {viewer !== 'customer' && s.vendorName ? ` · ${s.vendorName}` : ''}
          </p>
          {s.trackingNumber && (
            <p className="text-sm text-gray-600">
              Tracking number <span className="font-mono text-gray-900">{s.trackingNumber}</span>
            </p>
          )}
          <p
            className={`text-sm ${
              ['failed', 'booking_failed', 'cancelled'].includes(s.status) ? 'text-red-600' : 'text-gray-600'
            }`}
          >
            {STATUS_LABEL[s.status] || s.status}
            {s.status === 'booking_failed' && viewer === 'admin' && s.lastError ? ` (${s.lastError})` : ''}
          </p>
        </div>
        <div className="text-right space-y-2">
          {eta && s.status !== 'delivered' && s.status !== 'cancelled' && (
            <p className="text-sm text-gray-600">Estimated: {eta}</p>
          )}
          {viewer !== 'customer' && s.status === 'booked' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onReady(s)}
              className="px-3 py-1.5 rounded-lg text-sm font-medium bg-allegro-orange text-white disabled:opacity-50"
            >
              {busy ? 'Saving…' : 'Parcel packed'}
            </button>
          )}
        </div>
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

      {viewer === 'customer' && s.status === 'ready_for_pickup' && s.collectionCode && (
        <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-4 text-center">
          <p className="text-sm text-gray-700">Show this code at {s.pickupPoint?.name || 'the pickup point'} to collect your parcel</p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-[0.3em] text-gray-900" aria-label="Collection code">
            {s.collectionCode}
          </p>
          {s.collectionCodeExpiresAt && (
            <p className="mt-1 text-xs text-gray-600">Valid until {fmt(s.collectionCodeExpiresAt)}</p>
          )}
          <p className="mt-2 text-xs text-gray-600">Keep it private. Staff will never ask for it by phone.</p>
        </div>
      )}

      {s.returnStatus && (
        <p className="mt-3 text-sm text-gray-700">
          Return: {EVENT_LABEL[`return.${s.returnStatus}`] || s.returnStatus}
          {s.returnTrackingNumber ? ` · ${s.returnTrackingNumber}` : ''}
        </p>
      )}

      {timeline.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowTimeline((v) => !v)}
            className="text-sm text-allegro-orange hover:underline"
            aria-expanded={showTimeline}
          >
            {showTimeline ? 'Hide history' : 'Show history'}
          </button>
          {showTimeline && (
            <ul className="mt-2 space-y-1 text-sm text-gray-700">
              {timeline.map((e, i) => (
                <li key={`${e.type}-${i}`} className="flex justify-between gap-4">
                  <span>{EVENT_LABEL[e.type] || e.type}</span>
                  <span className="text-gray-500">{fmt(e.occurredAt || e.receivedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default function OrderDeliveryTracking({
  orderId,
  onOrderChange,
  viewer = 'customer',
}: {
  orderId: string;
  onOrderChange?: () => void;
  viewer?: Viewer;
}) {
  const [data, setData] = useState<OrderShipments | null>(null);
  const [busy, setBusy] = useState('');
  const lastKey = useRef('');
  const changed = useRef(onOrderChange);
  changed.current = onOrderChange;
  const { success: toastSuccess, error: toastError } = useToast();

  const load = useCallback(
    async (live = false) => {
      try {
        const res = await logisticsApi.getOrderShipments(orderId, live);
        setData(res);
        const key = res.shipments.map((s) => `${s.status}:${s.sequence ?? ''}`).join('|');
        if (lastKey.current && key !== lastKey.current) changed.current?.();
        lastKey.current = key;
      } catch {
        // Not a pickup order, or no access: show nothing
      }
    },
    [orderId],
  );

  useEffect(() => {
    load(true);
  }, [load]);

  const active = data?.shipments.some((s) => ACTIVE.includes(s.status));
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => load(false), POLL_MS);
    return () => clearInterval(t);
  }, [active, load]);

  if (!data || data.deliveryMethod !== 'pickup' || data.shipments.length === 0) return null;
  const pudo = data.shipments[0].pickupPoint;

  async function book() {
    setBusy('book');
    try {
      await logisticsApi.bookOrder(orderId);
      await load(true);
      changed.current?.();
      toastSuccess('Booking sent to KmerCart Logistics');
    } catch (error: any) {
      toastError(error.response?.data?.message || 'Booking failed');
    } finally {
      setBusy('');
    }
  }

  async function markReady(s: OrderShipment) {
    setBusy(s.fulfilmentId);
    try {
      await logisticsApi.markReady(s.fulfilmentId);
      await load(true);
      toastSuccess('Marked as packed. A driver will collect it.');
    } catch (error: any) {
      toastError(error.response?.data?.message || 'Could not update the parcel');
    } finally {
      setBusy('');
    }
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4 gap-2">
        <h2 className="text-xl font-semibold">Pickup-point delivery</h2>
        {data.mode === 'sandbox' && (
          <span className="text-xs font-medium uppercase tracking-wide bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
            Sandbox
          </span>
        )}
      </div>

      <div className="text-sm text-gray-700 mb-4">
        <p className="font-medium">{pudo.name}</p>
        {(pudo.address || pudo.neighbourhood) && (
          <p className="text-gray-600">{[pudo.address, pudo.neighbourhood].filter(Boolean).join(', ')}</p>
        )}
        {pudo.landmark && <p className="text-gray-600">{pudo.landmark}</p>}
        <p className="text-gray-600">{pudo.city}</p>
        {pudo.openingHours && <p className="text-gray-600">Open: {pudo.openingHours}</p>}
      </div>

      {viewer === 'admin' && data.canBook && (
        <div className="mb-4 p-4 rounded-lg bg-orange-50 border border-orange-200 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-orange-900">
            {data.shipments.some((s) => s.status === 'booking_failed')
              ? 'Booking with KmerCart Logistics failed for some parcels.'
              : 'Parcels are not booked yet.'}
          </p>
          <button
            type="button"
            onClick={book}
            disabled={busy === 'book'}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-allegro-orange text-white disabled:opacity-50"
          >
            {busy === 'book' ? 'Booking…' : data.shipments.some((s) => s.status === 'booking_failed') ? 'Retry booking' : 'Book now'}
          </button>
        </div>
      )}

      <div className="space-y-4">
        {data.shipments.map((s, i) => (
          <ShipmentCard
            key={s.fulfilmentId}
            s={s}
            index={i}
            total={data.shipments.length}
            viewer={viewer}
            onReady={markReady}
            busy={busy === s.fulfilmentId}
          />
        ))}
      </div>

      {active && (
        <button type="button" onClick={() => load(true)} className="mt-4 text-sm text-allegro-orange hover:underline">
          Refresh tracking
        </button>
      )}
    </div>
  );
}
