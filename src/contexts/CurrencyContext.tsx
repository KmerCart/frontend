'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { useLanguage } from './LanguageContext';
import settingsApi, { CurrencySettings, DEFAULT_CURRENCY } from '@/services/settingsApi';

const STORAGE_KEY = 'storeCurrency';

type Amount = number | string | null | undefined;

interface CurrencyContextType {
  currency: CurrencySettings;
  /** Format an amount with the store currency, e.g. 12500 -> "12 500 CFA". */
  formatPrice: (amount: Amount) => string;
  /** Apply new settings immediately (used after an admin saves them). */
  setCurrency: (currency: CurrencySettings) => void;
  refresh: () => Promise<void>;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

function isValidCurrency(value: any): value is CurrencySettings {
  return (
    value &&
    typeof value.code === 'string' &&
    typeof value.symbol === 'string' &&
    (value.position === 'before' || value.position === 'after') &&
    Number.isInteger(value.decimals) &&
    value.decimals >= 0 &&
    value.decimals <= 3
  );
}

export function formatAmount(amount: Amount, currency: CurrencySettings, locale = 'fr'): string {
  const value = Number(amount);
  const safe = Number.isFinite(value) ? value : 0;
  const number = new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'fr-FR', {
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  }).format(safe);

  if (currency.position === 'before') {
    // "$12.50" for one-character symbols, "FCFA 12 500" for longer ones
    return currency.symbol.length > 1 ? `${currency.symbol} ${number}` : `${currency.symbol}${number}`;
  }
  return `${number} ${currency.symbol}`;
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { currentLocale } = useLanguage();
  // Start from the default so server and client render the same markup.
  const [currency, setCurrencyState] = useState<CurrencySettings>(DEFAULT_CURRENCY);

  const setCurrency = useCallback((next: CurrencySettings) => {
    if (!isValidCurrency(next)) return;
    setCurrencyState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // storage unavailable (private mode) - in-memory value still applies
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const settings = await settingsApi.getSettings();
      setCurrency(settings.currency);
    } catch (error) {
      console.error('Failed to load store currency', error);
    }
  }, [setCurrency]);

  useEffect(() => {
    // Show the last known currency instantly, then confirm with the server.
    try {
      const cached = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (isValidCurrency(cached)) setCurrencyState(cached);
    } catch {
      // ignore malformed cache
    }
    refresh();
  }, [refresh]);

  const formatPrice = useCallback(
    (amount: Amount) => formatAmount(amount, currency, currentLocale),
    [currency, currentLocale],
  );

  const value = useMemo(
    () => ({ currency, formatPrice, setCurrency, refresh }),
    [currency, formatPrice, setCurrency, refresh],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (context === undefined) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}
