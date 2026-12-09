import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Star } from 'lucide-react';
import { PageHeader } from '@/components/Layouts';
import { ConfirmButton, ErrorState, Skeleton } from '@/components/ui';
import { useToast } from '@/context/Toast';
import { api } from '@/lib/api';
import { dateText } from '@/lib/format';
import { useAsync, usePageTitle } from '@/lib/hooks';
import type { JobItem } from '@/lib/types';

export default function AdminJobs() {
  usePageTitle('Moderate jobs');
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync((s) => api<{ items: JobItem[] }>('/admin/jobs', { signal: s }));
  const [q, setQ] = useState('');
  const rows = (data?.items ?? []).filter((j) => (j.title + j.company.name).toLowerCase().includes(q.toLowerCase()));

  const feature = async (j: JobItem) => {
    try { const r = await api<{ job: JobItem }>(`/admin/jobs/${j.id}/feature`, { method: 'PATCH' }); setData({ items: (data?.items ?? []).map((x) => (x.id === j.id ? { ...x, featured: r.job.featured } : x)) }); toast(r.job.featured ? 'Marked as featured.' : 'Removed from featured.'); } catch (e) { toast((e as Error).message, 'error'); }
  };
  const remove = async (j: JobItem) => {
    try { await api(`/jobs/${j.id}`, { method: 'DELETE' }); setData({ items: (data?.items ?? []).filter((x) => x.id !== j.id) }); toast('Job removed.'); } catch (e) { toast((e as Error).message, 'error'); }
  };

  return (
    <>
      <PageHeader title="Moderate jobs" sub="Feature the best listings and remove anything that should not be live." />
      <label className="mb-4 flex min-h-12 items-center gap-3 rounded-full bg-surface px-5 sm:max-w-md"><Search size={18} className="text-ink-3" /><span className="sr-only">Search jobs</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title or company" className="w-full bg-transparent py-2.5 outline-none placeholder:text-ink-3" /></label>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <Skeleton className="h-96 !rounded-[22px]" /> : (
        <div className="surface overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead><tr className="text-ink-3"><th scope="col" className="px-5 py-4 font-medium">Job</th><th scope="col" className="px-3 py-4 font-medium">Status</th><th scope="col" className="px-3 py-4 font-medium">Applicants</th><th scope="col" className="px-3 py-4 font-medium">Posted</th><th scope="col" className="px-5 py-4 text-right font-medium">Actions</th></tr></thead>
            <tbody>
              {rows.map((j) => (
                <tr key={j.id} className="border-t border-line">
                  <td className="px-5 py-3"><Link to={`/jobs/${j.id}`} className="font-semibold hover:underline">{j.title}</Link><p className="text-ink-3">{j.company.name} &middot; {j.location}</p></td>
                  <td className="px-3 py-3"><span className={`chip font-semibold ${j.status === 'open' ? 'tone-ok' : 'tone-mute'}`}>{j.status === 'open' ? 'Open' : 'Closed'}</span></td>
                  <td className="tnum px-3 py-3">{j.applicants}</td>
                  <td className="px-3 py-3 text-ink-2">{dateText(j.createdAt)}</td>
                  <td className="px-5 py-3"><div className="flex justify-end gap-2"><button className={`btn btn-sm ${j.featured ? 'btn-primary' : 'btn-soft'}`} aria-pressed={j.featured} onClick={() => feature(j)}><Star size={15} />{j.featured ? 'Featured' : 'Feature'}</button><ConfirmButton label="Remove" confirmText="Confirm" onConfirm={() => remove(j)} /></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
