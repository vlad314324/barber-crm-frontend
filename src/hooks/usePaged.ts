import { useEffect, useMemo, useRef, useState } from 'react';

// Розбивка вже завантаженого списку на сторінки в браузері. Коли список
// коротшає (напр. видалили відгук), сторінка не виходить за межі.
// anchorRef — елемент (заголовок блоку), до якого прокрутити після
// перемикання, щоб сторінка не «стрибала» вниз.
export function usePaged<T>(items: T[], pageSize = 10) {
  const [page, setPageState] = useState(1);
  const anchorRef = useRef<HTMLDivElement>(null);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    if (page > totalPages) setPageState(totalPages);
  }, [page, totalPages]);

  const current = Math.min(page, totalPages);
  const pageItems = useMemo(
    () => items.slice((current - 1) * pageSize, current * pageSize),
    [items, current, pageSize],
  );

  const setPage = (p: number) => {
    setPageState(Math.min(Math.max(1, p), totalPages));
    const el = anchorRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return {
    page: current,
    setPage,
    pageItems,
    totalPages,
    total,
    from: total === 0 ? 0 : (current - 1) * pageSize + 1,
    to: Math.min(current * pageSize, total),
    anchorRef,
  };
}
