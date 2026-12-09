import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { PageHeader } from '@/components/Layouts';
import { CompanyMark, ConfirmButton, Empty, ErrorState, Skeleton, StatusBadge } from '@/components/ui';
import { useToast } from '@/context/Toast';
import { api } from '@/lib/api';
import { dateText, salaryText, timeAgo } from '@/lib/format';
import { useAsync, usePageTitle } from '@/lib/hooks';
import type { ApplicationItem, AppStatus } from '@/lib/types';

const STAGES: AppStatus[] = ['Applied', 'Under Review', 'Shortlisted', 'Interview', 'Offered'];

export function Pipeline({ status, history }: { status: AppStatus; history: { status: AppStatus; at: string }[] }) {
  const rejected = status === 'Rejected';
  const reached = rejected ? history.filter((h) => h.status !== 'Rejected').length - 1 : STAGES.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label={`Progress: ${status}`}>
      {STAGES.map((s, i) => {
        const done = i <= reached && !(rejected && i > reached);
        const current = i === reached && !rejected;
        return (
          <li key={s} className="min-w-0">
            <div className="flex items-center">
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-field-ink ${done ? (current ? 'bg-accent text-accent-ink' : 'bg-field') : 'bg-surface-3 text-transparent'}`}>{done ? <Check size={13} strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-ink-3" />}</span>
              {i < STAGES.length - 1 && <span className={`h-1 flex-1 rounded-full ${i < reached ? 'bg-field' : 'bg-surface-3'}`} />}
            </div>
            <p className={`mt-1.5 truncate text-[0.7rem] sm:text-xs ${current ? 'font-semibold text-ink' : 'text-ink-3'}`}>{s}</p>
          </li>
        );
      })}
      {rejected && <li className="col-span-5 mt-1 flex items-center gap-2 text-sm text-bad"><X size={15} />Not selected for this role</li>}
    </ol>
  );
}

export default function Applications() {
  usePageTitle('My applications');
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync((s) => api<{ items: ApplicationItem[] }>('/applications/mine', { signal: s }));
  const [filter, setFilter] = useState<'All' | AppStatus>('All');
  const items = data?.items ?? [];
  const shown = filter === 'All' ? items : items.filter((a) => a.status === filter);
  const filters: ('All' | AppStatus)[] = ['All', 'Applied', 'Under Review', 'Shortlisted', 'Interview', 'Offered', 'Rejected'];

  const withdraw = async (a: ApplicationItem) => {
    try { await api(`/applications/${a.id}`, { method: 'DELETE' }); setData({ items: items.filter((x) => x.id !== a.id) }); toast('Application withdrawn.'); } catch (e) { toast((e as Error).message, 'error'); }
  };

  return (
    <>
      <PageHeader title="My applications" sub="Every application and where it stands, newest activity first." />
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by status">
        {filters.map((f) => {
          const n = f === 'All' ? items.length : items.filter((a) => a.status === f).length;
          return <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${filter === f ? 'bg-ink text-bg' : 'bg-surface hover:bg-surface-2'}`}>{f} <span className="tnum opacity-60">{n}</span></button>;
        })}
      </div>

      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 !rounded-[22px]" />)}</div> : shown.length === 0 ? (
        <Empty title={filter === 'All' ? 'No applications yet' : `Nothing in "${filter}"`} action={<Link to="/jobs" className="btn btn-dark">Browse jobs</Link>}>Applications you send will be tracked here.</Empty>
      ) : (
        <ul className="space-y-3">
          {shown.map((a) => (
            <li key={a.id} className="surface p-5 md:p-6">
              <div className="flex flex-wrap items-start gap-4">
                <CompanyMark name={a.job.company.name} color={a.job.company.color} size={52} />
                <div className="min-w-0 flex-1">
                  <Link to={`/jobs/${a.jobId}`} className="text-xl font-semibold tracking-[-0.02em] hover:underline">{a.job.title}</Link>
                  <p className="text-ink-2">{a.job.company.name} &middot; {a.job.location} &middot; {salaryText(a.job)}</p>
                  <p className="mt-0.5 text-sm text-ink-3">Applied {dateText(a.createdAt)} &middot; updated {timeAgo(a.updatedAt)}</p>
                </div>
                <StatusBadge status={a.status} />
              </div>
              <div className="mt-5"><Pipeline status={a.status} history={a.history} /></div>
              {a.coverNote && <p className="mt-4 rounded-2xl bg-surface-2 p-3.5 text-sm text-ink-2">&ldquo;{a.coverNote}&rdquo;</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to={`/jobs/${a.jobId}`} className="btn btn-soft btn-sm">View job</Link>
                {!['Offered', 'Rejected'].includes(a.status) && <ConfirmButton label="Withdraw" confirmText="Tap again to withdraw" onConfirm={() => withdraw(a)} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
