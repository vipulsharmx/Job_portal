import { Link } from 'react-router-dom';
import { FilePlus2, Pencil, Users } from 'lucide-react';
import { PageHeader } from '@/components/Layouts';
import { ConfirmButton, Empty, ErrorState, Skeleton } from '@/components/ui';
import { useToast } from '@/context/Toast';
import { api } from '@/lib/api';
import { dateText, salaryText } from '@/lib/format';
import { useAsync, usePageTitle } from '@/lib/hooks';
import type { JobItem } from '@/lib/types';

export default function MyJobs() {
  usePageTitle('My jobs');
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync((s) => api<{ items: JobItem[] }>('/employer/jobs', { signal: s }));
  const items = data?.items ?? [];

  const toggle = async (j: JobItem) => {
    const status = j.status === 'open' ? 'closed' : 'open';
    try { await api(`/jobs/${j.id}/status`, { method: 'PATCH', body: { status } }); setData({ items: items.map((x) => (x.id === j.id ? { ...x, status } : x)) }); toast(status === 'open' ? 'Job reopened.' : 'Job closed. It no longer appears in search.'); } catch (e) { toast((e as Error).message, 'error'); }
  };
  const remove = async (j: JobItem) => {
    try { await api(`/jobs/${j.id}`, { method: 'DELETE' }); setData({ items: items.filter((x) => x.id !== j.id) }); toast('Job deleted.'); } catch (e) { toast((e as Error).message, 'error'); }
  };

  return (
    <>
      <PageHeader title="My jobs" sub="Open, close, edit and review applicants for every listing." action={<Link to="/employer/post" className="btn btn-primary"><FilePlus2 size={18} />Post a job</Link>} />
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 !rounded-[22px]" />)}</div> : items.length === 0 ? (
        <Empty title="You have not posted any jobs" action={<Link to="/employer/post" className="btn btn-dark">Post a job</Link>}>Your listings will appear here.</Empty>
      ) : (
        <ul className="space-y-3">
          {items.map((j) => (
            <li key={j.id} className="surface flex flex-wrap items-center gap-x-6 gap-y-4 p-5">
              <div className="min-w-0 flex-1 basis-64">
                <div className="flex flex-wrap items-center gap-2"><Link to={`/jobs/${j.id}`} className="text-lg font-semibold tracking-[-0.02em] hover:underline">{j.title}</Link><span className={`chip font-semibold ${j.status === 'open' ? 'tone-ok' : 'tone-mute'}`}>{j.status === 'open' ? 'Open' : 'Closed'}</span></div>
                <p className="mt-1 text-sm text-ink-3">{j.type} &middot; {j.location} &middot; {salaryText(j)} &middot; posted {dateText(j.createdAt)}</p>
              </div>
              <div className="flex gap-6 text-center"><div><p className="tnum font-display text-2xl font-bold">{j.applicants}</p><p className="text-xs text-ink-3">applicants</p></div><div><p className="tnum font-display text-2xl font-bold">{j.views}</p><p className="text-xs text-ink-3">views</p></div></div>
              <div className="flex flex-wrap gap-2">
                <Link to={`/employer/jobs/${j.id}/applicants`} className="btn btn-dark btn-sm"><Users size={16} />Applicants</Link>
                <Link to={`/employer/post/${j.id}`} className="btn btn-soft btn-sm"><Pencil size={15} />Edit</Link>
                <button className="btn btn-soft btn-sm" onClick={() => toggle(j)}>{j.status === 'open' ? 'Close' : 'Reopen'}</button>
                <ConfirmButton label="Delete" confirmText="Confirm delete" onConfirm={() => remove(j)} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
