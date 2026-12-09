import { Link } from 'react-router-dom';
import { ArchMark } from './Logo';

const cols = [
  { title: 'For job seekers', links: [['Browse jobs', '/jobs'], ['Browse companies', '/companies'], ['Create a profile', '/register'], ['Track applications', '/dashboard/applications']] },
  { title: 'For employers', links: [['Post a job', '/register?role=employer'], ['Manage listings', '/employer/jobs'], ['Review applicants', '/employer'], ['Sign in', '/login']] },
  { title: 'Rozgar', links: [['Remote jobs', '/jobs?mode=Remote'], ['Internships', '/jobs?type=Internship'], ['Jobs in Jaipur', '/jobs?location=Jaipur'], ['Fresher jobs', '/jobs?level=Fresher']] },
];

export function Footer() {
  return (
    <footer className="mt-32 overflow-hidden bg-field text-field-ink">
      <div className="wrap pt-16">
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
        <div className="mt-16 flex flex-wrap items-center justify-between gap-3 text-sm text-field-ink-2">
          <p>&copy; {new Date().getFullYear()} Rozgar. Project by Vipul Sharma, BCA, University of Technology, Jaipur.</p>
          <p>Company names and listings are fictional sample data.</p>
        </div>
      </div>
      <div className="wrap mt-4 flex select-none items-end gap-[1.5vw] overflow-hidden leading-none" aria-hidden>
        <ArchMark size={140} className="mb-[-2vw] w-[11vw] text-accent" door="var(--field)" />
        <span className="font-display font-bold tracking-[-0.06em] text-field-2" style={{ fontSize: 'min(26vw, 21rem)', lineHeight: 0.85, marginBottom: '-0.12em' }}>Rozgar</span>
      </div>
    </footer>
  );
}
