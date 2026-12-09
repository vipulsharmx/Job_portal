import { Link } from 'react-router-dom';
import { FilePlus2 } from 'lucide-react';
import { PageHeader } from '@/components/Layouts';
import { BarSeries, Empty, ErrorState, HBars, Skeleton, StatTile } from '@/components/ui';
import { useAuth } from '@/context/Auth';
import { api } from '@/lib/api';
import { useAsync, usePageTitle } from '@/lib/hooks';

interface Stats { jobs: number; open: number; applicants: number; views: number; hired: number; byStatus: Record<string, number>; series: { date: string; count: number }[]; top: { id: string; title: string; status: string; applicants: number; views: number }[] }

export default function EmployerOverview() {
  usePageTitle('Hiring overview');
  const { user, company } = useAuth();
  const { data, loading, error, reload } = useAsync((s) => api<Stats>('/employer/stats', { signal: s }));

  return (
    <>
      <PageHeader title={company?.name ?? 'Hiring overview'} sub={`Welcome back, ${user?.name.split(' ')[0]}. Here is how your hiring is going.`} action={<Link to="/employer/post" className="btn btn-primary"><FilePlus2 size={18} />Post a job</Link>} />
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {loading || !data ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 !rounded-[22px]" />) : (
              <>
                <StatTile label="Active jobs" value={data.open} sub={`${data.jobs} listed in total`} />
                <StatTile label="Applicants" value={data.applicants} sub="across all jobs" />
                <StatTile label="Job views" value={data.views.toLocaleString('en-IN')} sub="by seekers" />
                <StatTile label="Offers made" value={data.hired} sub="candidates offered" accent />
              </>
            )}
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <section className="surface p-6" aria-labelledby="trend">
              <h2 id="trend" className="text-2xl font-semibold tracking-[-0.03em]">Applications, last 14 days</h2>
              <p className="mb-6 mt-1 text-sm text-ink-3">New applications received each day.</p>
              {loading || !data ? <Skeleton className="h-52" /> : <BarSeries label="Applications per day" data={data.series.map((d) => ({ label: new Date(d.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), value: d.count }))} />}
            </section>
            <section className="surface p-6" aria-labelledby="funnel">
              <h2 id="funnel" className="mb-5 text-2xl font-semibold tracking-[-0.03em]">Hiring pipeline</h2>
              {loading || !data ? <Skeleton className="h-52" /> : <HBars data={Object.entries(data.byStatus).map(([label, value]) => ({ label, value }))} />}
            </section>
          </div>

          <section className="surface mt-4 p-6" aria-labelledby="top">
            <h2 id="top" className="mb-4 text-2xl font-semibold tracking-[-0.03em]">Your jobs by applicants</h2>
            {loading || !data ? <Skeleton className="h-40" /> : data.top.length === 0 ? <Empty title="No jobs yet" action={<Link to="/employer/post" className="btn btn-dark">Post your first job</Link>}>Post a job to start receiving applications.</Empty> : (
              <ul className="divide-y divide-line">
                {data.top.map((j) => (
                  <li key={j.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-0 flex-1"><p className="truncate font-semibold">{j.title}</p><p className="text-sm text-ink-3">{j.views} views</p></div>
                    <span className={`chip font-semibold ${j.status === 'open' ? 'tone-ok' : 'tone-mute'}`}>{j.status === 'open' ? 'Open' : 'Closed'}</span>
                    <span className="tnum w-24 text-right text-sm font-semibold">{j.applicants} applicants</span>
                    <Link to={`/employer/jobs/${j.id}/applicants`} className="btn btn-soft btn-sm">Review</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
