import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { z, ZodError } from 'zod';
import { D, loadDb, save, storageMode, uid } from './db';
import { asArray, attachUser, canManage, companyCard, HttpError, jobView, notify, publicUser, requireRole, signToken, slugify } from './helpers';
import { APP_STATUSES, CATEGORIES, JOB_LEVELS, JOB_TYPES, WORK_MODES, type Application, type Job, type User } from './types';

export const app = express();
app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '200kb' }));
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Load the database (and refresh it from remote storage when configured) before every API call.
app.use('/api', async (_req, _res, next) => {
  await loadDb();
  next();
});
app.use('/api', attachUser);

const api = express.Router();
app.use('/api', api);

/* ------------------------------------------------------------------ health & meta */
api.get('/health', (_req, res) => res.json({ ok: true, storage: storageMode, time: new Date().toISOString() }));

api.get('/meta', (_req, res) => {
  const db = D();
  const open = db.jobs.filter((j) => j.status === 'open');
  const count = (key: 'category' | 'type' | 'level' | 'mode') => {
    const m: Record<string, number> = {};
    for (const j of open) m[j[key]] = (m[j[key]] ?? 0) + 1;
    return m;
  };
  const locations: Record<string, number> = {};
  for (const j of open) locations[j.location] = (locations[j.location] ?? 0) + 1;
  res.json({
    categories: CATEGORIES.map((name) => ({ name, count: count('category')[name] ?? 0 })),
    types: JOB_TYPES, levels: JOB_LEVELS, modes: WORK_MODES, statuses: APP_STATUSES,
    locations: Object.entries(locations).sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count })),
    stats: {
      jobs: open.length,
      companies: db.companies.length,
      applications: db.applications.length,
      seekers: db.users.filter((u) => u.role === 'seeker').length,
    },
  });
});

/* ------------------------------------------------------------------ auth */
const loginAttempts = new Map<string, { n: number; reset: number }>();
/** Brute-force guard: 8 failed sign-ins per email+IP per minute. Successful sign-ins clear the counter. */
function checkThrottle(key: string) {
  const rec = loginAttempts.get(key);
  if (rec && rec.reset > Date.now() && rec.n >= 8) throw new HttpError(429, 'Too many attempts. Please wait a minute and try again.');
}
function recordFailure(key: string) {
  const now = Date.now();
  const rec = loginAttempts.get(key);
  if (!rec || rec.reset < now) loginAttempts.set(key, { n: 1, reset: now + 60_000 });
  else rec.n += 1;
}

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  role: z.enum(['seeker', 'employer']),
  companyName: z.string().trim().min(2).max(80).optional(),
  industry: z.string().trim().max(60).optional(),
  location: z.string().trim().max(80).optional(),
});

api.post('/auth/register', async (req, res) => {
  const body = registerSchema.parse(req.body);
  const db = D();
  if (db.users.some((u) => u.email === body.email)) throw new HttpError(409, 'An account with this email already exists.');
  if (body.role === 'employer' && !body.companyName) throw new HttpError(422, 'Company name is required for employer accounts.', { companyName: 'Enter your company name' });

  const user: User = {
    id: uid('u'), name: body.name, email: body.email, passwordHash: bcrypt.hashSync(body.password, 10), role: body.role, createdAt: new Date().toISOString(),
    profile: { headline: '', location: body.location ?? '', phone: '', summary: '', skills: [], experienceYears: 0, education: '', expectedLpa: null, resumeLink: '', openToWork: true },
  };
  if (body.role === 'employer') {
    let slug = slugify(body.companyName!);
    if (db.companies.some((c) => c.slug === slug)) slug += `-${Math.random().toString(36).slice(2, 5)}`;
    const palette = ['#0F766E', '#1D4ED8', '#15803D', '#B45309', '#BE123C', '#0369A1', '#4338CA', '#C2410C'];
    const company = {
      id: uid('c'), slug, name: body.companyName!, tagline: 'Hiring the people who build what comes next.', industry: body.industry || 'Technology', size: '1-50',
      location: body.location || 'India', founded: new Date().getFullYear(), website: '', about: `${body.companyName} is hiring on Rozgar.`, color: palette[db.companies.length % palette.length], perks: [],
    };
    db.companies.push(company);
    user.companyId = company.id;
  }
  db.users.push(user);
  notify(user.id, 'Welcome to Rozgar', body.role === 'seeker' ? 'Complete your profile to get better job matches.' : 'Post your first job to start receiving applications.', body.role === 'seeker' ? '/dashboard/profile' : '/employer/post');
  await save();
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

api.post('/auth/login', (req, res) => {
  const body = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) }).parse(req.body);
  const key = `${req.ip}:${body.email}`;
  checkThrottle(key);
  const user = D().users.find((u) => u.email === body.email);
  if (!user || !bcrypt.compareSync(body.password, user.passwordHash)) {
    recordFailure(key);
    throw new HttpError(401, 'Invalid email or password.');
  }
  if (user.blocked) throw new HttpError(403, 'This account has been suspended. Please contact support.');
  loginAttempts.delete(key);
  res.json({ token: signToken(user), user: publicUser(user) });
});

api.get('/auth/me', requireRole(), (req, res) => {
  const user = req.user!;
  res.json({ user: publicUser(user), company: user.companyId ? D().companies.find((c) => c.id === user.companyId) : null });
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  headline: z.string().trim().max(120).optional(),
  location: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(20).optional(),
  summary: z.string().trim().max(1000).optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
  experienceYears: z.number().min(0).max(50).optional(),
  education: z.string().trim().max(160).optional(),
  expectedLpa: z.number().min(0).max(500).nullable().optional(),
  resumeLink: z.string().trim().max(300).optional(),
  openToWork: z.boolean().optional(),
});

api.patch('/profile', requireRole(), async (req, res) => {
  const { name, ...rest } = profileSchema.parse(req.body);
  const user = req.user!;
  if (name) user.name = name;
  user.profile = { ...user.profile, ...Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)) } as User['profile'];
  await save();
  res.json({ user: publicUser(user) });
});

/* ------------------------------------------------------------------ jobs */
api.get('/jobs', (req, res) => {
  const q = String(req.query.q ?? '').trim().toLowerCase();
  const loc = String(req.query.location ?? '').trim().toLowerCase();
  const categories = asArray(req.query.category);
  const types = asArray(req.query.type);
  const levels = asArray(req.query.level);
  const modes = asArray(req.query.mode);
  const minSalary = Number(req.query.minSalary) || 0;
  const maxExp = req.query.exp !== undefined && req.query.exp !== '' ? Number(req.query.exp) : null;
  const postedWithin = Number(req.query.posted) || 0;
  const companyId = req.query.company ? String(req.query.company) : null;
  const featured = req.query.featured === 'true';
  const sort = String(req.query.sort ?? 'relevant');
  const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 10, 1), 50);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const db = D();
  const tokens = q.split(/\s+/).filter(Boolean);

  const lpa = (j: Job) => (j.period === 'month' ? (j.salaryMax * 12) / 100000 : j.salaryMax);
  const scored = db.jobs
    .filter((j) => j.status === 'open')
    .map((j) => {
      const company = db.companies.find((c) => c.id === j.companyId)!;
      let score = 0;
      for (const t of tokens) {
        if (j.title.toLowerCase().includes(t)) score += 4;
        if (j.skills.some((s) => s.toLowerCase().includes(t))) score += 3;
        if (company.name.toLowerCase().includes(t)) score += 2;
        if (j.category.toLowerCase().includes(t) || j.summary.toLowerCase().includes(t)) score += 1;
      }
      return { j, score };
    })
    .filter(({ j, score }) => {
      if (tokens.length && score === 0) return false;
      if (loc && !j.location.toLowerCase().includes(loc) && !(loc === 'remote' && j.mode === 'Remote')) return false;
      if (categories.length && !categories.includes(j.category)) return false;
      if (types.length && !types.includes(j.type)) return false;
      if (levels.length && !levels.includes(j.level)) return false;
      if (modes.length && !modes.includes(j.mode)) return false;
      if (minSalary && lpa(j) < minSalary) return false;
      if (maxExp !== null && j.expMin > maxExp) return false;
      if (postedWithin && Date.now() - Date.parse(j.createdAt) > postedWithin * 86_400_000) return false;
      if (companyId && j.companyId !== companyId) return false;
      if (featured && !j.featured) return false;
      return true;
    });

  scored.sort((a, b) => {
    if (sort === 'recent') return Date.parse(b.j.createdAt) - Date.parse(a.j.createdAt);
    if (sort === 'salary') return lpa(b.j) - lpa(a.j);
    return b.score - a.score || Number(b.j.featured) - Number(a.j.featured) || Date.parse(b.j.createdAt) - Date.parse(a.j.createdAt);
  });

  const total = scored.length;
  const items = scored.slice((page - 1) * pageSize, page * pageSize).map(({ j }) => jobView(j, req.user));
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / pageSize)) });
});

api.get('/jobs/:id', (req, res) => {
  const job = D().jobs.find((j) => j.id === req.params.id);
  if (!job) throw new HttpError(404, 'This job could not be found.');
  if (job.status === 'closed' && !(req.user && canManage(req.user, job))) throw new HttpError(410, 'This job is no longer accepting applications.');
  if (!req.user || req.user.role === 'seeker') job.views += 1;
  const company = D().companies.find((c) => c.id === job.companyId)!;
  const similar = D().jobs
    .filter((j) => j.id !== job.id && j.status === 'open' && (j.category === job.category || j.companyId === job.companyId))
    .slice(0, 3)
    .map((j) => jobView(j, req.user));
  res.json({ job: jobView(job, req.user), company, similar });
});

const jobSchema = z
  .object({
    title: z.string().trim().min(3, 'Enter a job title').max(120),
    category: z.enum(CATEGORIES),
    type: z.enum(JOB_TYPES as [string, ...string[]]),
    level: z.enum(JOB_LEVELS as [string, ...string[]]),
    mode: z.enum(WORK_MODES as [string, ...string[]]),
    location: z.string().trim().min(2, 'Enter a location').max(80),
    salaryMin: z.number().min(0),
    salaryMax: z.number().min(0),
    expMin: z.number().min(0).max(40),
    expMax: z.number().min(0).max(40),
    skills: z.array(z.string().trim().min(1).max(40)).min(1, 'Add at least one skill').max(12),
    summary: z.string().trim().min(20, 'Write at least 20 characters').max(300),
    responsibilities: z.array(z.string().trim().min(3).max(240)).min(1, 'Add at least one responsibility').max(10),
    requirements: z.array(z.string().trim().min(3).max(240)).min(1, 'Add at least one requirement').max(10),
    openings: z.number().int().min(1).max(500),
    deadline: z.string().min(8, 'Pick a closing date'),
  })
  .refine((v) => v.salaryMax >= v.salaryMin, { path: ['salaryMax'], message: 'Maximum salary must be at least the minimum' })
  .refine((v) => v.expMax >= v.expMin, { path: ['expMax'], message: 'Maximum experience must be at least the minimum' });

api.post('/jobs', requireRole('employer'), async (req, res) => {
  const body = jobSchema.parse(req.body);
  const user = req.user!;
  if (!user.companyId) throw new HttpError(400, 'Your account is not linked to a company.');
  const company = D().companies.find((c) => c.id === user.companyId)!;
  const job: Job = {
    ...(body as Omit<Job, 'id' | 'companyId' | 'postedBy' | 'period' | 'benefits' | 'status' | 'featured' | 'views' | 'createdAt'>),
    id: uid('j'), companyId: company.id, postedBy: user.id,
    period: body.type === 'Internship' ? 'month' : 'LPA',
    benefits: company.perks, status: 'open', featured: false, views: 0, createdAt: new Date().toISOString(),
  };
  D().jobs.unshift(job);
  await save();
  res.status(201).json({ job: jobView(job, user) });
});

api.put('/jobs/:id', requireRole('employer', 'admin'), async (req, res) => {
  const job = D().jobs.find((j) => j.id === req.params.id);
  if (!job) throw new HttpError(404, 'Job not found.');
  if (!canManage(req.user!, job)) throw new HttpError(403, 'You can only edit your own company’s jobs.');
  const body = jobSchema.parse(req.body);
  Object.assign(job, body, { period: body.type === 'Internship' ? 'month' : 'LPA' });
  await save();
  res.json({ job: jobView(job, req.user) });
});

api.patch('/jobs/:id/status', requireRole('employer', 'admin'), async (req, res) => {
  const { status } = z.object({ status: z.enum(['open', 'closed']) }).parse(req.body);
  const job = D().jobs.find((j) => j.id === req.params.id);
  if (!job) throw new HttpError(404, 'Job not found.');
  if (!canManage(req.user!, job)) throw new HttpError(403, 'You can only change your own company’s jobs.');
  job.status = status;
  await save();
  res.json({ job: jobView(job, req.user) });
});

api.delete('/jobs/:id', requireRole('employer', 'admin'), async (req, res) => {
  const db = D();
  const job = db.jobs.find((j) => j.id === req.params.id);
  if (!job) throw new HttpError(404, 'Job not found.');
  if (!canManage(req.user!, job)) throw new HttpError(403, 'You can only delete your own company’s jobs.');
  db.jobs = db.jobs.filter((j) => j.id !== job.id);
  db.applications = db.applications.filter((a) => a.jobId !== job.id);
  for (const k of Object.keys(db.saved)) db.saved[k] = db.saved[k].filter((id) => id !== job.id);
  await save();
  res.json({ ok: true });
});

/* ------------------------------------------------------------------ companies */
api.get('/companies', (_req, res) => {
  const db = D();
  res.json({
    items: db.companies.map((c) => ({ ...companyCard(c), openings: db.jobs.filter((j) => j.companyId === c.id && j.status === 'open').length })),
  });
});

api.get('/companies/:slug', (req, res) => {
  const db = D();
  const company = db.companies.find((c) => c.slug === req.params.slug || c.id === req.params.slug);
  if (!company) throw new HttpError(404, 'Company not found.');
  const jobs = db.jobs.filter((j) => j.companyId === company.id && j.status === 'open').map((j) => jobView(j, req.user));
  res.json({ company, jobs });
});

api.patch('/employer/company', requireRole('employer'), async (req, res) => {
  const body = z.object({
    tagline: z.string().trim().max(140).optional(), about: z.string().trim().max(1200).optional(), website: z.string().trim().max(200).optional(),
    industry: z.string().trim().max(60).optional(), size: z.string().trim().max(20).optional(), location: z.string().trim().max(80).optional(),
    perks: z.array(z.string().trim().min(1).max(80)).max(8).optional(),
  }).parse(req.body);
  const company = D().companies.find((c) => c.id === req.user!.companyId);
  if (!company) throw new HttpError(404, 'Company not found.');
  Object.assign(company, Object.fromEntries(Object.entries(body).filter(([, v]) => v !== undefined)));
  await save();
  res.json({ company });
});

/* ------------------------------------------------------------------ applications (seeker) */
api.post('/jobs/:id/apply', requireRole('seeker'), async (req, res) => {
  const { coverNote } = z.object({ coverNote: z.string().trim().max(1200).default('') }).parse(req.body ?? {});
  const db = D();
  const job = db.jobs.find((j) => j.id === req.params.id);
  if (!job) throw new HttpError(404, 'Job not found.');
  if (job.status !== 'open') throw new HttpError(409, 'This job is no longer accepting applications.');
  if (db.applications.some((a) => a.jobId === job.id && a.userId === req.user!.id)) throw new HttpError(409, 'You have already applied for this job.');
  const now = new Date().toISOString();
  const application: Application = { id: uid('a'), jobId: job.id, userId: req.user!.id, status: 'Applied', coverNote, createdAt: now, updatedAt: now, history: [{ status: 'Applied', at: now }] };
  db.applications.push(application);
  notify(job.postedBy, 'New applicant', `${req.user!.name} applied for ${job.title}.`, `/employer/jobs/${job.id}/applicants`);
  await save();
  res.status(201).json({ application });
});

const applicationView = (a: Application) => {
  const job = D().jobs.find((j) => j.id === a.jobId);
  return { ...a, job: job ? jobView(job) : null };
};

api.get('/applications/mine', requireRole('seeker'), (req, res) => {
  const items = D().applications.filter((a) => a.userId === req.user!.id).sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).map(applicationView).filter((a) => a.job);
  res.json({ items });
});

api.delete('/applications/:id', requireRole('seeker'), async (req, res) => {
  const db = D();
  const app_ = db.applications.find((a) => a.id === req.params.id && a.userId === req.user!.id);
  if (!app_) throw new HttpError(404, 'Application not found.');
  if (['Offered', 'Rejected'].includes(app_.status)) throw new HttpError(409, 'A finished application cannot be withdrawn.');
  db.applications = db.applications.filter((a) => a.id !== app_.id);
  await save();
  res.json({ ok: true });
});

api.get('/saved', requireRole('seeker'), (req, res) => {
  const ids = D().saved[req.user!.id] ?? [];
  res.json({ items: ids.map((id) => D().jobs.find((j) => j.id === id)).filter((j): j is Job => !!j).map((j) => jobView(j, req.user)) });
});

api.post('/saved/:jobId', requireRole('seeker'), async (req, res) => {
  const db = D();
  if (!db.jobs.some((j) => j.id === req.params.jobId)) throw new HttpError(404, 'Job not found.');
  const list = (db.saved[req.user!.id] ??= []);
  if (!list.includes(req.params.jobId as string)) list.unshift(req.params.jobId as string);
  await save();
  res.json({ saved: true });
});

api.delete('/saved/:jobId', requireRole('seeker'), async (req, res) => {
  const db = D();
  db.saved[req.user!.id] = (db.saved[req.user!.id] ?? []).filter((id) => id !== req.params.jobId);
  await save();
  res.json({ saved: false });
});

api.get('/recommendations', requireRole('seeker'), (req, res) => {
  const items = D().jobs
    .filter((j) => j.status === 'open' && !D().applications.some((a) => a.jobId === j.id && a.userId === req.user!.id))
    .map((j) => jobView(j, req.user))
    .sort((a, b) => (b.match ?? 0) - (a.match ?? 0))
    .slice(0, 6);
  res.json({ items });
});

/* ------------------------------------------------------------------ employer */
const myJobs = (user: User) => D().jobs.filter((j) => (user.companyId ? j.companyId === user.companyId : j.postedBy === user.id));

api.get('/employer/jobs', requireRole('employer'), (req, res) => {
  res.json({ items: myJobs(req.user!).map((j) => jobView(j, req.user)) });
});

api.get('/employer/jobs/:id/applicants', requireRole('employer', 'admin'), (req, res) => {
  const db = D();
  const job = db.jobs.find((j) => j.id === req.params.id);
  if (!job) throw new HttpError(404, 'Job not found.');
  if (!canManage(req.user!, job)) throw new HttpError(403, 'You can only view applicants for your own jobs.');
  const items = db.applications
    .filter((a) => a.jobId === job.id)
    .map((a) => {
      const u = db.users.find((x) => x.id === a.userId)!;
      const m = job.skills.filter((s) => u.profile.skills.map((k) => k.toLowerCase()).includes(s.toLowerCase())).length;
      return { ...a, candidate: { id: u.id, name: u.name, email: u.email, ...u.profile }, match: Math.round((m / Math.max(job.skills.length, 1)) * 100) };
    })
    .sort((a, b) => b.match - a.match);
  res.json({ job: jobView(job, req.user), items });
});

api.patch('/applications/:id/status', requireRole('employer', 'admin'), async (req, res) => {
  const { status } = z.object({ status: z.enum(APP_STATUSES as [string, ...string[]]) }).parse(req.body);
  const db = D();
  const a = db.applications.find((x) => x.id === req.params.id);
  if (!a) throw new HttpError(404, 'Application not found.');
  const job = db.jobs.find((j) => j.id === a.jobId)!;
  if (!canManage(req.user!, job)) throw new HttpError(403, 'You can only update applicants for your own jobs.');
  if (a.status !== status) {
    a.status = status as Application['status'];
    a.updatedAt = new Date().toISOString();
    a.history.push({ status: a.status, at: a.updatedAt });
    const company = db.companies.find((c) => c.id === job.companyId)!;
    notify(a.userId, `Application update: ${status}`, `${company.name} moved your ${job.title} application to ${status}.`, '/dashboard/applications');
  }
  await save();
  res.json({ application: a });
});

api.get('/employer/stats', requireRole('employer'), (req, res) => {
  const db = D();
  const jobs = myJobs(req.user!);
  const ids = new Set(jobs.map((j) => j.id));
  const apps = db.applications.filter((a) => ids.has(a.jobId));
  const byStatus = Object.fromEntries(APP_STATUSES.map((s) => [s, apps.filter((a) => a.status === s).length]));
  const series = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    return { date: key, count: apps.filter((a) => a.createdAt.slice(0, 10) === key).length };
  });
  const top = jobs.map((j) => ({ id: j.id, title: j.title, status: j.status, applicants: apps.filter((a) => a.jobId === j.id).length, views: j.views })).sort((a, b) => b.applicants - a.applicants).slice(0, 5);
  res.json({
    jobs: jobs.length, open: jobs.filter((j) => j.status === 'open').length, applicants: apps.length,
    views: jobs.reduce((n, j) => n + j.views, 0), byStatus, series, top,
    hired: byStatus['Offered'] ?? 0,
  });
});

/* ------------------------------------------------------------------ notifications */
api.get('/notifications', requireRole(), (req, res) => {
  const items = D().notifications.filter((n) => n.userId === req.user!.id).slice(0, 30);
  res.json({ items, unread: items.filter((n) => !n.read).length });
});

api.post('/notifications/read', requireRole(), async (req, res) => {
  for (const n of D().notifications) if (n.userId === req.user!.id) n.read = true;
  await save();
  res.json({ ok: true });
});

/* ------------------------------------------------------------------ admin */
api.get('/admin/stats', requireRole('admin'), (_req, res) => {
  const db = D();
  const series = Array.from({ length: 14 }, (_, i) => {
    const key = new Date(Date.now() - (13 - i) * 86_400_000).toISOString().slice(0, 10);
    return { date: key, applications: db.applications.filter((a) => a.createdAt.slice(0, 10) === key).length, jobs: db.jobs.filter((j) => j.createdAt.slice(0, 10) === key).length };
  });
  const byCategory = CATEGORIES.map((name) => ({ name, jobs: db.jobs.filter((j) => j.category === name).length })).filter((c) => c.jobs).sort((a, b) => b.jobs - a.jobs);
  res.json({
    users: db.users.length, seekers: db.users.filter((u) => u.role === 'seeker').length, employers: db.users.filter((u) => u.role === 'employer').length,
    companies: db.companies.length, jobs: db.jobs.length, openJobs: db.jobs.filter((j) => j.status === 'open').length, applications: db.applications.length,
    byStatus: Object.fromEntries(APP_STATUSES.map((s) => [s, db.applications.filter((a) => a.status === s).length])), series, byCategory, storage: storageMode,
  });
});

api.get('/admin/users', requireRole('admin'), (_req, res) => {
  res.json({ items: D().users.map((u) => ({ ...publicUser(u), company: u.companyId ? D().companies.find((c) => c.id === u.companyId)?.name : null })) });
});

api.patch('/admin/users/:id/block', requireRole('admin'), async (req, res) => {
  const u = D().users.find((x) => x.id === req.params.id);
  if (!u) throw new HttpError(404, 'User not found.');
  if (u.role === 'admin') throw new HttpError(400, 'Administrators cannot be suspended.');
  u.blocked = !u.blocked;
  await save();
  res.json({ user: publicUser(u) });
});

api.get('/admin/jobs', requireRole('admin'), (req, res) => {
  res.json({ items: D().jobs.map((j) => jobView(j, req.user)) });
});

api.patch('/admin/jobs/:id/feature', requireRole('admin'), async (req, res) => {
  const j = D().jobs.find((x) => x.id === req.params.id);
  if (!j) throw new HttpError(404, 'Job not found.');
  j.featured = !j.featured;
  await save();
  res.json({ job: jobView(j, req.user) });
});

/* ------------------------------------------------------------------ errors */
api.use((_req, _res, next) => next(new HttpError(404, 'Endpoint not found.')));

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const i of err.issues) fields[i.path.join('.') || 'form'] ??= i.message;
    return res.status(422).json({ error: Object.values(fields)[0] ?? 'Please check the form.', fields });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, fields: err.details });
  if (err instanceof SyntaxError) return res.status(400).json({ error: 'Malformed request.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
});

export default app;
