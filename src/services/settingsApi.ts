import api from './api';

export type CurrencyPosition = 'before' | 'after';

export interface CurrencySettings {
  /** ISO 4217 code, e.g. "XAF" */
  code: string;
  /** Symbol shown next to amounts, e.g. "CFA" */
  symbol: string;
  position: CurrencyPosition;
  decimals: number;
}

export interface StoreSettings {
  currency: CurrencySettings;
  /** Tax on the discounted subtotal, as a fraction (0.08 = 8%) */
  taxRate: number;
}

/** Used until the admin-configured tax rate has loaded; the server always applies its own value */
export const DEFAULT_TAX_RATE = 0.08;

/** Used until the admin-configured currency has loaded from the API. */
export const DEFAULT_CURRENCY: CurrencySettings = {
  code: 'XAF',
  symbol: 'CFA',
  position: 'after',
  decimals: 0,
};

const settingsApi = {
  async getSettings(): Promise<StoreSettings> {
    const response = await api.get('/settings');
    return response.data;
  },

  async updateSettings(data: Partial<StoreSettings>): Promise<StoreSettings> {
    const response = await api.put('/settings', data);
    return response.data;
  },
};

export default settingsApi;
