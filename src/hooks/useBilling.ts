import { useCallback, useEffect, useState } from 'react';
import { billingApi } from '../api';
import type { BillingInfo } from '../api/types';

// Стан підписки салону (GET /billing). Оновлюється сам, коли будь-який
// запит отримав 402 SUBSCRIPTION_READ_ONLY або змінився тариф — подія
// 'billing:changed' (src/api/index.ts, Settings → Підписка).
export function useBilling() {
  const [billing, setBilling] = useState<BillingInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      setBilling(await billingApi.get());
    } catch {
      // Банер — не критичний: без даних просто нічого не показуємо.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
    const onChanged = () => { reload(); };
    window.addEventListener('billing:changed', onChanged);
    return () => window.removeEventListener('billing:changed', onChanged);
  }, [reload]);

  return { billing, loading, reload };
}

export const notifyBillingChanged = () => window.dispatchEvent(new Event('billing:changed'));
