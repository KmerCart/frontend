'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import returnsApi, { RETURN_REASONS, ReturnReason } from '@/services/returnsApi';
import { useCurrency } from '@/contexts/CurrencyContext';

interface OrderItemLike {
  productId: any;
  vendorId?: any;
  name?: string;
  image?: string;
  quantity: number;
  price: number;
}

interface ReturnRequestModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitted: () => void;
  orderId: string;
  items: OrderItemLike[];
}

const productIdOf = (item: OrderItemLike) =>
  (typeof item.productId === 'object' ? item.productId?._id : item.productId) as string;
const vendorIdOf = (item: OrderItemLike) =>
  (typeof item.vendorId === 'object' ? item.vendorId?._id : item.vendorId) as string | undefined;
const nameOf = (item: OrderItemLike) =>
  (typeof item.productId === 'object' && item.productId?.name) || item.name || 'Product';

export default function ReturnRequestModal({ open, onClose, onSubmitted, orderId, items }: ReturnRequestModalProps) {
  const { formatPrice } = useCurrency();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reason, setReason] = useState<ReturnReason | ''>('');
  const [detail, setDetail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setQuantities({});
      setReason('');
      setDetail('');
      setError('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !submitting && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  const selected = useMemo(
    () => items.filter((item) => (quantities[productIdOf(item)] || 0) > 0),
    [items, quantities],
  );
  const refund = selected.reduce((sum, item) => sum + item.price * quantities[productIdOf(item)], 0);
  const mixedSellers = new Set(selected.map(vendorIdOf).filter(Boolean)).size > 1;

  const toggle = (item: OrderItemLike) => {
    const id = productIdOf(item);
    setQuantities((q) => ({ ...q, [id]: q[id] ? 0 : item.quantity }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (selected.length === 0) return setError('Select at least one item to return');
    if (!reason) return setError('Please choose a reason');
    if (mixedSellers) return setError('These items come from different sellers. Please request one return per seller.');

    setSubmitting(true);
    try {
      await returnsApi.create({
        orderId,
        items: selected.map((item) => ({
          productId: productIdOf(item),
          productName: nameOf(item),
          quantity: quantities[productIdOf(item)],
          price: item.price,
        })),
        reason,
        reasonDetail: detail.trim() || undefined,
      });
      onSubmitted();
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Could not submit your return request');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={() => !submitting && onClose()} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="return-title"
        className="relative bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between p-5 border-b">
          <h2 id="return-title" className="text-lg font-semibold text-gray-900">
            Request a return
          </h2>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="Close" className="text-gray-500 hover:text-gray-900">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          <fieldset>
            <legend className="text-sm font-medium text-gray-700 mb-2">Which items?</legend>
            <ul className="space-y-2">
              {items.map((item) => {
                const id = productIdOf(item);
                const qty = quantities[id] || 0;
                return (
                  <li key={id} className="flex items-center gap-3 border rounded-lg p-3">
                    <input
                      type="checkbox"
                      id={`ret-${id}`}
                      checked={qty > 0}
                      onChange={() => toggle(item)}
                      className="h-4 w-4 accent-allegro-orange"
                    />
                    <label htmlFor={`ret-${id}`} className="flex-1 text-sm text-gray-900">
                      {nameOf(item)}
                      <span className="block text-gray-500">{formatPrice(item.price)} each</span>
                    </label>
                    {qty > 0 && item.quantity > 1 && (
                      <select
                        aria-label={`Quantity of ${nameOf(item)} to return`}
                        value={qty}
                        onChange={(e) => setQuantities((q) => ({ ...q, [id]: Number(e.target.value) }))}
                        className="border border-gray-300 rounded-lg px-2 py-1 text-sm"
                      >
                        {Array.from({ length: item.quantity }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    )}
                  </li>
                );
              })}
            </ul>
          </fieldset>

          <div>
            <label htmlFor="return-reason" className="block text-sm font-medium text-gray-700 mb-1">
              Reason
            </label>
            <select
              id="return-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as ReturnReason)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Choose a reason</option>
              {RETURN_REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="return-detail" className="block text-sm font-medium text-gray-700 mb-1">
              Details <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              id="return-detail"
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              rows={3}
              maxLength={1000}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          {selected.length > 0 && (
            <p className="text-sm text-gray-700">
              Refund requested: <span className="font-semibold">{formatPrice(refund)}</span>. The seller and our team
              review every request; you will be contacted about sending the item back.
            </p>
          )}

          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}

          <div className="flex gap-3 justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-lg border text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-allegro-orange text-white text-sm font-medium hover:bg-allegro-orange-dark disabled:opacity-50"
            >
              {submitting ? 'Submitting…' : 'Submit request'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
