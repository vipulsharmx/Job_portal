import { Link } from 'react-router-dom';
import { ArchMark } from './Logo';

const cols = [
  { title: 'For job seekers', links: [['Browse jobs', '/jobs'], ['Browse companies', '/companies'], ['Create a profile', '/register'], ['Track applications', '/dashboard/applications']] },
  { title: 'For employers', links: [['Post a job', '/register?role=employer'], ['Manage listings', '/employer/jobs'], ['Review applicants', '/employer'], ['Sign in', '/login']] },
  { title: 'Rozgar', links: [['Remote jobs', '/jobs?mode=Remote'], ['Internships', '/jobs?type=Internship'], ['Jobs in Jaipur', '/jobs?location=Jaipur'], ['Fresher jobs', '/jobs?level=Fresher']] },
];

// Doors of different heights that rise out of the footer, so the light page blends into the dark one.
const DOORS = [28, 56, 38, 76, 46, 64, 34, 52, 42];

export function Footer() {
  return (
    <div className="mt-24 md:mt-32">
      <div className="wrap flex items-end gap-2 sm:gap-3" aria-hidden>
        {DOORS.map((h, i) => (
          <span key={i} className={`arch block flex-1 bg-field ${i > 5 ? 'hidden sm:block' : ''}`} style={{ height: h }} />
        ))}
      </div>
      <footer className="bg-field text-field-ink">
        <div className="wrap pt-14 md:pt-16">
          <div className="grid gap-12 md:grid-cols-[1.3fr_repeat(3,1fr)]">
            <div>
              <p className="max-w-xs font-display text-3xl font-semibold leading-tight tracking-tight">Every opening is a door. Walk through the right one.</p>
              <p className="mt-5 max-w-xs text-sm text-field-ink-2">A full-stack job portal built with React, TypeScript and Express.</p>
            </div>
            {cols.map((c) => (
              <div key={c.title}>
                <h3 className="font-sans text-sm font-semibold tracking-normal text-field-ink-2">{c.title}</h3>
                <ul className="mt-4 space-y-1">
                  {c.links.map(([label, to]) => (
                    <li key={label}><Link to={to} className="flex min-h-9 items-center text-[0.95rem] hover:text-accent">{label}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-14 flex flex-wrap items-center justify-between gap-3 text-sm text-field-ink-2">
            <p>&copy; {new Date().getFullYear()} Rozgar. Project by Vipul Sharma, BCA, University of Technology, Jaipur.</p>
            <p>Company names and listings are fictional sample data.</p>
          </div>
        </div>

        {/* Closing wordmark: sized in em so the arch and the letters always stay together and are never cropped. */}
        <div className="wrap select-none pb-6 pt-10 md:pb-10 md:pt-14" aria-hidden>
          <div className="flex items-end gap-[0.06em] font-display font-bold leading-none tracking-[-0.06em] text-field-2" style={{ fontSize: 'min(23vw, 21rem)' }}>
            <ArchMark className="mb-[0.2em] h-[0.72em] w-auto text-accent" door="var(--field)" />
            <span className="pb-[0.04em]">Rozgar</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
