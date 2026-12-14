'use client';

import type { PickupPoint } from '@/services/logisticsApi';

export function PickupSelect({
  points,
  value,
  onChange,
  disabled,
}: {
  points: PickupPoint[];
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-gray-700 mb-1">Pickup point *</span>
      <select
        required
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-allegro-orange focus:border-transparent disabled:bg-gray-100"
      >
        <option value="">{points.length ? 'Select a pickup point' : 'No pickup points available'}</option>
        {points.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
            {p.landmark ? ` — ${p.landmark}` : ''}
          </option>
        ))}
      </select>
    </label>
  );
}
