import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Bookmark, BookmarkCheck, Briefcase, CalendarClock, Check, Eye, Link2, MapPin, Users } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAsync, usePageTitle } from '@/lib/hooks';
import { dateText, expText, salaryText, timeAgo } from '@/lib/format';
import type { Company, JobItem } from '@/lib/types';
import { useAuth } from '@/context/Auth';
import { useToast } from '@/context/Toast';
import { CompanyMark, ErrorState, Modal, Skeleton, StatusBadge } from '@/components/ui';
import { JobCard } from '@/components/JobCard';

interface Detail { job: JobItem; company: Company; similar: JobItem[] }

function ApplyModal({ job, open, onClose, onDone }: { job: JobItem; open: boolean; onClose: () => void; onDone: () => void }) {
  const { user } = useAuth();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const toast = useToast();

  const submit = async () => {
    setBusy(true); setErr('');
    try {
      await api(`/jobs/${job.id}/apply`, { method: 'POST', body: { coverNote: note } });
      setSent(true); onDone();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Could not send your application.');
      toast((e as Error).message, 'error');
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={sent ? 'Application sent' : `Apply to ${job.company.name}`}>
      {sent ? (
        <div className="grid place-items-center py-6 text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="arch grid h-24 w-20 place-items-end justify-items-center bg-accent pb-4 text-accent-ink">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 0.45 }} /></svg>
          </motion.div>
          <p className="mt-5 text-lg font-semibold">You applied for {job.title}.</p>
          <p className="mt-1 max-w-sm text-ink-2">{job.company.name} will see your profile and cover note. We will notify you when the status changes.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2"><Link className="btn btn-dark" to="/dashboard/applications">Track application</Link><button className="btn btn-soft" onClick={onClose}>Keep browsing</button></div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3.5">
            <CompanyMark name={job.company.name} color={job.company.color} size={40} />
            <div className="min-w-0"><p className="truncate font-semibold">{job.title}</p><p className="text-sm text-ink-2">{job.company.name} &middot; {job.location}</p></div>
          </div>
          <div>
            <p className="label">Your profile will be shared</p>
            <p className="text-sm text-ink-2">{user?.name}{user?.profile.headline ? ` - ${user.profile.headline}` : ''}</p>
            {user && user.profile.skills.length > 0 ? <div className="mt-2 flex flex-wrap gap-1.5">{user.profile.skills.slice(0, 8).map((s) => <span key={s} className="chip">{s}</span>)}</div> : <p className="hint">Tip: add skills to your profile to stand out.</p>}
          </div>
          <div>
            <label className="label" htmlFor="note">Cover note <span className="font-normal text-ink-3">(optional)</span></label>
            <textarea id="note" className="textarea" maxLength={1200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Tell the team why you are a good fit for this role." />
            <p className="hint tnum">{note.length}/1200</p>
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-primary btn-lg w-full" onClick={submit} disabled={busy}>{busy ? 'Sending...' : 'Submit application'}</button>
        </div>
      )}
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="surface p-6 md:p-8"><h2 className="text-2xl font-semibold tracking-[-0.03em]">{title}</h2><div className="mt-4">{children}</div></section>;
}

const Bullets = ({ items }: { items: string[] }) => (
  <ul className="space-y-3">{items.map((t) => <li key={t} className="flex gap-3"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" /><span className="text-ink-2">{t}</span></li>)}</ul>
);

export default function JobDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const [applyOpen, setApplyOpen] = useState(false);
  const { data, loading, error, reload, setData } = useAsync((signal) => api<Detail>(`/jobs/${id}`, { signal }), [id]);
  usePageTitle(data?.job.title);

  if (error) return <div className="wrap py-16"><ErrorState message={error} onRetry={reload} /></div>;
  if (loading || !data) {
    return <div className="wrap space-y-6 py-10"><Skeleton className="h-6 w-32" /><Skeleton className="h-16 w-2/3" /><div className="grid gap-6 lg:grid-cols-[1fr_360px]"><Skeleton className="h-96" /><Skeleton className="h-72" /></div></div>;
  }
  const { job, company, similar } = data;
  const mine = new Set((user?.profile.skills ?? []).map((s) => s.toLowerCase()));

  const toggleSave = async () => {
    if (!user) return nav('/login', { state: { from: loc.pathname } });
    const next = !job.saved;
    setData({ ...data, job: { ...job, saved: next } });
    try { await api(`/saved/${job.id}`, { method: next ? 'POST' : 'DELETE' }); toast(next ? 'Saved to your list.' : 'Removed from saved jobs.'); } catch (e) { setData({ ...data, job }); toast((e as Error).message, 'error'); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(window.location.href); toast('Link copied.'); } catch { toast('Copy failed. Select the address bar instead.', 'error'); } };

  return (
    <div className="wrap pb-6 pt-4">
      <Link to="/jobs" className="inline-flex min-h-11 items-center gap-2 rounded-full pr-4 text-sm font-semibold text-ink-2 hover:text-ink"><ArrowLeft size={18} /> All jobs</Link>
      <header className="mt-3 flex flex-col gap-6 sm:flex-row sm:items-end">
        <CompanyMark name={company.name} color={company.color} size={88} />
        <div>
          <h1 className="text-[clamp(2.2rem,5vw,4.4rem)] font-bold tracking-[-0.05em]">{job.title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-ink-2">
            <Link to={`/companies/${company.slug}`} className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4">{company.name}</Link>
            <span className="flex items-center gap-1"><MapPin size={16} />{job.location}</span>
            <span>Posted {timeAgo(job.createdAt)}</span>
          </p>
        </div>
      </header>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_370px]">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[job.type, job.mode, job.level, job.category, expText(job)].map((c) => <span key={c} className="chip !min-h-9 px-4 text-sm">{c}</span>)}
          </div>
          <Section title="About the role"><p className="text-lg leading-relaxed text-ink-2">{job.summary}</p></Section>
          <Section title="What you will do"><Bullets items={job.responsibilities} /></Section>
          <Section title="What we are looking for"><Bullets items={job.requirements} /></Section>
          <Section title="Skills">
            <div className="flex flex-wrap gap-2">
              {job.skills.map((s) => {
                const has = mine.has(s.toLowerCase());
                return <span key={s} className={`chip !min-h-9 px-4 text-sm ${has ? 'tone-ok font-semibold' : ''}`}>{has && <Check size={14} strokeWidth={3} />}{s}</span>;
              })}
            </div>
            {user?.role === 'seeker' && <p className="hint mt-3">{job.match === null ? 'Add skills to your profile to see how well you match.' : `Green skills are on your profile. You match ${job.match}% of the skills listed.`}</p>}
          </Section>
          <Section title={`Perks at ${company.name}`}><div className="flex flex-wrap gap-2">{job.benefits.map((b) => <span key={b} className="chip chip-accent !min-h-9 px-4 text-sm">{b}</span>)}</div></Section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="surface p-6">
            <p className="text-sm text-ink-3">{job.period === 'month' ? 'Stipend' : 'Salary'}</p>
            <p className="tnum font-display text-4xl font-bold tracking-[-0.04em]">{salaryText(job)}</p>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-center gap-3"><Briefcase size={18} className="text-ink-3" /><dt className="sr-only">Experience</dt><dd>{expText(job)} experience</dd></div>
              <div className="flex items-center gap-3"><Users size={18} className="text-ink-3" /><dt className="sr-only">Openings</dt><dd>{job.openings} {job.openings === 1 ? 'opening' : 'openings'} &middot; {job.applicants} applied</dd></div>
              <div className="flex items-center gap-3"><CalendarClock size={18} className="text-ink-3" /><dt className="sr-only">Closes</dt><dd>Apply before {dateText(job.deadline)}</dd></div>
              <div className="flex items-center gap-3"><Eye size={18} className="text-ink-3" /><dt className="sr-only">Views</dt><dd>{job.views.toLocaleString('en-IN')} views</dd></div>
            </dl>
            <div className="mt-6 space-y-2">
              {job.appliedStatus ? (
                <div className="rounded-2xl bg-surface-2 p-4 text-center"><p className="text-sm text-ink-3">You applied for this job</p><div className="mt-2"><StatusBadge status={job.appliedStatus} /></div><Link to="/dashboard/applications" className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">View your applications</Link></div>
              ) : !user ? (
                <Link to="/login" state={{ from: loc.pathname }} className="btn btn-primary btn-lg w-full">Sign in to apply</Link>
              ) : user.role === 'seeker' ? (
                job.status === 'open' ? <button className="btn btn-primary btn-lg w-full" onClick={() => setApplyOpen(true)}>Apply now</button> : <p className="rounded-2xl bg-surface-2 p-4 text-center text-sm">This job is closed.</p>
              ) : (
                <p className="rounded-2xl bg-surface-2 p-4 text-center text-sm text-ink-2">You are signed in as {user.role === 'employer' ? 'an employer' : 'an admin'}. Only job seekers can apply.</p>
              )}
              <div className="flex gap-2">
                {user?.role !== 'employer' && user?.role !== 'admin' && <button className="btn btn-soft flex-1" onClick={toggleSave} aria-pressed={job.saved}>{job.saved ? <BookmarkCheck size={18} className="text-accent" /> : <Bookmark size={18} />}{job.saved ? 'Saved' : 'Save'}</button>}
                <button className="btn btn-soft flex-1" onClick={copy}><Link2 size={18} />Copy link</button>
              </div>
            </div>
          </div>
          <div className="surface p-6">
            <div className="flex items-center gap-4"><CompanyMark name={company.name} color={company.color} size={52} /><div><p className="font-semibold">{company.name}</p><p className="text-sm text-ink-3">{company.industry} &middot; {company.size} people</p></div></div>
            <p className="mt-4 text-sm leading-relaxed text-ink-2">{company.about}</p>
            <Link to={`/companies/${company.slug}`} className="btn btn-soft mt-4 w-full">View company</Link>
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-16" aria-labelledby="sim">
          <h2 id="sim" className="mb-5 text-3xl font-bold tracking-[-0.04em]">Similar jobs</h2>
          <div className="grid gap-4 md:grid-cols-3">{similar.map((j, i) => <JobCard key={j.id} job={j} index={i} />)}</div>
        </section>
      )}

      {user?.role === 'seeker' && <ApplyModal job={job} open={applyOpen} onClose={() => setApplyOpen(false)} onDone={() => setData({ ...data, job: { ...job, appliedStatus: 'Applied', applicants: job.applicants + 1 } })} />}
    </div>
  );
}
