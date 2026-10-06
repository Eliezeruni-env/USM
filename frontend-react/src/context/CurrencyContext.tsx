import React, { createContext, useContext, useState, useEffect } from 'react';

export type CurrencyCode = 'DOP' | 'USD' | 'EUR';

export interface ExchangeRates {
  USD: number;
  DOP: number;
  EUR: number;
}

export interface CurrencyConfig {
  code: CurrencyCode;
  name: string;
  symbol: string;
  flag: string;
  formatPrefix: string;
  formatSuffix: string;
  decimals: number;
}

export const CURRENCY_CONFIGS: Record<CurrencyCode, CurrencyConfig> = {
  DOP: {
    code: 'DOP',
    name: 'Peso Dominicano',
    symbol: 'RD$',
    flag: '🇩🇴',
    formatPrefix: 'RD$ ',
    formatSuffix: '',
    decimals: 2
  },
  USD: {
    code: 'USD',
    name: 'Dólar Estadounidense',
    symbol: '$',
    flag: '💵',
    formatPrefix: '$',
    formatSuffix: ' USD',
    decimals: 2
  },
  EUR: {
    code: 'EUR',
    name: 'Euro',
    symbol: '€',
    flag: '💶',
    formatPrefix: '',
    formatSuffix: ' €',
    decimals: 2
  }
};

const DEFAULT_RATES: ExchangeRates = {
  USD: 1.0,
  DOP: 60.50, // Standard RD central bank reference rate
  EUR: 0.92   // Standard EUR/USD reference rate
};

interface CurrencyContextType {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  rates: ExchangeRates;
  updateRate: (code: CurrencyCode, newRate: number) => void;
  resetRates: () => void;
  activeConfig: CurrencyConfig;
  convert: (amountInUSD: number, targetCurrency?: CurrencyCode) => number;
  format: (amountInUSD: number, options?: { showCode?: boolean; decimals?: number }) => string;
  formatMonthly: (amountInUSD: number) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

const STORAGE_KEY_CURRENCY = 'cuadreenv_currency_pref';
const STORAGE_KEY_RATES = 'cuadreenv_exchange_rates';

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CURRENCY);
      if (saved && (saved === 'DOP' || saved === 'USD' || saved === 'EUR')) {
        return saved as CurrencyCode;
      }
    } catch {}
    return 'DOP'; // Default to DOP as requested in system
  });

  const [rates, setRates] = useState<ExchangeRates>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_RATES);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          USD: 1.0,
          DOP: Number(parsed.DOP) || DEFAULT_RATES.DOP,
          EUR: Number(parsed.EUR) || DEFAULT_RATES.EUR
        };
      }
    } catch {}
    return DEFAULT_RATES;
  });

  const setCurrency = (code: CurrencyCode) => {
    setCurrencyState(code);
    try {
      localStorage.setItem(STORAGE_KEY_CURRENCY, code);
    } catch {}
  };

  const updateRate = (code: CurrencyCode, newRate: number) => {
    if (code === 'USD' || newRate <= 0) return;
    setRates(prev => {
      const updated = { ...prev, [code]: newRate };
      try {
        localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const resetRates = () => {
    setRates(DEFAULT_RATES);
    try {
      localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(DEFAULT_RATES));
    } catch {}
  };

  const activeConfig = CURRENCY_CONFIGS[currency];

  const convert = (amountInUSD: number, targetCurrency?: CurrencyCode): number => {
    const target = targetCurrency || currency;
    const num = (typeof amountInUSD === 'number' && !isNaN(amountInUSD)) ? amountInUSD : (Number(amountInUSD) || 0);
    if (target === 'USD') return num;
    const rawRate = rates[target];
    const rate = (typeof rawRate === 'number' && rawRate > 0 && !isNaN(rawRate))
      ? rawRate
      : (DEFAULT_RATES[target] || 1);
    return num * rate;
  };

  const format = (amountInUSD: number, options?: { showCode?: boolean; decimals?: number }): string => {
    const numInUSD = Number(amountInUSD) || 0;
    const converted = convert(numInUSD, currency);
    const dec = options?.decimals !== undefined ? options.decimals : activeConfig.decimals;

    const formattedNumber = converted.toLocaleString('en-US', {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec
    });

    const prefix = activeConfig.formatPrefix;
    const suffix = activeConfig.formatSuffix;

    return `${prefix}${formattedNumber}${suffix}`;
  };

  const formatMonthly = (amountInUSD: number): string => {
    return `${format(amountInUSD)}/mes`;
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        rates,
        updateRate,
        resetRates,
        activeConfig,
        convert,
        format,
        formatMonthly
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}
