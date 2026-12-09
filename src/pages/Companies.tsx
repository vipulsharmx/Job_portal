import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { MapPin, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { useAsync, usePageTitle } from '@/lib/hooks';
import { CompanyMark, Empty, ErrorState, Skeleton } from '@/components/ui';

interface Row { id: string; slug: string; name: string; tagline: string; industry: string; location: string; color: string; size: string; openings: number }

export default function Companies() {
  usePageTitle('Companies');
  const { data, loading, error, reload } = useAsync((signal) => api<{ items: Row[] }>('/companies', { signal }));
  const [q, setQ] = useState('');
  const [industry, setIndustry] = useState('All');
  const industries = useMemo(() => ['All', ...Array.from(new Set((data?.items ?? []).map((c) => c.industry)))], [data]);
  const shown = (data?.items ?? []).filter((c) => (industry === 'All' || c.industry === industry) && (c.name + c.tagline + c.location).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="wrap pb-6 pt-6">
      <h1 className="text-[clamp(2.4rem,5vw,4.6rem)] font-bold tracking-[-0.05em]">Companies that are hiring.</h1>
      <p className="mt-3 max-w-xl text-ink-2">Learn what each team builds, how they work and which roles are open right now.</p>
      <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-center">
        <label className="flex min-h-12 items-center gap-3 rounded-full bg-surface px-5 md:w-96">
          <Search size={19} className="text-ink-3" aria-hidden /><span className="sr-only">Search companies</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search companies" className="w-full bg-transparent py-2.5 outline-none placeholder:text-ink-3" />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Industry">
          {industries.map((i) => <button key={i} onClick={() => setIndustry(i)} aria-pressed={industry === i} className={`min-h-11 rounded-full px-4 text-sm font-semibold transition-colors ${industry === i ? 'bg-ink text-bg' : 'bg-surface hover:bg-surface-2'}`}>{i}</button>)}
        </div>
      </div>

      {error ? <div className="mt-8"><ErrorState message={error} onRetry={reload} /></div> : (
        <ul className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {loading ? Array.from({ length: 6 }, (_, i) => <li key={i}><Skeleton className="h-52 !rounded-[22px]" /></li>) : shown.map((c, i) => (
            <motion.li key={c.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: (i % 3) * 0.06 }}>
              <Link to={`/companies/${c.slug}`} className="surface group flex h-full flex-col gap-5 p-6 transition-transform duration-300 hover:-translate-y-1">
                <div className="flex items-start gap-4">
                  <CompanyMark name={c.name} color={c.color} size={64} />
                  <div className="min-w-0"><h2 className="text-xl font-semibold tracking-[-0.02em]">{c.name}</h2><p className="mt-1 flex items-center gap-1 text-sm text-ink-3"><MapPin size={14} />{c.location} &middot; {c.industry}</p></div>
                </div>
                <p className="text-ink-2">{c.tagline}</p>
                <div className="mt-auto flex items-center justify-between"><span className="chip chip-accent font-semibold">{c.openings} open {c.openings === 1 ? 'role' : 'roles'}</span><span className="text-sm text-ink-3">{c.size} people</span></div>
              </Link>
            </motion.li>
          ))}
        </ul>
      )}
      {!loading && !error && shown.length === 0 && <div className="mt-8"><Empty title="No companies found">Try another name or industry.</Empty></div>}
    </div>
  );
}
