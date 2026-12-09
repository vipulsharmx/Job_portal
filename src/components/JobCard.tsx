import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Bookmark, BookmarkCheck, Clock, MapPin } from 'lucide-react';
import { CompanyMark, StatusBadge } from './ui';
import { expText, salaryText, timeAgo } from '@/lib/format';
import { useAuth } from '@/context/Auth';
import type { JobItem } from '@/lib/types';

export function JobCard({ job, onToggleSave, index = 0 }: { job: JobItem; onToggleSave?: (job: JobItem) => void; index?: number }) {
  const { user } = useAuth();
  const canSave = user?.role === 'seeker' || !user;
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -5% 0px' }}
      transition={{ duration: 0.55, delay: Math.min(index, 5) * 0.06, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      className="surface group relative flex flex-col gap-4 p-5 transition-colors hover:bg-surface"
    >
      <div className="flex items-start gap-4">
        <CompanyMark name={job.company.name} color={job.company.color} size={48} />
        <div className="min-w-0 flex-1 pr-10">
          <h3 className="text-[1.15rem] font-semibold leading-snug tracking-[-0.02em]">
            <Link to={`/jobs/${job.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
              {job.title}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-sm text-ink-2">{job.company.name}</p>
        </div>
        {canSave && (
          <button
            className="icon-btn absolute right-3 top-3 z-10"
            aria-label={job.saved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
            aria-pressed={job.saved}
            onClick={() => onToggleSave?.(job)}
          >
            {job.saved ? <BookmarkCheck size={20} className="text-accent" /> : <Bookmark size={20} className="text-ink-3" />}
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="chip">{job.type}</span>
        <span className="chip">{job.mode}</span>
        <span className="chip">{expText(job)}</span>
        {job.appliedStatus && <StatusBadge status={job.appliedStatus} />}
        {job.match !== null && job.match >= 50 && !job.appliedStatus && <span className="chip tone-ok font-semibold">{job.match}% match</span>}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        <span className="font-semibold tnum">{salaryText(job)}</span>
        <span className="flex items-center gap-3 text-ink-3">
          <span className="flex items-center gap-1"><MapPin size={14} aria-hidden />{job.location}</span>
          <span className="flex items-center gap-1"><Clock size={14} aria-hidden />{timeAgo(job.createdAt)}</span>
        </span>
      </div>
    </motion.article>
  );
}
