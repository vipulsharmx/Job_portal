import type { JobItem } from './types';

export function salaryText(j: Pick<JobItem, 'salaryMin' | 'salaryMax' | 'period'>) {
  if (j.period === 'month') return `₹${(j.salaryMin / 1000).toFixed(0)}-${(j.salaryMax / 1000).toFixed(0)}K / month`;
  return `₹${j.salaryMin}-${j.salaryMax} LPA`;
}

export function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  const d = Math.floor(s / 86400);
  if (d < 30) return d === 1 ? 'Yesterday' : `${d} days ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export const dateText = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const initials = (name: string) => {
  const parts = name.replace(/[^A-Za-z ]/g, '').trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? parts[0]?.[1] ?? '')).toUpperCase();
};

export const expText = (j: Pick<JobItem, 'expMin' | 'expMax'>) => (j.expMax === 0 ? 'Freshers' : j.expMin === 0 ? `Up to ${j.expMax} yrs` : `${j.expMin}-${j.expMax} yrs`);

export const plural = (n: number, one: string, many = one + 's') => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;

export const statusTone: Record<string, string> = {
  Applied: 'tone-mute', 'Under Review': 'tone-info', Shortlisted: 'tone-warn', Interview: 'tone-warn', Offered: 'tone-ok', Rejected: 'tone-bad',
};

export function profileCompleteness(p: { headline: string; location: string; phone: string; summary: string; skills: string[]; education: string; expectedLpa: number | null; resumeLink: string }) {
  const checks: [string, boolean][] = [
    ['Add a headline', !!p.headline], ['Add your location', !!p.location], ['Add a phone number', !!p.phone],
    ['Write a short summary', p.summary.length >= 30], ['List at least 3 skills', p.skills.length >= 3],
    ['Add your education', !!p.education], ['Set expected salary', p.expectedLpa !== null], ['Link your resume', !!p.resumeLink],
  ];
  return { percent: Math.round((checks.filter(([, ok]) => ok).length / checks.length) * 100), todo: checks.filter(([, ok]) => !ok).map(([t]) => t) };
}
