import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Mail, MapPin } from 'lucide-react';
import { PageHeader } from '@/components/Layouts';
import { Empty, ErrorState, Modal, Skeleton, StatusBadge } from '@/components/ui';
import { useToast } from '@/context/Toast';
import { api } from '@/lib/api';
import { dateText, initials, timeAgo } from '@/lib/format';
import { useAsync, usePageTitle } from '@/lib/hooks';
import type { AppStatus, JobItem, Profile } from '@/lib/types';

interface Row { id: string; status: AppStatus; coverNote: string; createdAt: string; history: { status: AppStatus; at: string }[]; match: number; candidate: Profile & { id: string; name: string; email: string } }
const STATUSES: AppStatus[] = ['Applied', 'Under Review', 'Shortlisted', 'Interview', 'Offered', 'Rejected'];

export default function Applicants() {
  const { id } = useParams();
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync((s) => api<{ job: JobItem; items: Row[] }>(`/employer/jobs/${id}/applicants`, { signal: s }), [id]);
  usePageTitle(data ? `Applicants: ${data.job.title}` : 'Applicants');
  const [filter, setFilter] = useState<'All' | AppStatus>('All');
  const [open, setOpen] = useState<Row | null>(null);
  const items = data?.items ?? [];
  const shown = filter === 'All' ? items : items.filter((r) => r.status === filter);

  const setStatus = async (r: Row, status: AppStatus) => {
    if (status === r.status) return;
    const prev = data;
    const patch = (x: Row) => (x.id === r.id ? { ...x, status, history: [...x.history, { status, at: new Date().toISOString() }] } : x);
    setData(data && { ...data, items: data.items.map(patch) });
    setOpen((o) => (o && o.id === r.id ? patch(o) : o));
    try { await api(`/applications/${r.id}/status`, { method: 'PATCH', body: { status } }); toast(`${r.candidate.name.split(' ')[0]} moved to ${status}. They have been notified.`); } catch (e) { setData(prev); toast((e as Error).message, 'error'); }
  };

  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <>
      <Link to="/employer/jobs" className="mb-2 inline-flex min-h-11 items-center gap-2 pr-4 text-sm font-semibold text-ink-2 hover:text-ink"><ArrowLeft size={18} /> My jobs</Link>
      <PageHeader title={data?.job.title ?? 'Applicants'} sub={data ? `${items.length} ${items.length === 1 ? 'applicant' : 'applicants'}, ranked by skill match. Change a status and the candidate is notified.` : undefined} />
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by status">
        {(['All', ...STATUSES] as const).map((f) => {
          const n = f === 'All' ? items.length : items.filter((a) => a.status === f).length;
          return <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${filter === f ? 'bg-ink text-bg' : 'bg-surface hover:bg-surface-2'}`}>{f} <span className="tnum opacity-60">{n}</span></button>;
        })}
      </div>

      {loading ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 !rounded-[22px]" />)}</div> : shown.length === 0 ? <Empty title="No applicants here">Candidates who apply will show up in this list.</Empty> : (
        <ul className="space-y-3">
          {shown.map((r) => (
            <li key={r.id} className="surface flex flex-wrap items-center gap-x-5 gap-y-3 p-4 md:p-5">
              <button className="flex min-w-0 flex-1 basis-60 items-center gap-4 text-left" onClick={() => setOpen(r)} aria-label={`View ${r.candidate.name}'s application`}>
                <span className="arch grid h-14 w-12 shrink-0 place-items-end justify-items-center bg-field pb-2 font-display font-bold text-field-ink">{initials(r.candidate.name)}</span>
                <span className="min-w-0"><span className="block truncate font-semibold">{r.candidate.name}</span><span className="block truncate text-sm text-ink-3">{r.candidate.headline || 'No headline'} &middot; {r.candidate.experienceYears} yrs</span><span className="block text-xs text-ink-3">Applied {timeAgo(r.createdAt)}</span></span>
              </button>
              <div className="text-center"><p className="tnum font-display text-2xl font-bold">{r.match}%</p><p className="text-xs text-ink-3">skill match</p></div>
              <label className="flex items-center gap-2"><span className="sr-only">Status for {r.candidate.name}</span>
                <select className="select !min-h-11 !w-auto !rounded-full font-semibold" value={r.status} onChange={(e) => setStatus(r, e.target.value as AppStatus)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
              </label>
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.candidate.name ?? ''} wide>
        {open && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3"><StatusBadge status={open.status} /><span className="chip tone-ok font-semibold">{open.match}% skill match</span><span className="text-sm text-ink-3">Applied {dateText(open.createdAt)}</span></div>
            <p className="text-ink-2">{open.candidate.headline}</p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-2">
              <a className="flex items-center gap-2 hover:text-ink" href={`mailto:${open.candidate.email}`}><Mail size={16} />{open.candidate.email}</a>
              {open.candidate.location && <span className="flex items-center gap-2"><MapPin size={16} />{open.candidate.location}</span>}
              {open.candidate.resumeLink && <a className="flex items-center gap-2 underline underline-offset-4" href={open.candidate.resumeLink} target="_blank" rel="noreferrer"><ExternalLink size={16} />Resume</a>}
            </div>
            {open.candidate.summary && <p className="rounded-2xl bg-surface-2 p-4 text-ink-2">{open.candidate.summary}</p>}
            <div><p className="label">Skills</p><div className="flex flex-wrap gap-1.5">{open.candidate.skills.map((s) => <span key={s} className={`chip ${data?.job.skills.map((k) => k.toLowerCase()).includes(s.toLowerCase()) ? 'tone-ok font-semibold' : ''}`}>{s}</span>)}</div></div>
            <div className="grid gap-3 text-sm sm:grid-cols-2"><div><p className="label">Education</p><p className="text-ink-2">{open.candidate.education || 'Not provided'}</p></div><div><p className="label">Expected salary</p><p className="text-ink-2">{open.candidate.expectedLpa ? `₹${open.candidate.expectedLpa} LPA` : 'Not provided'}</p></div></div>
            {open.coverNote && <div><p className="label">Cover note</p><p className="text-ink-2">&ldquo;{open.coverNote}&rdquo;</p></div>}
            <div><p className="label">History</p><ol className="space-y-1.5 text-sm text-ink-2">{open.history.map((h, i) => <li key={i} className="flex justify-between gap-3"><span>{h.status}</span><span className="text-ink-3">{dateText(h.at)}</span></li>)}</ol></div>
            <div><p className="label">Move to</p><div className="flex flex-wrap gap-2">{STATUSES.map((s) => <button key={s} onClick={() => setStatus(open, s)} className={`btn btn-sm ${open.status === s ? 'btn-dark' : s === 'Rejected' ? 'btn-danger' : 'btn-soft'}`}>{s}</button>)}</div></div>
          </div>
        )}
      </Modal>
    </>
  );
}
