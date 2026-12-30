'use client';

import { useEffect, useState } from 'react';
import settingsApi, { DEFAULT_TAX_RATE } from '@/services/settingsApi';

let loaded: Promise<number> | null = null;

/**
 * The store tax rate (fraction, e.g. 0.08) for showing estimates in the cart and checkout.
 * Orders are always taxed by the server with its own value.
 */
export function useTaxRate(): number {
  const [rate, setRate] = useState(DEFAULT_TAX_RATE);
  useEffect(() => {
    if (!loaded) {
      loaded = settingsApi
        .getSettings()
        .then((s) => (typeof s.taxRate === 'number' ? s.taxRate : DEFAULT_TAX_RATE))
        .catch(() => {
          loaded = null; // try again on the next page
          return DEFAULT_TAX_RATE;
        });
    }
    let active = true;
    loaded.then((r) => active && setRate(r));
    return () => {
      active = false;
    };
  }, []);
  return rate;
}

/** Tax rounded the way the server rounds it (to the currency's decimal places) */
export function computeTax(base: number, rate: number, decimals: number): number {
  const unit = 10 ** decimals;
  return Math.round(base * rate * unit) / unit;
}

/** "8" or "19.25", for labels such as "Tax (8%)" */
export function formatTaxPercent(rate: number): string {
  return String(+(rate * 100).toFixed(2));
}
