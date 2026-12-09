import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Briefcase, Eye, EyeOff, Search, ShieldCheck } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { usePageTitle } from '@/lib/hooks';
import { homeFor, useAuth } from '@/context/Auth';
import { useToast } from '@/context/Toast';
import { Field } from '@/components/ui';
import { ArchMark } from '@/components/Logo';

function Shell({ title, sub, children, side }: { title: string; sub: string; children: ReactNode; side: ReactNode }) {
  return (
    <div className="wrap grid items-stretch gap-6 pb-4 pt-4 lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="relative hidden overflow-hidden rounded-[36px] bg-field p-10 text-field-ink lg:flex lg:flex-col lg:justify-between">
        <ArchMark size={64} className="text-accent" door="var(--field)" />
        <div className="arch absolute -bottom-2 right-8 h-[62%] w-[52%] bg-field-2" aria-hidden />
        <div className="relative max-w-sm">{side}</div>
      </aside>
      <div className="mx-auto w-full max-w-xl py-6 lg:py-14">
        <h1 className="text-[clamp(2.4rem,5vw,4rem)] font-bold tracking-[-0.05em]">{title}</h1>
        <p className="mt-3 text-ink-2">{sub}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}

function PasswordInput({ id, value, onChange, error, autoComplete }: { id: string; value: string; onChange: (v: string) => void; error?: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? 'text' : 'password'} className="input !pr-14" value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} required />
      <button type="button" className="icon-btn absolute right-1 top-1 !h-10 !w-10" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={19} /> : <Eye size={19} />}</button>
    </div>
  );
}

const DEMOS = [
  { label: 'Job seeker', email: 'seeker@demo.in', icon: Search },
  { label: 'Employer', email: 'hr@demo.in', icon: Briefcase },
  { label: 'Admin', email: 'admin@demo.in', icon: ShieldCheck },
];

export function Login() {
  usePageTitle('Sign in');
  const { user, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const from = (loc.state as { from?: string } | null)?.from;

  if (user) return <Navigate to={from ?? homeFor(user.role)} replace />;

  const run = async (e: string, p: string) => {
    setBusy(true); setError('');
    try {
      const u = await login(e, p);
      toast(`Welcome back, ${u.name.split(' ')[0]}.`);
      nav(from ?? homeFor(u.role), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in.');
    } finally { setBusy(false); }
  };
  const submit = (e: FormEvent) => { e.preventDefault(); void run(email, password); };

  return (
    <Shell
      title="Welcome back."
      sub="Sign in to continue your search, or manage your hiring."
      side={<><p className="font-display text-4xl font-semibold leading-[1.05] tracking-[-0.04em]">The next door is already open.</p><p className="mt-5 text-field-ink-2">Pick up where you left off: saved jobs, live applications and fresh matches are waiting.</p></>}
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Email" htmlFor="email"><input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" required placeholder="you@example.com" /></Field>
        <Field label="Password" htmlFor="password" error={error}><PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" error={error} /></Field>
        <button className="btn btn-primary btn-lg w-full" disabled={busy} type="submit">{busy ? 'Signing in...' : 'Sign in'}</button>
      </form>
      <p className="mt-6 text-center text-ink-2">New to Rozgar? <Link to="/register" state={loc.state} className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4">Create an account</Link></p>

      <div className="mt-10 rounded-[26px] bg-surface p-5">
        <p className="font-semibold">Presenting the project? Try a demo account</p>
        <p className="mt-1 text-sm text-ink-2">One tap signs you in with sample data already in place.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {DEMOS.map((d) => (
            <button key={d.email} disabled={busy} onClick={() => run(d.email, 'demo1234')} className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-surface-2 px-3 font-semibold transition-colors hover:bg-accent hover:text-accent-ink"><d.icon size={18} />{d.label}</button>
          ))}
        </div>
      </div>
    </Shell>
  );
}

export function Register() {
  usePageTitle('Create account');
  const { user, register } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [sp] = useSearchParams();
  const [role, setRole] = useState<'seeker' | 'employer'>(sp.get('role') === 'employer' ? 'employer' : 'seeker');
  const [f, setF] = useState({ name: '', email: '', password: '', companyName: '', industry: '', location: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (f.name.trim().length < 2) local.name = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) local.email = 'Enter a valid email address';
    if (f.password.length < 8) local.password = 'Password must be at least 8 characters';
    if (role === 'employer' && f.companyName.trim().length < 2) local.companyName = 'Enter your company name';
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      const u = await register({ ...f, role });
      toast(role === 'seeker' ? 'Account created. Complete your profile to get matched.' : 'Company account created. Post your first job.');
      nav(role === 'seeker' ? '/dashboard/profile' : '/employer/post', { replace: true });
      void u;
    } catch (err) {
      if (err instanceof ApiError) setErrors({ ...(err.fields ?? {}), form: err.message });
      else setErrors({ form: 'Could not create your account.' });
    } finally { setBusy(false); }
  };

  return (
    <Shell
      title="Create your account."
      sub="It takes a minute. No credit card, no spam."
      side={<><p className="font-display text-4xl font-semibold leading-[1.05] tracking-[-0.04em]">Hiring or job hunting, start here.</p><ul className="mt-6 space-y-3 text-field-ink-2"><li>Apply to roles in one tap</li><li>See your skill match for every job</li><li>Track each application to the offer</li></ul></>}
    >
      <div role="radiogroup" aria-label="Account type" className="mb-7 grid grid-cols-2 gap-1 rounded-full bg-surface p-1">
        {([['seeker', 'I am looking for a job'], ['employer', 'I am hiring']] as const).map(([v, l]) => (
          <button key={v} role="radio" aria-checked={role === v} type="button" onClick={() => setRole(v)} className={`min-h-12 rounded-full px-3 text-sm font-semibold transition-colors ${role === v ? 'bg-ink text-bg' : 'text-ink-2 hover:bg-surface-2'}`}>{l}</button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Full name" htmlFor="name" error={errors.name}><input id="name" className="input" value={f.name} onChange={(e) => set('name')(e.target.value)} autoComplete="name" aria-invalid={!!errors.name} /></Field>
        <Field label="Email" htmlFor="remail" error={errors.email}><input id="remail" type="email" className="input" value={f.email} onChange={(e) => set('email')(e.target.value)} autoComplete="email" inputMode="email" aria-invalid={!!errors.email} /></Field>
        <Field label="Password" htmlFor="rpass" error={errors.password} hint="At least 8 characters."><PasswordInput id="rpass" value={f.password} onChange={set('password')} autoComplete="new-password" error={errors.password} /></Field>
        {role === 'employer' && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Company name" htmlFor="co" error={errors.companyName}><input id="co" className="input" value={f.companyName} onChange={(e) => set('companyName')(e.target.value)} autoComplete="organization" aria-invalid={!!errors.companyName} /></Field></div>
            <Field label="Industry" htmlFor="ind"><input id="ind" className="input" value={f.industry} onChange={(e) => set('industry')(e.target.value)} placeholder="Software, Retail..." /></Field>
            <Field label="Headquarters" htmlFor="hq"><input id="hq" className="input" value={f.location} onChange={(e) => set('location')(e.target.value)} placeholder="Jaipur" /></Field>
          </div>
        )}
        {errors.form && !errors.name && !errors.email && !errors.password && !errors.companyName && <p className="err" role="alert">{errors.form}</p>}
        <button className="btn btn-primary btn-lg w-full" disabled={busy} type="submit">{busy ? 'Creating account...' : 'Create account'}</button>
      </form>
      <p className="mt-6 text-center text-ink-2">Already have an account? <Link to="/login" className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4">Sign in</Link></p>
    </Shell>
  );
}
