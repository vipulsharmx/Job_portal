import { useState, type FormEvent } from 'react';
import { PageHeader } from '@/components/Layouts';
import { CompanyMark, Field, TagInput } from '@/components/ui';
import { useAuth } from '@/context/Auth';
import { useToast } from '@/context/Toast';
import { api, ApiError } from '@/lib/api';
import { usePageTitle } from '@/lib/hooks';

export default function CompanySettings() {
  usePageTitle('Company profile');
  const { company, refresh } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ tagline: company?.tagline ?? '', about: company?.about ?? '', website: company?.website ?? '', industry: company?.industry ?? '', size: company?.size ?? '', location: company?.location ?? '', perks: company?.perks ?? [] });
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));
  if (!company) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await api('/employer/company', { method: 'PATCH', body: f }); await refresh(); toast('Company profile saved.'); } catch (err) { toast(err instanceof ApiError ? err.message : 'Could not save.', 'error'); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Company profile" sub="This is what candidates see on your company page and job listings." />
      <form onSubmit={submit} className="grid items-start gap-4 lg:grid-cols-[1fr_280px]">
        <div className="surface space-y-5 p-6 md:p-8">
          <Field label="Tagline" htmlFor="tag"><input id="tag" className="input" value={f.tagline} onChange={(e) => set('tagline', e.target.value)} maxLength={140} /></Field>
          <Field label="About" htmlFor="about" hint={`${f.about.length}/1200`}><textarea id="about" className="textarea" maxLength={1200} value={f.about} onChange={(e) => set('about', e.target.value)} /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Industry" htmlFor="ind"><input id="ind" className="input" value={f.industry} onChange={(e) => set('industry', e.target.value)} /></Field>
            <Field label="Team size" htmlFor="size"><select id="size" className="select" value={f.size} onChange={(e) => set('size', e.target.value)}>{['1-50', '51-200', '201-500', '501-1000', '1001-5000'].map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Headquarters" htmlFor="hq"><input id="hq" className="input" value={f.location} onChange={(e) => set('location', e.target.value)} /></Field>
            <Field label="Website" htmlFor="web"><input id="web" type="url" className="input" value={f.website} onChange={(e) => set('website', e.target.value)} placeholder="https://" inputMode="url" /></Field>
          </div>
          <Field label="Perks and benefits" htmlFor="perks" hint="Shown on every job you post."><TagInput id="perks" value={f.perks} onChange={(v) => set('perks', v)} placeholder="Health cover, flexible hours..." /></Field>
          <button className="btn btn-primary btn-lg" disabled={busy} type="submit">{busy ? 'Saving...' : 'Save company'}</button>
        </div>
        <aside className="surface flex flex-col items-center p-8 text-center"><CompanyMark name={company.name} color={company.color} size={96} /><p className="mt-4 text-xl font-semibold">{company.name}</p><p className="text-sm text-ink-3">{f.industry} &middot; {f.location}</p></aside>
      </form>
    </>
  );
}
