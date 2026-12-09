import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { api, qs } from '@/lib/api';
import { useAsync, useDebounced, usePageTitle } from '@/lib/hooks';
import { useSaveToggle } from '@/lib/save';
import type { JobsResponse, Meta } from '@/lib/types';
import { Empty, ErrorState, JobCardSkeleton, Modal, Pagination } from '@/components/ui';
import { JobCard } from '@/components/JobCard';

const csv = (v: string | null) => (v ? v.split(',').filter(Boolean) : []);

function CheckGroup({ title, options, selected, onChange }: { title: string; options: { value: string; count?: number }[]; selected: string[]; onChange: (v: string[]) => void }) {
  return (
    <fieldset className="border-0 p-0">
      <legend className="mb-3 text-sm font-semibold">{title}</legend>
      <ul className="space-y-0.5">
        {options.map((o) => (
          <li key={o.value}>
            <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-2 hover:bg-surface-2">
              <input type="checkbox" checked={selected.includes(o.value)} onChange={() => onChange(selected.includes(o.value) ? selected.filter((s) => s !== o.value) : [...selected, o.value])} />
              <span className="flex-1 text-[0.95rem]">{o.value}</span>
              {o.count !== undefined && <span className="tnum text-xs text-ink-3">{o.count}</span>}
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

export default function Jobs() {
  usePageTitle('Find jobs');
  const [sp, setSp] = useSearchParams();
  const [sheet, setSheet] = useState(false);
  const meta = useAsync((signal) => api<Meta>('/meta', { signal })).data;

  const [text, setText] = useState(sp.get('q') ?? '');
  const [loc, setLoc] = useState(sp.get('location') ?? '');
  const dq = useDebounced(text);
  const dl = useDebounced(loc);

  const set = (patch: Record<string, string | string[] | undefined>, keepPage = false) => {
    const next = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(patch)) {
      const val = Array.isArray(v) ? v.join(',') : v;
      if (val) next.set(k, val); else next.delete(k);
    }
    if (!keepPage) next.delete('page');
    setSp(next, { replace: true });
  };

  useEffect(() => { if (dq !== (sp.get('q') ?? '')) set({ q: dq.trim() || undefined }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [dq]);
  useEffect(() => { if (dl !== (sp.get('location') ?? '')) set({ location: dl.trim() || undefined }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [dl]);
  useEffect(() => { setText(sp.get('q') ?? ''); setLoc(sp.get('location') ?? ''); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [sp.get('q') === null, sp.get('location') === null]);

  const key = sp.toString();
  const { data, loading, error, reload, setData } = useAsync((signal) => api<JobsResponse>(`/jobs${qs({
    q: sp.get('q') ?? '', location: sp.get('location') ?? '', category: sp.get('category') ?? '', type: sp.get('type') ?? '', level: sp.get('level') ?? '',
    mode: sp.get('mode') ?? '', minSalary: sp.get('minSalary') ?? '', posted: sp.get('posted') ?? '', sort: sp.get('sort') ?? 'relevant', page: sp.get('page') ?? '1', pageSize: 10,
  })}`, { signal }), [key]);
  const save = useSaveToggle((id, saved) => setData((d) => d && { ...d, items: d.items.map((j) => (j.id === id ? { ...j, saved } : j)) }));

  const sel = { category: csv(sp.get('category')), type: csv(sp.get('type')), level: csv(sp.get('level')), mode: csv(sp.get('mode')) };
  const minSalary = Number(sp.get('minSalary') ?? 0);
  const active = sel.category.length + sel.type.length + sel.level.length + sel.mode.length + (minSalary ? 1 : 0) + (sp.get('posted') ? 1 : 0) + (sp.get('q') ? 1 : 0) + (sp.get('location') ? 1 : 0);

  const filters: ReactNode = (
    <div className="space-y-7">
      <CheckGroup title="Category" options={(meta?.categories ?? []).map((c) => ({ value: c.name, count: c.count }))} selected={sel.category} onChange={(v) => set({ category: v })} />
      <CheckGroup title="Job type" options={(meta?.types ?? []).map((value) => ({ value }))} selected={sel.type} onChange={(v) => set({ type: v })} />
      <CheckGroup title="Experience level" options={(meta?.levels ?? []).map((value) => ({ value }))} selected={sel.level} onChange={(v) => set({ level: v })} />
      <CheckGroup title="Work mode" options={(meta?.modes ?? []).map((value) => ({ value }))} selected={sel.mode} onChange={(v) => set({ mode: v })} />
      <div>
        <label htmlFor="minsal" className="mb-2 flex items-center justify-between text-sm font-semibold">Minimum salary <span className="tnum font-medium text-ink-2">{minSalary ? `₹${minSalary} LPA+` : 'Any'}</span></label>
        <input id="minsal" type="range" min={0} max={40} step={5} value={minSalary} onChange={(e) => set({ minSalary: Number(e.target.value) ? e.target.value : undefined })} />
      </div>
      <div>
        <label htmlFor="posted" className="mb-2 block text-sm font-semibold">Date posted</label>
        <select id="posted" className="select" value={sp.get('posted') ?? ''} onChange={(e) => set({ posted: e.target.value || undefined })}>
          <option value="">Any time</option><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="14">Last 14 days</option>
        </select>
      </div>
      {active > 0 && <button className="btn btn-soft w-full" onClick={() => { setText(''); setLoc(''); setSp({}, { replace: true }); }}><X size={16} /> Clear all filters</button>}
    </div>
  );

  return (
    <div className="wrap pb-10 pt-6">
      <h1 className="text-[clamp(2.4rem,5vw,4.6rem)] font-bold tracking-[-0.05em]">Find your next role.</h1>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-6 grid gap-2 rounded-[28px] bg-surface p-2 sm:grid-cols-[1.5fr_1fr] sm:rounded-full">
        <label className="flex min-h-12 items-center gap-3 rounded-full px-5 focus-within:bg-surface-2">
          <Search size={19} className="text-ink-3" aria-hidden /><span className="sr-only">Search jobs</span>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Title, skill or company" className="w-full bg-transparent py-2.5 outline-none placeholder:text-ink-3" />
        </label>
        <label className="flex min-h-12 items-center gap-3 rounded-full px-5 focus-within:bg-surface-2">
          <span className="sr-only">Location</span>
          <input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="City or Remote" className="w-full bg-transparent py-2.5 outline-none placeholder:text-ink-3" />
        </label>
      </form>

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className="hidden lg:block"><div className="surface sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto p-6">{filters}</div></aside>
        <section aria-live="polite">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-ink-2"><strong className="tnum text-ink">{data ? data.total.toLocaleString('en-IN') : '...'}</strong> {data?.total === 1 ? 'job' : 'jobs'} found</p>
            <div className="flex items-center gap-2">
              <button className="btn btn-soft lg:hidden" onClick={() => setSheet(true)}><SlidersHorizontal size={17} /> Filters{active ? ` (${active})` : ''}</button>
              <label className="flex items-center gap-2 text-sm"><span className="sr-only sm:not-sr-only text-ink-3">Sort by</span>
                <select className="select !min-h-11 !w-auto !rounded-full !py-0 font-medium" value={sp.get('sort') ?? 'relevant'} onChange={(e) => set({ sort: e.target.value === 'relevant' ? undefined : e.target.value })}>
                  <option value="relevant">Most relevant</option><option value="recent">Newest first</option><option value="salary">Highest salary</option>
                </select>
              </label>
            </div>
          </div>
          {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? (
            <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 6 }, (_, i) => <JobCardSkeleton key={i} />)}</div>
          ) : data && data.items.length === 0 ? (
            <Empty title="No jobs match these filters" action={<button className="btn btn-dark" onClick={() => { setText(''); setLoc(''); setSp({}, { replace: true }); }}>Clear filters</button>}>Try a different keyword, widen the location or remove a filter.</Empty>
          ) : (
            <div className={`grid gap-4 transition-opacity md:grid-cols-2 ${loading ? 'opacity-60' : ''}`}>
              {data?.items.map((j, i) => <JobCard key={j.id} job={j} index={i} onToggleSave={save} />)}
            </div>
          )}
          {data && <Pagination page={data.page} pages={data.pages} onChange={(p) => { set({ page: p > 1 ? String(p) : undefined }, true); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
        </section>
      </div>

      <Modal open={sheet} onClose={() => setSheet(false)} title="Filters">
        {filters}
        <button className="btn btn-dark btn-lg mt-6 w-full" onClick={() => setSheet(false)}>Show {data?.total ?? ''} jobs</button>
      </Modal>
    </div>
  );
}
