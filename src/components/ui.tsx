import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, animate, motion, useInView } from 'motion/react';
import { ChevronLeft, ChevronRight, SearchX, X } from 'lucide-react';
import { initials, statusTone } from '@/lib/format';

/* Reveal on scroll: rises 24px and fades in once, staggered by `delay`. */
export function Reveal({ children, delay = 0, className = '', y = 24 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* Count-up number that starts when scrolled into view. */
export function Counter({ to, className = '' }: { to: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration: 1.6, ease: [0.22, 1, 0.36, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, to]);
  return <span ref={ref} className={`tnum ${className}`}>{v.toLocaleString('en-IN')}</span>;
}

/* Company mark: the arch motif filled with the company's colour. */
export function CompanyMark({ name, color, size = 52 }: { name: string; color: string; size?: number }) {
  return (
    <div
      className="arch grid shrink-0 place-items-end justify-items-center pb-[12%] font-display font-bold text-white"
      style={{ width: size, height: size * 1.15, background: color, fontSize: size * 0.34, letterSpacing: '-0.03em' }}
      aria-hidden
    >
      {initials(name)}
    </div>
  );
}

export const StatusBadge = ({ status }: { status: string }) => <span className={`chip font-semibold ${statusTone[status] ?? 'tone-mute'}`}>{status}</span>;

export const Skeleton = ({ className = '' }: { className?: string }) => <div className={`skeleton ${className}`} aria-hidden />;

export function JobCardSkeleton() {
  return (
    <div className="surface space-y-4 p-5" aria-hidden>
      <div className="flex gap-4"><Skeleton className="h-14 w-12 !rounded-t-full" /><div className="flex-1 space-y-2"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-4 w-1/3" /></div></div>
      <div className="flex gap-2"><Skeleton className="h-7 w-20 !rounded-full" /><Skeleton className="h-7 w-16 !rounded-full" /><Skeleton className="h-7 w-24 !rounded-full" /></div>
      <Skeleton className="h-4 w-1/2" />
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="surface grid place-items-center px-6 py-14 text-center">
      <div className="arch mb-5 grid h-20 w-16 place-items-center bg-surface-2 text-ink-3"><SearchX size={26} aria-hidden /></div>
      <h3 className="text-xl font-semibold">{title}</h3>
      {children && <p className="mt-2 max-w-sm text-ink-2">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Empty title="We could not load this" action={onRetry && <button className="btn btn-dark" onClick={onRetry}>Try again</button>}>
      {message}
    </Empty>
  );
}

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button className="icon-btn" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={20} /></button>
      {nums.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-ink-3">&hellip;</span>}
          <button
            onClick={() => onChange(n)}
            aria-current={n === page ? 'page' : undefined}
            className={`grid h-11 min-w-11 place-items-center rounded-full px-3 text-sm font-semibold transition-colors ${n === page ? 'bg-ink text-bg' : 'hover:bg-surface-2'}`}
          >
            {n}
          </button>
        </span>
      ))}
      <button className="icon-btn" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={20} /></button>
    </nav>
  );
}

/* Modal / bottom sheet. Closes on Escape and on backdrop click; focus moves into the panel. */
export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div className="absolute inset-0 bg-ink/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 60, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-surface p-6 outline-none sm:rounded-[28px] sm:p-8 ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
              <button className="icon-btn -mr-2 -mt-2" onClick={onClose} aria-label="Close"><X size={20} /></button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmButton({ label, onConfirm, className = 'btn btn-danger btn-sm', confirmText = 'Confirm?' }: { label: ReactNode; onConfirm: () => void; className?: string; confirmText?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (armed) { const t = setTimeout(() => setArmed(false), 3000); return () => clearTimeout(t); } }, [armed]);
  return (
    <button className={className} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? confirmText : label}
    </button>
  );
}

export function Field({ label, error, hint, children, htmlFor }: { label: string; error?: string; hint?: string; children: ReactNode; htmlFor: string }) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <p className="err" id={`${htmlFor}-err`} role="alert">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

export function TagInput({ id, value, onChange, placeholder }: { id: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [text, setText] = useState('');
  const add = () => {
    const t = text.trim().replace(/,$/, '');
    if (t && !value.some((v) => v.toLowerCase() === t.toLowerCase())) onChange([...value, t]);
    setText('');
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2 pb-2">
        {value.map((t) => (
          <span key={t} className="chip chip-accent !pr-1">
            {t}
            <button type="button" className="grid h-6 w-6 place-items-center rounded-full hover:bg-black/10" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((v) => v !== t))}><X size={13} /></button>
          </span>
        ))}
      </div>
      <input
        id={id} className="input" value={text} placeholder={placeholder ?? 'Type a skill and press Enter'}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1)); }}
        onBlur={add}
      />
    </div>
  );
}

/* ----------------------------------------------------------------- tiny charts */
export function BarSeries({ data, label }: { data: { label: string; value: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure aria-label={label}>
      <div className="flex h-44 items-end gap-1.5 sm:gap-2" role="img" aria-label={`${label}: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}>
        {data.map((d, i) => (
          <div key={d.label} className="group relative flex h-full flex-1 flex-col justify-end">
            <motion.div
              className="w-full rounded-t-full bg-field group-hover:bg-accent"
              initial={{ height: 0 }}
              whileInView={{ height: `${Math.max((d.value / max) * 100, d.value ? 6 : 2)}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
              style={{ opacity: d.value ? 1 : 0.25 }}
            />
            <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-bg opacity-0 transition-opacity group-hover:opacity-100">{d.value}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5 text-[0.7rem] text-ink-3 sm:gap-2">
        {data.map((d, i) => <span key={d.label} className="flex-1 text-center">{i % 2 === 0 ? d.label : ''}</span>)}
      </div>
    </figure>
  );
}

export function HBars({ data }: { data: { label: string; value: number; tone?: string }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 text-sm sm:grid-cols-[9rem_1fr_2.5rem]">
          <span className="truncate text-ink-2">{d.label}</span>
          <span className="h-3 overflow-hidden rounded-full bg-surface-2">
            <motion.span className="block h-full rounded-full bg-field" initial={{ width: 0 }} whileInView={{ width: `${(d.value / max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
          </span>
          <span className="tnum text-right font-semibold">{d.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function StatTile({ label, value, sub, accent = false }: { label: string; value: ReactNode; sub?: string; accent?: boolean }) {
  return (
    <div className={`rounded-[22px] p-5 ${accent ? 'bg-accent text-accent-ink' : 'bg-surface'}`}>
      <p className={`text-sm font-medium ${accent ? 'text-accent-ink/80' : 'text-ink-3'}`}>{label}</p>
      <p className="mt-2 font-display text-4xl font-bold tracking-tight">{value}</p>
      {sub && <p className={`mt-1 text-sm ${accent ? 'text-accent-ink/80' : 'text-ink-3'}`}>{sub}</p>}
    </div>
  );
}
