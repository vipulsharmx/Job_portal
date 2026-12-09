import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/Layouts';
import { Field, TagInput } from '@/components/ui';
import { useToast } from '@/context/Toast';
import { api, ApiError } from '@/lib/api';
import { useAsync, usePageTitle } from '@/lib/hooks';
import type { JobItem, Meta } from '@/lib/types';

const blank = {
  title: '', category: 'Engineering', type: 'Full-time', level: 'Mid', mode: 'Hybrid', location: '', salaryMin: 8, salaryMax: 15, expMin: 1, expMax: 3,
  openings: 1, deadline: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10), skills: [] as string[], summary: '', responsibilities: '', requirements: '',
};
const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean);

export default function PostJob() {
  const { id } = useParams();
  usePageTitle(id ? 'Edit job' : 'Post a job');
  const nav = useNavigate();
  const toast = useToast();
  const meta = useAsync((s) => api<Meta>('/meta', { signal: s })).data;
  const [f, setF] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof blank>(k: K, v: (typeof blank)[K]) => setF((s) => ({ ...s, [k]: v }));
  const intern = f.type === 'Internship';

  useEffect(() => {
    if (!id) { setF(blank); return; }
    api<{ job: JobItem }>(`/jobs/${id}`).then(({ job: j }) => setF({
      title: j.title, category: j.category, type: j.type, level: j.level, mode: j.mode, location: j.location, salaryMin: j.salaryMin, salaryMax: j.salaryMax, expMin: j.expMin, expMax: j.expMax,
      openings: j.openings, deadline: j.deadline.slice(0, 10), skills: j.skills, summary: j.summary, responsibilities: j.responsibilities.join('\n'), requirements: j.requirements.join('\n'),
    })).catch((e) => toast(e.message, 'error'));
  }, [id, toast]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setErrors({});
    const body = { ...f, responsibilities: lines(f.responsibilities), requirements: lines(f.requirements), deadline: new Date(f.deadline).toISOString() };
    try {
      await api(id ? `/jobs/${id}` : '/jobs', { method: id ? 'PUT' : 'POST', body });
      toast(id ? 'Job updated.' : 'Job published. Candidates can apply now.');
      nav('/employer/jobs');
    } catch (err) {
      if (err instanceof ApiError) { setErrors(err.fields ?? {}); toast(err.message, 'error'); }
    } finally { setBusy(false); }
  };

  const num = (k: 'salaryMin' | 'salaryMax' | 'expMin' | 'expMax' | 'openings') => (e: React.ChangeEvent<HTMLInputElement>) => set(k, Number(e.target.value));

  return (
    <>
      <Link to="/employer/jobs" className="mb-2 inline-flex min-h-11 items-center gap-2 pr-4 text-sm font-semibold text-ink-2 hover:text-ink"><ArrowLeft size={18} /> My jobs</Link>
      <PageHeader title={id ? 'Edit job' : 'Post a job'} sub="Clear titles, honest salaries and real skills get the best applicants." />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <section className="surface space-y-5 p-6 md:p-8">
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">The role</h2>
          <Field label="Job title" htmlFor="title" error={errors.title}><input id="title" className="input" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Frontend Engineer" aria-invalid={!!errors.title} /></Field>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Category" htmlFor="cat"><select id="cat" className="select" value={f.category} onChange={(e) => set('category', e.target.value)}>{(meta?.categories ?? [{ name: f.category }]).map((c) => <option key={c.name}>{c.name}</option>)}</select></Field>
            <Field label="Job type" htmlFor="type"><select id="type" className="select" value={f.type} onChange={(e) => set('type', e.target.value)}>{(meta?.types ?? [f.type]).map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Level" htmlFor="level"><select id="level" className="select" value={f.level} onChange={(e) => set('level', e.target.value)}>{(meta?.levels ?? [f.level]).map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Work mode" htmlFor="mode"><select id="mode" className="select" value={f.mode} onChange={(e) => set('mode', e.target.value)}>{(meta?.modes ?? [f.mode]).map((t) => <option key={t}>{t}</option>)}</select></Field>
          </div>
          <Field label="Location" htmlFor="loc" error={errors.location} hint="Use 'Remote (India)' for remote roles."><input id="loc" className="input" value={f.location} onChange={(e) => set('location', e.target.value)} placeholder="Jaipur" aria-invalid={!!errors.location} /></Field>
          <Field label="Summary" htmlFor="summary" error={errors.summary} hint={`${f.summary.length}/300 - shown on job cards`}><textarea id="summary" maxLength={300} className="textarea !min-h-24" value={f.summary} onChange={(e) => set('summary', e.target.value)} aria-invalid={!!errors.summary} /></Field>
        </section>

        <section className="surface space-y-5 p-6 md:p-8">
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">Pay and experience</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={intern ? 'Min stipend (Rs / month)' : 'Min salary (LPA)'} htmlFor="smin" error={errors.salaryMin}><input id="smin" type="number" min={0} className="input" value={f.salaryMin} onChange={num('salaryMin')} inputMode="numeric" /></Field>
            <Field label={intern ? 'Max stipend (Rs / month)' : 'Max salary (LPA)'} htmlFor="smax" error={errors.salaryMax}><input id="smax" type="number" min={0} className="input" value={f.salaryMax} onChange={num('salaryMax')} inputMode="numeric" aria-invalid={!!errors.salaryMax} /></Field>
            <Field label="Min experience (yrs)" htmlFor="emin"><input id="emin" type="number" min={0} className="input" value={f.expMin} onChange={num('expMin')} inputMode="numeric" /></Field>
            <Field label="Max experience (yrs)" htmlFor="emax" error={errors.expMax}><input id="emax" type="number" min={0} className="input" value={f.expMax} onChange={num('expMax')} inputMode="numeric" aria-invalid={!!errors.expMax} /></Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Openings" htmlFor="open"><input id="open" type="number" min={1} className="input" value={f.openings} onChange={num('openings')} inputMode="numeric" /></Field>
            <Field label="Apply before" htmlFor="dl" error={errors.deadline}><input id="dl" type="date" className="input" value={f.deadline} onChange={(e) => set('deadline', e.target.value)} /></Field>
          </div>
        </section>

        <section className="surface space-y-5 p-6 md:p-8">
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">Details candidates see</h2>
          <Field label="Required skills" htmlFor="skills" error={errors.skills} hint="Press Enter after each skill. Matching uses these."><TagInput id="skills" value={f.skills} onChange={(v) => set('skills', v)} /></Field>
          <Field label="Responsibilities" htmlFor="resp" error={errors.responsibilities} hint="One per line."><textarea id="resp" className="textarea" value={f.responsibilities} onChange={(e) => set('responsibilities', e.target.value)} placeholder={'Build and maintain customer-facing features\nReview code and mentor juniors'} /></Field>
          <Field label="Requirements" htmlFor="req" error={errors.requirements} hint="One per line."><textarea id="req" className="textarea" value={f.requirements} onChange={(e) => set('requirements', e.target.value)} placeholder={'3+ years of experience with React\nComfortable with TypeScript'} /></Field>
        </section>

        <div className="flex flex-wrap gap-3"><button className="btn btn-primary btn-lg" disabled={busy} type="submit">{busy ? 'Saving...' : id ? 'Save changes' : 'Publish job'}</button><Link to="/employer/jobs" className="btn btn-soft btn-lg">Cancel</Link></div>
      </form>
    </>
  );
}
