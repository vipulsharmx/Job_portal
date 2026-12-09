import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Globe, MapPin, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { useAsync, usePageTitle } from '@/lib/hooks';
import { useSaveToggle } from '@/lib/save';
import type { Company, JobItem } from '@/lib/types';
import { CompanyMark, Empty, ErrorState, Skeleton } from '@/components/ui';
import { JobCard } from '@/components/JobCard';

export default function CompanyDetail() {
  const { slug } = useParams();
  const { data, loading, error, reload, setData } = useAsync((signal) => api<{ company: Company; jobs: JobItem[] }>(`/companies/${slug}`, { signal }), [slug]);
  usePageTitle(data?.company.name);
  const save = useSaveToggle((id, saved) => setData((d) => d && { ...d, jobs: d.jobs.map((j) => (j.id === id ? { ...j, saved } : j)) }));

  if (error) return <div className="wrap py-16"><ErrorState message={error} onRetry={reload} /></div>;
  if (loading || !data) return <div className="wrap space-y-6 py-10"><Skeleton className="h-64 !rounded-[32px]" /><Skeleton className="h-40" /></div>;
  const { company: c, jobs } = data;

  return (
    <div className="wrap pb-6 pt-4">
      <Link to="/companies" className="inline-flex min-h-11 items-center gap-2 pr-4 text-sm font-semibold text-ink-2 hover:text-ink"><ArrowLeft size={18} /> All companies</Link>
      <header className="mt-2 overflow-hidden rounded-[36px] p-8 text-white md:p-12" style={{ background: c.color }}>
        <div className="flex flex-col gap-8 md:flex-row md:items-end">
          <div className="arch grid h-32 w-28 shrink-0 place-items-end justify-items-center bg-white/20 pb-5 font-display text-4xl font-bold">{c.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
          <div>
            <h1 className="text-[clamp(2.4rem,5.5vw,5rem)] font-bold tracking-[-0.05em]">{c.name}</h1>
            <p className="mt-3 max-w-xl text-lg text-white/85">{c.tagline}</p>
            <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/90">
              <span className="flex items-center gap-1.5"><MapPin size={16} />{c.location}</span>
              <span className="flex items-center gap-1.5"><Users size={16} />{c.size} people</span>
              <span className="flex items-center gap-1.5"><Calendar size={16} />Founded {c.founded}</span>
              {c.website && <span className="flex items-center gap-1.5"><Globe size={16} />{c.website.replace('https://', '')}</span>}
            </p>
          </div>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <section aria-labelledby="open">
          <h2 id="open" className="mb-4 text-3xl font-bold tracking-[-0.04em]">Open roles <span className="text-ink-3">({jobs.length})</span></h2>
          {jobs.length === 0 ? <Empty title="No open roles right now">Check back soon, or browse other companies.</Empty> : <div className="grid gap-4 md:grid-cols-2">{jobs.map((j, i) => <JobCard key={j.id} job={j} index={i} onToggleSave={save} />)}</div>}
        </section>
        <aside className="space-y-4">
          <div className="surface p-6"><h2 className="text-2xl font-semibold tracking-[-0.03em]">About</h2><p className="mt-3 leading-relaxed text-ink-2">{c.about}</p></div>
          {c.perks.length > 0 && <div className="surface p-6"><h2 className="text-2xl font-semibold tracking-[-0.03em]">Perks and benefits</h2><div className="mt-4 flex flex-wrap gap-2">{c.perks.map((p) => <span key={p} className="chip chip-accent !min-h-9 px-4 text-sm">{p}</span>)}</div></div>}
        </aside>
      </div>
    </div>
  );
}
