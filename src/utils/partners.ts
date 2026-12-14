export const partnerLink = (code: string) => `${window.location.origin}/register-salon?ref=${code}`;

// Термін комісії: N місяців від першої оплати, безстроково, або лише перша оплата.
export type TermMode = 'months' | 'forever' | 'first';

export const termModeOf = (months: number | null, firstOnly?: boolean): TermMode =>
  firstOnly ? 'first' : months ? 'months' : 'forever';

// Поля для API з обраного режиму.
export const termPayload = (mode: TermMode, months: string) => ({
  months: mode === 'months' ? Number(months) : null,
  firstOnly: mode === 'first',
});

export const termLabel = (months: number | null, firstOnly: boolean | undefined, t: (k: string, v?: Record<string, string | number>) => string) =>
  firstOnly ? t('partners.termFirstOnly') : months ? t('partners.termMonths', { n: months }) : t('partners.termForever');
