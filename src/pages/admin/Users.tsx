import { useState } from 'react';
import { Search } from 'lucide-react';
import { PageHeader } from '@/components/Layouts';
import { ErrorState, Skeleton } from '@/components/ui';
import { useToast } from '@/context/Toast';
import { api } from '@/lib/api';
import { dateText } from '@/lib/format';
import { useAsync, usePageTitle } from '@/lib/hooks';
import type { User } from '@/lib/types';

type Row = User & { company?: string | null };

export default function AdminUsers() {
  usePageTitle('Users');
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync((s) => api<{ items: Row[] }>('/admin/users', { signal: s }));
  const [q, setQ] = useState('');
  const [role, setRole] = useState('all');
  const rows = (data?.items ?? []).filter((u) => (role === 'all' || u.role === role) && (u.name + u.email).toLowerCase().includes(q.toLowerCase()));

  const block = async (u: Row) => {
    try {
      const r = await api<{ user: Row }>(`/admin/users/${u.id}/block`, { method: 'PATCH' });
      setData({ items: (data?.items ?? []).map((x) => (x.id === u.id ? { ...x, blocked: r.user.blocked } : x)) });
      toast(r.user.blocked ? `${u.name} suspended.` : `${u.name} reactivated.`);
    } catch (e) { toast((e as Error).message, 'error'); }
  };

  return (
    <>
      <PageHeader title="Users" sub="Search accounts and suspend anyone who breaks the rules." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <label className="flex min-h-12 flex-1 items-center gap-3 rounded-full bg-surface px-5"><Search size={18} className="text-ink-3" /><span className="sr-only">Search users</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" className="w-full bg-transparent py-2.5 outline-none placeholder:text-ink-3" /></label>
        <div className="flex gap-1 rounded-full bg-surface p-1" role="group" aria-label="Role">{['all', 'seeker', 'employer', 'admin'].map((r) => <button key={r} aria-pressed={role === r} onClick={() => setRole(r)} className={`min-h-10 rounded-full px-4 text-sm font-semibold capitalize ${role === r ? 'bg-ink text-bg' : 'text-ink-2'}`}>{r}</button>)}</div>
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <Skeleton className="h-96 !rounded-[22px]" /> : (
        <div className="surface overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="text-ink-3"><th scope="col" className="px-5 py-4 font-medium">User</th><th scope="col" className="px-3 py-4 font-medium">Role</th><th scope="col" className="px-3 py-4 font-medium">Joined</th><th scope="col" className="px-3 py-4 font-medium">Status</th><th scope="col" className="px-5 py-4 text-right font-medium">Action</th></tr></thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} className="border-t border-line">
                  <td className="px-5 py-3"><p className="font-semibold">{u.name}</p><p className="text-ink-3">{u.email}{u.company ? ` · ${u.company}` : ''}</p></td>
                  <td className="px-3 py-3 capitalize">{u.role}</td>
                  <td className="px-3 py-3 text-ink-2">{dateText(u.createdAt)}</td>
                  <td className="px-3 py-3"><span className={`chip font-semibold ${u.blocked ? 'tone-bad' : 'tone-ok'}`}>{u.blocked ? 'Suspended' : 'Active'}</span></td>
                  <td className="px-5 py-3 text-right">{u.role !== 'admin' && <button className={`btn btn-sm ${u.blocked ? 'btn-soft' : 'btn-danger'}`} onClick={() => block(u)}>{u.blocked ? 'Reactivate' : 'Suspend'}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="px-5 py-10 text-center text-ink-3">No users match.</p>}
        </div>
      )}
    </>
  );
}
