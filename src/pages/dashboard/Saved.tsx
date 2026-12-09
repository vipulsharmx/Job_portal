import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/Layouts';
import { JobCard } from '@/components/JobCard';
import { Empty, ErrorState, JobCardSkeleton } from '@/components/ui';
import { useToast } from '@/context/Toast';
import { api } from '@/lib/api';
import { useAsync, usePageTitle } from '@/lib/hooks';
import type { JobItem } from '@/lib/types';

export default function Saved() {
  usePageTitle('Saved jobs');
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync((s) => api<{ items: JobItem[] }>('/saved', { signal: s }));

  const unsave = async (job: JobItem) => {
    const prev = data;
    setData({ items: (data?.items ?? []).filter((j) => j.id !== job.id) });
    try { await api(`/saved/${job.id}`, { method: 'DELETE' }); toast('Removed from saved jobs.'); } catch (e) { setData(prev); toast((e as Error).message, 'error'); }
  };

  return (
    <>
      <PageHeader title="Saved jobs" sub="Roles you bookmarked to come back to." />
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <JobCardSkeleton key={i} />)}</div> : (data?.items.length ?? 0) === 0 ? (
        <Empty title="No saved jobs" action={<Link to="/jobs" className="btn btn-dark">Browse jobs</Link>}>Tap the bookmark on any job to save it here.</Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{data!.items.map((j, i) => <JobCard key={j.id} job={j} index={i} onToggleSave={unsave} />)}</div>
      )}
    </>
  );
}
