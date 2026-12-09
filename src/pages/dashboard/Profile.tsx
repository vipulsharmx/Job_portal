import { useEffect, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { PageHeader } from '@/components/Layouts';
import { Field, TagInput } from '@/components/ui';
import { useAuth } from '@/context/Auth';
import { useToast } from '@/context/Toast';
import { api, ApiError } from '@/lib/api';
import { profileCompleteness } from '@/lib/format';
import { usePageTitle } from '@/lib/hooks';
import type { User } from '@/lib/types';

export default function Profile() {
  usePageTitle('My profile');
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState(() => ({ name: user?.name ?? '', ...user!.profile, expectedLpa: user!.profile.expectedLpa as number | null }));
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => { setF((s) => ({ ...s, [k]: v })); setDirty(true); };
  const comp = profileCompleteness(f);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setErrors({});
    try {
      const r = await api<{ user: User }>('/profile', { method: 'PATCH', body: f });
      setUser(r.user); setDirty(false);
      toast('Profile saved.');
    } catch (err) {
      if (err instanceof ApiError) { setErrors(err.fields ?? {}); toast(err.message, 'error'); }
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="My profile" sub="A complete profile gets you better matches and more replies." />
      <form onSubmit={submit} className="grid items-start gap-4 lg:grid-cols-[1fr_300px]">
        <div className="surface space-y-5 p-6 md:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" htmlFor="pname" error={errors.name}><input id="pname" className="input" value={f.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" /></Field>
            <Field label="Headline" htmlFor="head" error={errors.headline}><input id="head" className="input" value={f.headline} onChange={(e) => set('headline', e.target.value)} placeholder="Full stack developer" /></Field>
            <Field label="Location" htmlFor="loc"><input id="loc" className="input" value={f.location} onChange={(e) => set('location', e.target.value)} autoComplete="address-level2" /></Field>
            <Field label="Phone" htmlFor="ph"><input id="ph" className="input" value={f.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" inputMode="tel" /></Field>
          </div>
          <Field label="Summary" htmlFor="sum" hint={`${f.summary.length}/1000`} error={errors.summary}><textarea id="sum" className="textarea" maxLength={1000} value={f.summary} onChange={(e) => set('summary', e.target.value)} placeholder="Two or three lines about what you do and what you want next." /></Field>
          <Field label="Skills" htmlFor="skills" hint="These power your match score on every job."><TagInput id="skills" value={f.skills} onChange={(v) => set('skills', v)} /></Field>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Experience (years)" htmlFor="exp"><input id="exp" type="number" min={0} max={50} step={0.5} className="input" value={f.experienceYears} onChange={(e) => set('experienceYears', Number(e.target.value))} inputMode="decimal" /></Field>
            <Field label="Expected salary (LPA)" htmlFor="lpa"><input id="lpa" type="number" min={0} className="input" value={f.expectedLpa ?? ''} onChange={(e) => set('expectedLpa', e.target.value === '' ? null : Number(e.target.value))} inputMode="decimal" /></Field>
            <Field label="Education" htmlFor="edu"><input id="edu" className="input" value={f.education} onChange={(e) => set('education', e.target.value)} placeholder="BCA, University" /></Field>
          </div>
          <Field label="Resume link" htmlFor="cv" hint="A Google Drive, Notion or portfolio link."><input id="cv" type="url" className="input" value={f.resumeLink} onChange={(e) => set('resumeLink', e.target.value)} placeholder="https://" inputMode="url" /></Field>
          <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl bg-surface-2 px-4"><input type="checkbox" checked={f.openToWork} onChange={(e) => set('openToWork', e.target.checked)} /><span className="font-medium">Open to work</span><span className="text-sm text-ink-3">Recruiters can see you are looking.</span></label>
          <button className="btn btn-primary btn-lg w-full sm:w-auto" disabled={busy} type="submit">{busy ? 'Saving...' : 'Save profile'}</button>
        </div>
        <aside className="surface p-6 lg:sticky lg:top-24">
          <h2 className="text-xl font-semibold tracking-[-0.02em]">Profile strength</h2>
          <p className="tnum mt-3 font-display text-6xl font-bold tracking-[-0.05em]">{comp.percent}<span className="text-2xl text-ink-3">%</span></p>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${comp.percent}%` }} /></div>
          <ul className="mt-5 space-y-2 text-sm">
            {comp.todo.length === 0 ? <li className="flex items-center gap-2 text-ok"><Check size={16} />Everything is filled in</li> : comp.todo.map((t) => <li key={t} className="flex items-center gap-2 text-ink-2"><span className="h-1.5 w-1.5 rounded-full bg-accent" />{t}</li>)}
          </ul>
        </aside>
      </form>
    </>
  );
}
