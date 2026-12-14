import { CURRENCIES, DEFAULT_CURRENCY } from '../constants/currencies';

export function formatPrice(amount: number, currency?: string): string {
  const meta = CURRENCIES.find(c => c.code === currency) ?? CURRENCIES.find(c => c.code === DEFAULT_CURRENCY)!;
  const num = amount.toLocaleString('uk-UA', { maximumFractionDigits: 2 });
  return meta.position === 'before' ? `${meta.symbol}${num}` : `${num} ${meta.symbol}`;
}

// "500 грн" коли одне значення, "500–700 грн" коли max більший за min —
// для послуг з ціновим діапазоном (priceMax).
export function formatPriceRange(min: number, max?: number, currency?: string): string {
  const meta = CURRENCIES.find(c => c.code === currency) ?? CURRENCIES.find(c => c.code === DEFAULT_CURRENCY)!;
  const fmt = (n: number) => n.toLocaleString('uk-UA', { maximumFractionDigits: 2 });
  if (max === undefined || max === null || max <= min) {
    return meta.position === 'before' ? `${meta.symbol}${fmt(min)}` : `${fmt(min)} ${meta.symbol}`;
  }
  const range = `${fmt(min)}–${fmt(max)}`;
  return meta.position === 'before' ? `${meta.symbol}${range}` : `${range} ${meta.symbol}`;
}

// Ціна зі знижкою (знижка до дня народження) — те саме округлення, що й на
// сервері (utils/birthdayPromo.js → applyDiscount).
export function discounted(price: number, pct: number | null | undefined): number;
export function discounted(price: number | undefined, pct: number | null | undefined): number | undefined;
export function discounted(price: number | undefined, pct: number | null | undefined) {
  return price === undefined || !pct ? price : Math.round((price * (100 - pct)) / 100);
}

// Сума в мінорних одиницях (центи, гелери) → "1 234,50 Kč" (партнерські нарахування).
export const formatMinor = (amount: number, currency: string, lang: string): string => {
  const locale = lang === 'uk' ? 'uk-UA' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount / 100);
  } catch {
    return `${(amount / 100).toFixed(2)} ${currency}`;
  }
};
