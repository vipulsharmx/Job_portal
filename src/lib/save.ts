import { useNavigate } from 'react-router-dom';
import { api } from './api';
import { useAuth } from '@/context/Auth';
import { useToast } from '@/context/Toast';
import type { JobItem } from './types';

/** Returns a handler that saves/unsaves a job and reports the new state via `update`. */
export function useSaveToggle(update: (id: string, saved: boolean) => void) {
  const { user } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  return async (job: JobItem) => {
    if (!user) { toast('Sign in to save jobs for later.', 'info'); nav('/login', { state: { from: `/jobs/${job.id}` } }); return; }
    if (user.role !== 'seeker') return;
    const next = !job.saved;
    update(job.id, next);
    try {
      await api(`/saved/${job.id}`, { method: next ? 'POST' : 'DELETE' });
      toast(next ? 'Saved to your list.' : 'Removed from saved jobs.', 'success');
    } catch (e) {
      update(job.id, !next);
      toast((e as Error).message, 'error');
    }
  };
}
