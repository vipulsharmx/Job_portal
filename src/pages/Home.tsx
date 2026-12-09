import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Check, MapPin, Search } from 'lucide-react';
import { useReady } from '@/context/Ready';
import { api, qs } from '@/lib/api';
import { useAsync, usePageTitle } from '@/lib/hooks';
import { useSaveToggle } from '@/lib/save';
import type { JobsResponse, Meta } from '@/lib/types';
import { Counter, CompanyMark, JobCardSkeleton, Reveal } from '@/components/ui';
import { JobCard } from '@/components/JobCard';

const EASE = [0.22, 1, 0.36, 1] as const;

function Hero() {
  const ready = useReady();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [loc, setLoc] = useState('');
  const go = (e: FormEvent) => { e.preventDefault(); nav(`/jobs${qs({ q: q.trim(), location: loc.trim() })}`); };
  const lines = ['Find work worth', 'showing up for.'];

  return (
    <section className="wrap pb-0 pt-6 md:pt-10" aria-labelledby="hero-title">
      <div className="grid items-end gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:gap-6">
        <div className="pb-2 lg:pb-24">
          <h1 id="hero-title" className="text-[clamp(2.5rem,6.4vw,6.2rem)] font-bold leading-[0.95] tracking-[-0.05em]">
            {lines.map((l, i) => (
              <span key={l} className="block overflow-hidden pb-[0.08em]">
                <motion.span className="block" initial={{ y: '105%' }} animate={ready ? { y: 0 } : {}} transition={{ duration: 0.9, delay: i * 0.1, ease: EASE }}>{l}</motion.span>
              </span>
            ))}
          </h1>
          <motion.p className="mt-6 max-w-xl text-lg text-ink-2 md:text-xl" initial={{ opacity: 0, y: 18 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, delay: 0.3, ease: EASE }}>
            Search openings from Indian teams, apply in one tap, and follow every application all the way to the offer.
          </motion.p>

          <motion.form onSubmit={go} role="search" aria-label="Search jobs" className="mt-8 grid gap-2 rounded-[28px] bg-surface p-2 sm:grid-cols-[1.4fr_1fr_auto] sm:rounded-full" initial={{ opacity: 0, y: 22 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, delay: 0.42, ease: EASE }}>
            <label className="flex min-h-14 items-center gap-3 rounded-full px-5 focus-within:bg-surface-2">
              <Search size={20} className="shrink-0 text-ink-3" aria-hidden />
              <span className="sr-only">Job title, skill or company</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job title, skill or company" className="w-full bg-transparent py-3 text-base outline-none placeholder:text-ink-3" />
            </label>
            <label className="flex min-h-14 items-center gap-3 rounded-full px-5 focus-within:bg-surface-2">
              <MapPin size={20} className="shrink-0 text-ink-3" aria-hidden />
              <span className="sr-only">City</span>
              <input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="City or Remote" className="w-full bg-transparent py-3 text-base outline-none placeholder:text-ink-3" />
            </label>
            <button className="btn btn-primary btn-lg" type="submit">Search jobs</button>
          </motion.form>

          <motion.div className="mt-5 flex flex-wrap items-center gap-2 text-sm" initial={{ opacity: 0 }} animate={ready ? { opacity: 1 } : {}} transition={{ delay: 0.7, duration: 0.6 }}>
            <span className="mr-1 text-ink-3">Popular:</span>
            {[['React', '/jobs?q=react'], ['Remote', '/jobs?mode=Remote'], ['Internships', '/jobs?type=Internship'], ['Jaipur', '/jobs?location=Jaipur'], ['Data analyst', '/jobs?q=data']].map(([t, to]) => (
              <Link key={t} to={to} className="chip min-h-9 px-4 hover:bg-surface-3">{t}</Link>
            ))}
          </motion.div>
        </div>

        <HeroArch ready={ready} />
      </div>
    </section>
  );
}

function HeroArch({ ready }: { ready: boolean }) {
  return (
    <motion.div className="relative mx-auto w-full max-w-[440px] lg:max-w-none" initial={{ opacity: 0, y: 60 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1.1, delay: 0.1, ease: EASE }} aria-hidden>
      <div className="arch relative mx-auto aspect-[4/5] w-full max-w-[460px] overflow-hidden bg-field p-5 pt-[26%] sm:p-6 sm:pt-[26%]">
        {/* three product fragments, cropped by the doorway */}
        <div className="float-a surface relative mx-auto ml-0 w-[88%] p-4" data-ui>
          <div className="flex items-center gap-3">
            <CompanyMark name="Zenith Labs" color="#0F766E" size={38} />
            <div className="min-w-0"><p className="truncate text-sm font-semibold">Frontend Engineer</p><p className="text-xs text-ink-3">Zenith Labs &middot; Bengaluru</p></div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs"><span className="font-semibold">&#8377;18-30 LPA</span><span className="chip tone-ok !min-h-6 font-semibold">92% match</span></div>
        </div>
        <div className="float-b mt-3 ml-auto w-[84%] rounded-[22px] bg-accent p-4 text-accent-ink" data-ui>
          <p className="text-xs font-medium opacity-80">Application update</p>
          <p className="mt-0.5 text-base font-semibold leading-tight">Interview scheduled for tomorrow, 11:00</p>
          <div className="mt-3 flex gap-1.5">{[1, 1, 1, 1, 0].map((on, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${on ? 'bg-accent-ink' : 'bg-accent-ink/25'}`} />)}</div>
        </div>
        <div className="float-a mt-3 w-[78%] rounded-[22px] bg-field-2 p-4 text-field-ink" data-ui>
          <div className="flex items-center gap-2 text-sm font-semibold"><span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-accent-ink"><Check size={14} strokeWidth={3} /></span>Offer received</div>
          <p className="mt-1 text-xs text-field-ink-2">DevOps Engineer &middot; Orbit Cloud</p>
        </div>
        <div className="float-b mt-3 ml-auto flex w-[86%] items-center gap-3 rounded-[22px] bg-surface p-4" data-ui>
          <div className="flex -space-x-2">{[['Zenith Labs', '#0F766E'], ['Paytrail Finserv', '#1D4ED8'], ['Orbit Cloud', '#7C2D12']].map(([n, c]) => <span key={n} className="ring-2 ring-surface rounded-t-full"><CompanyMark name={n} color={c} size={30} /></span>)}</div>
          <div className="min-w-0"><p className="text-sm font-semibold leading-tight">6 new matches today</p><p className="text-xs text-ink-3">Based on your skills</p></div>
        </div>
      </div>
    </motion.div>
  );
}

function StatsBand({ meta }: { meta: Meta | null }) {
  const s = meta?.stats;
  const items = [
    { n: s?.jobs ?? 0, l: 'open jobs' },
    { n: s?.companies ?? 0, l: 'hiring companies' },
    { n: s?.seekers ?? 0, l: 'job seekers' },
    { n: s?.applications ?? 0, l: 'applications sent' },
  ];
  return (
    <section className="bg-field py-20 text-field-ink md:py-28" aria-labelledby="stats-title">
      <div className="wrap grid gap-12 lg:grid-cols-[0.9fr_1.4fr] lg:items-center">
        <Reveal>
          <h2 id="stats-title" className="text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold tracking-[-0.045em]">Live on Rozgar right now.</h2>
          <p className="mt-5 max-w-md text-lg text-field-ink-2">These numbers come straight from the portal&rsquo;s database. Open a role, apply, and watch them move.</p>
        </Reveal>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-10">
          {items.map((it, i) => (
            <Reveal key={it.l} delay={i * 0.08}>
              <dd className="font-display text-[clamp(3rem,7vw,6.5rem)] font-bold leading-none tracking-[-0.05em]"><Counter to={it.n} /></dd>
              <dt className="mt-2 text-field-ink-2">{it.l}</dt>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}

const TILE = ['bg-surface', 'bg-field text-field-ink', 'bg-surface-2', 'bg-accent text-accent-ink', 'bg-surface', 'bg-field-2 text-field-ink'];

function Categories({ meta }: { meta: Meta | null }) {
  const cats = meta?.categories ?? [];
  return (
    <section className="wrap mt-24 md:mt-36" aria-labelledby="cat-title">
      <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <h2 id="cat-title" className="max-w-2xl text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold tracking-[-0.045em]">Pick the door that fits your craft.</h2>
        <Link to="/jobs" className="btn btn-soft">All categories <ArrowRight size={18} /></Link>
      </Reveal>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-6">
        {(cats.length ? cats : Array.from({ length: 12 }, (_, i) => ({ name: ' ' + i, count: 0 }))).map((c, i) => (
          <motion.li key={c.name} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -5% 0px' }} transition={{ duration: 0.6, delay: (i % 6) * 0.05, ease: EASE }}>
            <Link to={`/jobs${qs({ category: c.name })}`} className={`arch group flex aspect-[4/5] flex-col items-center justify-end px-3 pb-6 pt-10 text-center transition-all duration-500 [transition-timing-function:var(--ease)] hover:-translate-y-2 hover:bg-ink hover:text-bg ${TILE[(i + Math.floor(i / 6)) % 6]}`}>
              <span className="tnum font-display text-5xl font-bold tracking-[-0.05em] opacity-60 transition-colors group-hover:text-accent group-hover:opacity-100 md:text-6xl">{c.count}</span>
              <span className="mt-3 text-[0.95rem] font-semibold leading-tight">{c.name}</span>
              <span className="text-xs opacity-70">open roles</span>
            </Link>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}

const TABS = [
  { label: 'Latest', params: { sort: 'recent' } },
  { label: 'Remote', params: { mode: 'Remote' } },
  { label: 'Freshers', params: { level: 'Fresher' } },
  { label: 'Top paying', params: { sort: 'salary', type: 'Full-time' } },
];

function Featured() {
  const [tab, setTab] = useState(0);
  const { data, loading, setData } = useAsync((signal) => api<JobsResponse>(`/jobs${qs({ ...TABS[tab].params, pageSize: 6 })}`, { signal }), [tab]);
  const save = useSaveToggle((id, saved) => setData((d) => d && { ...d, items: d.items.map((j) => (j.id === id ? { ...j, saved } : j)) }));

  return (
    <section className="wrap mt-24 md:mt-36" aria-labelledby="feat-title">
      <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <h2 id="feat-title" className="text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold tracking-[-0.045em]">Fresh openings, straight from the teams.</h2>
        <div role="tablist" aria-label="Job lists" className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-surface p-1">
          {TABS.map((t, i) => (
            <button key={t.label} role="tab" aria-selected={tab === i} onClick={() => setTab(i)} className={`relative min-h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors ${tab === i ? 'text-bg' : 'text-ink-2 hover:text-ink'}`}>
              {tab === i && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
      </Reveal>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loading || !data ? Array.from({ length: 6 }, (_, i) => <JobCardSkeleton key={i} />) : data.items.map((j, i) => <JobCard key={j.id} job={j} index={i} onToggleSave={save} />)}
      </div>
      <div className="mt-8 flex justify-center"><Link to="/jobs" className="btn btn-dark btn-lg">Browse all jobs <ArrowRight size={18} /></Link></div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { t: 'Build a profile once', d: 'Add your skills and experience. Rozgar uses them to show how well you match every job.', ui: <ProfileUI />, bg: 'bg-field text-field-ink' },
    { t: 'Apply in one tap', d: 'No long forms. Add a short note if you like and your profile goes straight to the hiring team.', ui: <ApplyUI />, bg: 'bg-surface' },
    { t: 'Follow every step', d: 'See when your application is reviewed, shortlisted, scheduled for interview or turned into an offer.', ui: <TrackUI />, bg: 'bg-accent text-accent-ink' },
  ];
  return (
    <section className="wrap mt-24 md:mt-36" aria-labelledby="how-title">
      <Reveal><h2 id="how-title" className="max-w-3xl text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold tracking-[-0.045em]">From profile to offer in three moves.</h2></Reveal>
      <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-6">
        {steps.map((s, i) => (
          <motion.li key={s.t} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -8% 0px' }} transition={{ duration: 0.7, delay: i * 0.12, ease: EASE }}>
            <div className={`arch flex aspect-[4/4.4] items-end justify-center px-5 pb-6 pt-24 ${s.bg}`} aria-hidden>{s.ui}</div>
            <h3 className="mt-6 text-2xl font-semibold tracking-[-0.03em]">{s.t}</h3>
            <p className="mt-2 max-w-sm text-ink-2">{s.d}</p>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}

const ProfileUI = () => (
  <div className="surface w-full p-4 text-ink" data-ui>
    <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-field font-bold text-field-ink">V</span><div><p className="text-sm font-semibold">Vipul Sharma</p><p className="text-xs text-ink-3">Full stack developer</p></div></div>
    <div className="mt-3 flex flex-wrap gap-1.5">{['React', 'TypeScript', 'Node.js', 'SQL'].map((s) => <span key={s} className="chip chip-accent !min-h-6 text-xs">{s}</span>)}</div>
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full w-[86%] rounded-full bg-field" /></div>
    <p className="mt-1.5 text-xs text-ink-3">Profile 86% complete</p>
  </div>
);
const ApplyUI = () => (
  <div className="w-full space-y-2.5 text-ink" data-ui>
    <div className="rounded-[20px] bg-surface-2 p-4"><p className="text-sm font-semibold">Full Stack Developer</p><p className="text-xs text-ink-3">Orbit Cloud &middot; Remote</p><div className="mt-3 flex items-center justify-between"><span className="text-sm font-semibold">&#8377;18-30 LPA</span><span className="rounded-full bg-accent px-4 py-1.5 text-xs font-bold text-accent-ink">Apply now</span></div></div>
    <div className="flex items-center gap-2 rounded-full bg-field px-4 py-2.5 text-sm font-medium text-field-ink"><Check size={16} className="text-accent" strokeWidth={3} />Application sent</div>
  </div>
);
const TrackUI = () => (
  <div className="w-full rounded-[20px] bg-surface p-4 text-ink" data-ui>
    <p className="text-sm font-semibold">Zenith Labs &middot; Frontend Engineer</p>
    <ul className="mt-3 space-y-2.5 text-sm">
      {[['Applied', 1], ['Under review', 1], ['Shortlisted', 1], ['Interview', 0]].map(([l, on]) => (
        <li key={l as string} className="flex items-center gap-3"><span className={`grid h-5 w-5 place-items-center rounded-full ${on ? 'bg-field text-field-ink' : 'bg-accent'}`}>{on ? <Check size={12} strokeWidth={3} /> : <span className="h-2 w-2 rounded-full bg-accent-ink" />}</span><span className={on ? 'text-ink-2' : 'font-semibold'}>{l}</span></li>
      ))}
    </ul>
  </div>
);

function TopCompanies() {
  const { data } = useAsync((signal) => api<{ items: { id: string; slug: string; name: string; color: string; industry: string; location: string; openings: number }[] }>('/companies', { signal }));
  const items = (data?.items ?? []).slice(0, 8);
  return (
    <section className="wrap mt-24 md:mt-36" aria-labelledby="co-title">
      <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <h2 id="co-title" className="max-w-2xl text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold tracking-[-0.045em]">Teams that are hiring this week.</h2>
        <Link to="/companies" className="btn btn-soft">All companies <ArrowRight size={18} /></Link>
      </Reveal>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {items.map((c, i) => (
          <motion.li key={c.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.55, delay: (i % 4) * 0.06, ease: EASE }}>
            <Link to={`/companies/${c.slug}`} className="surface group flex h-full items-center gap-4 p-4 transition-transform duration-300 hover:-translate-y-1 md:p-5">
              <CompanyMark name={c.name} color={c.color} size={56} />
              <div className="min-w-0"><p className="truncate font-semibold">{c.name}</p><p className="truncate text-sm text-ink-3">{c.industry}</p><p className="mt-0.5 text-sm font-medium text-accent">{c.openings} open</p></div>
            </Link>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}

function EmployerCta() {
  return (
    <section className="wrap mt-24 md:mt-36" aria-labelledby="emp-title">
      <div className="overflow-hidden rounded-[36px] bg-accent text-accent-ink">
        <div className="grid items-center gap-10 p-8 md:p-14 lg:grid-cols-[1.1fr_0.9fr]">
          <Reveal>
            <h2 id="emp-title" className="text-[clamp(2.3rem,5vw,4.6rem)] font-bold tracking-[-0.045em]">Hiring? Post a job in two minutes.</h2>
            <p className="mt-5 max-w-lg text-lg text-accent-ink/80">Create a company page, list your role and review ranked applicants in one place. Move candidates from applied to offered with a single click.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register?role=employer" className="btn btn-dark btn-lg">Start hiring <ArrowRight size={18} /></Link>
              <Link to="/login" className="btn btn-lg bg-accent-ink/10 hover:bg-accent-ink/20">Employer sign in</Link>
            </div>
          </Reveal>
          <Reveal delay={0.15}>
            <div className="mx-auto w-full max-w-md rounded-[26px] bg-surface p-5 text-ink" aria-hidden data-ui>
              <div className="flex items-center justify-between"><p className="font-semibold">Frontend Engineer</p><span className="chip tone-ok font-semibold">Open</span></div>
              <ul className="mt-4 space-y-2.5">
                {[['Aarav Mehta', 'Interview', 96], ['Ananya Das', 'Shortlisted', 88], ['Ishita Rao', 'Under Review', 81]].map(([n, s, m]) => (
                  <li key={n as string} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-field text-sm font-bold text-field-ink">{(n as string)[0]}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{n}</span><span className="text-xs text-ink-3">{s}</span></span>
                    <span className="tnum text-sm font-bold">{m}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  usePageTitle();
  const { data: meta } = useAsync((signal) => api<Meta>('/meta', { signal }));
  return (
    <>
      <Hero />
      <StatsBand meta={meta} />
      <Categories meta={meta} />
      <Featured />
      <HowItWorks />
      <TopCompanies />
      <EmployerCta />
    </>
  );
}
