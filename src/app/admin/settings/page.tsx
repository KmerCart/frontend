'use client';

import { useEffect, useState } from 'react';
import { Save, Coins, Loader2, Percent } from 'lucide-react';
import settingsApi, { CurrencySettings, DEFAULT_CURRENCY, DEFAULT_TAX_RATE } from '@/services/settingsApi';
import { useCurrency, formatAmount } from '@/contexts/CurrencyContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';

const PRESETS: { label: string; currency: CurrencySettings }[] = [
  { label: 'CFA franc (Central Africa, XAF)', currency: { code: 'XAF', symbol: 'CFA', position: 'after', decimals: 0 } },
  { label: 'CFA franc (West Africa, XOF)', currency: { code: 'XOF', symbol: 'CFA', position: 'after', decimals: 0 } },
  { label: 'Euro (EUR)', currency: { code: 'EUR', symbol: '€', position: 'after', decimals: 2 } },
  { label: 'US Dollar (USD)', currency: { code: 'USD', symbol: '$', position: 'before', decimals: 2 } },
];

const inputClass =
  'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 transition';

function errorMessage(error: any): string {
  const message = error?.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  return message || 'Failed to save settings';
}

export default function AdminSettingsPage() {
  const { setCurrency } = useCurrency();
  const { currentLocale } = useLanguage();
  const { success: toastSuccess, error: toastError } = useToast();
  const [form, setForm] = useState<CurrencySettings>(DEFAULT_CURRENCY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // Shown and edited as a percentage; stored as a fraction
  const [taxPercent, setTaxPercent] = useState(String(DEFAULT_TAX_RATE * 100));
  const [savingTax, setSavingTax] = useState(false);

  useEffect(() => {
    settingsApi
      .getSettings()
      .then((settings) => {
        setForm(settings.currency);
        if (typeof settings.taxRate === 'number') setTaxPercent(String(+(settings.taxRate * 100).toFixed(2)));
      })
      .catch(() => toastError('Failed to load settings'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const codeValid = /^[A-Z]{3}$/.test(form.code);
  const symbolValid = form.symbol.trim().length > 0 && form.symbol.trim().length <= 8;
  const canSave = codeValid && symbolValid && !saving && !loading;
  const taxValue = taxPercent.trim() === '' ? NaN : Number(taxPercent);
  const taxValid = Number.isFinite(taxValue) && taxValue >= 0 && taxValue <= 50 && /^\d{1,2}(\.\d{1,2})?$/.test(taxPercent.trim());

  const handleSaveTax = async () => {
    if (!taxValid) return;
    setSavingTax(true);
    try {
      const saved = await settingsApi.updateSettings({ taxRate: Math.round(taxValue * 100) / 10000 });
      setTaxPercent(String(+(saved.taxRate * 100).toFixed(2)));
      toastSuccess('Tax rate updated. It applies to new orders only.');
    } catch (error) {
      toastError(errorMessage(error));
    } finally {
      setSavingTax(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await settingsApi.updateSettings({
        currency: { ...form, symbol: form.symbol.trim() },
      });
      setForm(saved.currency);
      setCurrency(saved.currency);
      toastSuccess('Currency updated across the store');
    } catch (error) {
      toastError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Store Settings</h1>
        <p className="text-gray-500 mt-1 text-sm">Settings saved here apply to every page of the store</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <div className="flex items-center gap-2 mb-1">
          <Coins className="w-5 h-5 text-allegro-orange" />
          <h3 className="font-semibold text-gray-900">Currency</h3>
        </div>
        <p className="text-sm text-gray-500 mb-5">
          How prices are shown to customers, vendors and admins. This only changes how amounts are displayed; it does not convert existing prices.
        </p>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-gray-500 py-6">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading settings…
          </div>
        ) : (
          <>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Preset</label>
              <select
                value=""
                onChange={(e) => {
                  const preset = PRESETS[Number(e.target.value)];
                  if (preset) setForm(preset.currency);
                }}
                className={inputClass}
              >
                <option value="">Choose a preset…</option>
                {PRESETS.map((p, i) => (
                  <option key={p.currency.code} value={i}>{p.label}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Currency code (ISO) *</label>
                <input
                  type="text"
                  maxLength={3}
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/[^A-Z]/g, '') })}
                  className={inputClass}
                  placeholder="XAF"
                />
                {!codeValid && <p className="text-xs text-red-500 mt-1">Use a 3-letter code, e.g. XAF</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Symbol *</label>
                <input
                  type="text"
                  maxLength={8}
                  value={form.symbol}
                  onChange={(e) => setForm({ ...form, symbol: e.target.value })}
                  className={inputClass}
                  placeholder="CFA"
                />
                {!symbolValid && <p className="text-xs text-red-500 mt-1">Symbol is required (max 8 characters)</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Symbol position</label>
                <select
                  value={form.position}
                  onChange={(e) => setForm({ ...form, position: e.target.value as CurrencySettings['position'] })}
                  className={inputClass}
                >
                  <option value="after">After amount (12 500 CFA)</option>
                  <option value="before">Before amount ($12.50)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Decimal places</label>
                <select
                  value={form.decimals}
                  onChange={(e) => setForm({ ...form, decimals: Number(e.target.value) })}
                  className={inputClass}
                >
                  <option value={0}>0 (12 500)</option>
                  <option value={1}>1 (12 500,0)</option>
                  <option value={2}>2 (12 500,00)</option>
                  <option value={3}>3 (12 500,000)</option>
                </select>
              </div>
            </div>

            <div className="mt-5 rounded-lg bg-gray-50 border border-gray-100 px-4 py-3">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Preview</p>
              <p className="text-lg font-semibold text-gray-900">
                {symbolValid ? formatAmount(12500, { ...form, symbol: form.symbol.trim() }, currentLocale) : '—'}
              </p>
            </div>

            <div className="flex justify-end mt-5">
              <button
                onClick={handleSave}
                disabled={!canSave}
                className="flex items-center gap-1.5 px-4 py-2 text-sm bg-allegro-orange text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition font-medium"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save
              </button>
            </div>
          </>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <div className="flex items-center gap-2 mb-1">
          <Percent className="w-5 h-5 text-allegro-orange" />
          <h3 className="font-semibold text-gray-900">Tax</h3>
        </div>
        <p className="text-sm text-gray-500 mb-5">
          Charged on the order subtotal after discounts. Changes apply to new orders only; existing orders keep the rate they were placed with.
        </p>
        <div className="flex items-end gap-3">
          <div className="w-40">
            <label htmlFor="taxRate" className="block text-sm font-medium text-gray-700 mb-1">Tax rate (%)</label>
            <input
              id="taxRate"
              type="text"
              inputMode="decimal"
              value={taxPercent}
              onChange={(e) => setTaxPercent(e.target.value.replace(',', '.'))}
              disabled={loading}
              className={inputClass}
              placeholder="8"
            />
          </div>
          <button
            onClick={handleSaveTax}
            disabled={!taxValid || savingTax || loading}
            className="flex items-center gap-1.5 px-4 py-2 text-sm bg-allegro-orange text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition font-medium"
          >
            {savingTax ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save tax rate
          </button>
        </div>
        {!taxValid && <p className="text-xs text-red-500 mt-1">Enter a percentage from 0 to 50, up to 2 decimals</p>}
      </div>
    </div>
  );
}
