import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocale } from '../i18n/LocaleContext';

// 1 … 4 5 [6] 7 8 … 15 — перша й остання завжди, сусіди поточної, решта «…».
function pageList(page: number, totalPages: number): (number | '…')[] {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach(p => pages.add(p));
  if (page >= totalPages - 2) [totalPages - 3, totalPages - 2, totalPages - 1].forEach(p => pages.add(p));
  const sorted = [...pages].filter(p => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('…');
    out.push(p);
  });
  return out;
}

interface PagerProps {
  page: number;
  totalPages: number;
  total: number;
  from: number;
  to: number;
  onChange: (page: number) => void;
}

// Низ таблиці/списку: «1–10 з 149» і перемикач сторінок. Для однієї
// сторінки не показується.
const Pager = ({ page, totalPages, total, from, to, onChange }: PagerProps) => {
  const { t } = useLocale();
  if (totalPages <= 1) return null;
  const navBtn = 'btn btn-secondary p-1.5 disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-line text-sm">
      <span className="text-ink-muted tabular-nums">{t('common.rangeOf', { from, to, total })}</span>
      <nav className="flex items-center gap-1" aria-label={t('common.pagination')}>
        <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1}
          className={navBtn} aria-label={t('clients.prevPage')}>
          <ChevronLeft size={16} />
        </button>
        {pageList(page, totalPages).map((p, i) => p === '…' ? (
          <span key={`gap${i}`} className="px-1.5 text-ink-muted select-none">…</span>
        ) : (
          <button key={p} type="button" onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined}
            className={`min-w-8 h-8 px-2 rounded-xs tabular-nums font-medium transition-colors
              ${p === page ? 'bg-brand text-white' : 'text-ink-secondary hover:bg-canvas-soft hover:text-ink'}`}>
            {p}
          </button>
        ))}
        <button type="button" onClick={() => onChange(page + 1)} disabled={page >= totalPages}
          className={navBtn} aria-label={t('clients.nextPage')}>
          <ChevronRight size={16} />
        </button>
      </nav>
    </div>
  );
};

export default Pager;
