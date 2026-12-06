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
}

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

  async updateSettings(data: StoreSettings): Promise<StoreSettings> {
    const response = await api.put('/settings', data);
    return response.data;
  },
};

export default settingsApi;
