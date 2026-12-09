import { PageHeader } from '@/components/Layouts';
import { BarSeries, ErrorState, HBars, Skeleton, StatTile } from '@/components/ui';
import { api } from '@/lib/api';
import { useAsync, usePageTitle } from '@/lib/hooks';

interface Stats {
  users: number; seekers: number; employers: number; companies: number; jobs: number; openJobs: number; applications: number; storage: string;
  byStatus: Record<string, number>; series: { date: string; applications: number; jobs: number }[]; byCategory: { name: string; jobs: number }[];
}

export default function AdminOverview() {
  usePageTitle('Admin overview');
  const { data, loading, error, reload } = useAsync((s) => api<Stats>('/admin/stats', { signal: s }));
  return (
    <>
      <PageHeader title="Platform overview" sub="Everything happening across Rozgar, in one place." />
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {loading || !data ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 !rounded-[22px]" />) : (
              <>
                <StatTile label="Users" value={data.users} sub={`${data.seekers} seekers, ${data.employers} employers`} />
                <StatTile label="Companies" value={data.companies} sub="registered" />
                <StatTile label="Jobs" value={data.jobs} sub={`${data.openJobs} open now`} accent />
                <StatTile label="Applications" value={data.applications} sub="all time" />
              </>
            )}
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <section className="surface p-6" aria-labelledby="a1"><h2 id="a1" className="text-2xl font-semibold tracking-[-0.03em]">Applications, last 14 days</h2><div className="mt-6">{loading || !data ? <Skeleton className="h-52" /> : <BarSeries label="Applications per day" data={data.series.map((d) => ({ label: new Date(d.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), value: d.applications }))} />}</div></section>
            <section className="surface p-6" aria-labelledby="a2"><h2 id="a2" className="mb-5 text-2xl font-semibold tracking-[-0.03em]">Jobs by category</h2>{loading || !data ? <Skeleton className="h-52" /> : <HBars data={data.byCategory.slice(0, 8).map((c) => ({ label: c.name, value: c.jobs }))} />}</section>
          </div>
          <section className="surface mt-4 p-6" aria-labelledby="a3"><h2 id="a3" className="mb-5 text-2xl font-semibold tracking-[-0.03em]">Application outcomes</h2>{loading || !data ? <Skeleton className="h-40" /> : <HBars data={Object.entries(data.byStatus).map(([label, value]) => ({ label, value }))} />}</section>
          {data && <p className="mt-4 text-sm text-ink-3">Data storage: <strong className="text-ink-2">{data.storage}</strong></p>}
        </>
      )}
    </>
  );
}
