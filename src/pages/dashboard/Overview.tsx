import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHeader } from '@/components/Layouts';
import { CompanyMark, Empty, ErrorState, HBars, JobCardSkeleton, Skeleton, StatTile, StatusBadge } from '@/components/ui';
import { JobCard } from '@/components/JobCard';
import { useAuth } from '@/context/Auth';
import { api } from '@/lib/api';
import { profileCompleteness, timeAgo } from '@/lib/format';
import { useAsync, usePageTitle } from '@/lib/hooks';
import type { ApplicationItem, JobItem } from '@/lib/types';

export default function SeekerOverview() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const apps = useAsync((s) => api<{ items: ApplicationItem[] }>('/applications/mine', { signal: s }));
  const recs = useAsync((s) => api<{ items: JobItem[] }>('/recommendations', { signal: s }));
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const items = apps.data?.items ?? [];
  const count = (...s: string[]) => items.filter((a) => s.includes(a.status)).length;
  const comp = user ? profileCompleteness(user.profile) : { percent: 0, todo: [] };

  return (
    <>
      <PageHeader title={`${hello}, ${user?.name.split(' ')[0]}.`} sub="Here is where your job search stands today." action={<Link to="/jobs" className="btn btn-primary">Find more jobs <ArrowRight size={18} /></Link>} />

      {apps.error ? <ErrorState message={apps.error} onRetry={apps.reload} /> : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {apps.loading ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 !rounded-[22px]" />) : (
            <>
              <StatTile label="Applications" value={items.length} sub="sent so far" />
              <StatTile label="In progress" value={count('Under Review', 'Shortlisted')} sub="being reviewed" />
              <StatTile label="Interviews" value={count('Interview')} sub="scheduled" accent />
              <StatTile label="Offers" value={count('Offered')} sub="received" />
            </>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="surface p-6" aria-labelledby="recent">
          <div className="mb-4 flex items-center justify-between"><h2 id="recent" className="text-2xl font-semibold tracking-[-0.03em]">Recent applications</h2><Link to="/dashboard/applications" className="text-sm font-semibold underline underline-offset-4">View all</Link></div>
          {apps.loading ? <Skeleton className="h-48" /> : items.length === 0 ? <Empty title="No applications yet" action={<Link to="/jobs" className="btn btn-dark">Browse jobs</Link>}>Apply to a job and it will show up here.</Empty> : (
            <ul className="divide-y divide-line">
              {items.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <Link to={`/jobs/${a.jobId}`} className="flex min-h-16 items-center gap-4 py-3 hover:opacity-80">
                    <CompanyMark name={a.job.company.name} color={a.job.company.color} size={42} />
                    <div className="min-w-0 flex-1"><p className="truncate font-semibold">{a.job.title}</p><p className="truncate text-sm text-ink-3">{a.job.company.name} &middot; updated {timeAgo(a.updatedAt)}</p></div>
                    <StatusBadge status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-4">
          <section className="surface p-6" aria-labelledby="strength">
            <h2 id="strength" className="text-2xl font-semibold tracking-[-0.03em]">Profile strength</h2>
            <div className="mt-4 flex items-end gap-2"><span className="tnum font-display text-6xl font-bold tracking-[-0.05em]">{comp.percent}</span><span className="pb-2 text-xl font-semibold text-ink-3">%</span></div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={comp.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Profile completeness"><div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${comp.percent}%` }} /></div>
            {comp.todo.length > 0 ? <><ul className="mt-4 space-y-1 text-sm text-ink-2">{comp.todo.slice(0, 3).map((t) => <li key={t}>&bull; {t}</li>)}</ul><Link to="/dashboard/profile" className="btn btn-soft mt-4 w-full">Complete profile</Link></> : <p className="mt-4 text-sm text-ink-2">Your profile is complete. Recruiters can find you easily.</p>}
          </section>
          <section className="surface p-6" aria-labelledby="pipe">
            <h2 id="pipe" className="mb-4 text-2xl font-semibold tracking-[-0.03em]">Your pipeline</h2>
            <HBars data={['Applied', 'Under Review', 'Shortlisted', 'Interview', 'Offered', 'Rejected'].map((s) => ({ label: s, value: items.filter((a) => a.status === s).length }))} />
          </section>
        </div>
      </div>

      <section className="mt-10" aria-labelledby="rec">
        <h2 id="rec" className="mb-4 text-3xl font-bold tracking-[-0.04em]">Recommended for you</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {recs.loading ? Array.from({ length: 3 }, (_, i) => <JobCardSkeleton key={i} />) : (recs.data?.items ?? []).slice(0, 6).map((j, i) => <JobCard key={j.id} job={j} index={i} />)}
        </div>
      </section>
    </>
  );
}
