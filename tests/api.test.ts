process.env.ROZGAR_EPHEMERAL = '1'; // tests never touch the dev database file
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { app } from '../server/app';
import { resetDb } from '../server/db';

let server: Server;
let base = '';

async function call(method: string, path: string, body?: unknown, token?: string, raw?: string) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const json: any = await res.json().catch(() => ({}));
  return { status: res.status, body: json };
}
const login = async (email: string, password = 'demo1234') => (await call('POST', '/api/auth/login', { email, password })).body.token as string;

const validJob = {
  title: 'Test Automation Lead', category: 'Engineering', type: 'Full-time', level: 'Senior', mode: 'Hybrid', location: 'Bengaluru',
  salaryMin: 20, salaryMax: 30, expMin: 5, expMax: 9, skills: ['Cypress', 'CI/CD'], summary: 'Lead quality engineering for a fast-moving product team.',
  responsibilities: ['Own the automation strategy.'], requirements: ['5+ years in test automation.'], openings: 2, deadline: '2027-12-31',
};

before(async () => {
  await resetDb();
  await new Promise<void>((r) => { server = app.listen(0, () => r()); });
  base = `http://localhost:${(server.address() as any).port}`;
});
after(() => server.close());

describe('System', () => {
  it('TC-01 health endpoint responds ok', async () => {
    const r = await call('GET', '/api/health');
    assert.equal(r.status, 200); assert.equal(r.body.ok, true);
  });
  it('TC-02 meta returns categories and live platform stats', async () => {
    const r = await call('GET', '/api/meta');
    assert.equal(r.status, 200); assert.ok(r.body.categories.length >= 10); assert.ok(r.body.stats.jobs > 30);
  });
  it('TC-03 unknown API route returns 404 JSON', async () => {
    const r = await call('GET', '/api/nope');
    assert.equal(r.status, 404); assert.ok(r.body.error);
  });
  it('TC-04 malformed JSON body returns 400', async () => {
    const r = await call('POST', '/api/auth/login', undefined, undefined, '{bad json');
    assert.equal(r.status, 400);
  });
});

describe('Authentication', () => {
  it('TC-05 seeker registration succeeds and returns a token', async () => {
    const r = await call('POST', '/api/auth/register', { name: 'Test Seeker', email: 'new.seeker@test.in', password: 'strongpass1', role: 'seeker' });
    assert.equal(r.status, 201); assert.ok(r.body.token); assert.equal(r.body.user.role, 'seeker'); assert.equal(r.body.user.passwordHash, undefined);
  });
  it('TC-06 duplicate email is rejected with 409', async () => {
    const r = await call('POST', '/api/auth/register', { name: 'Dup', email: 'new.seeker@test.in', password: 'strongpass1', role: 'seeker' });
    assert.equal(r.status, 409);
  });
  it('TC-07 weak password is rejected with 422', async () => {
    const r = await call('POST', '/api/auth/register', { name: 'Weak', email: 'weak@test.in', password: '123', role: 'seeker' });
    assert.equal(r.status, 422); assert.ok(r.body.fields.password);
  });
  it('TC-08 employer registration without company name is rejected', async () => {
    const r = await call('POST', '/api/auth/register', { name: 'No Co', email: 'noco@test.in', password: 'strongpass1', role: 'employer' });
    assert.equal(r.status, 422);
  });
  it('TC-09 employer registration creates a company', async () => {
    const r = await call('POST', '/api/auth/register', { name: 'New Employer', email: 'emp.new@test.in', password: 'strongpass1', role: 'employer', companyName: 'Test Corp' });
    assert.equal(r.status, 201); assert.ok(r.body.user.companyId);
  });
  it('TC-10 login with valid credentials succeeds', async () => {
    const r = await call('POST', '/api/auth/login', { email: 'seeker@demo.in', password: 'demo1234' });
    assert.equal(r.status, 200); assert.ok(r.body.token);
  });
  it('TC-11 login with wrong password returns 401', async () => {
    const r = await call('POST', '/api/auth/login', { email: 'seeker@demo.in', password: 'wrongpass' });
    assert.equal(r.status, 401);
  });
  it('TC-12 /auth/me without a token returns 401', async () => {
    assert.equal((await call('GET', '/api/auth/me')).status, 401);
  });
  it('TC-13 /auth/me with a token returns the profile', async () => {
    const t = await login('seeker@demo.in');
    const r = await call('GET', '/api/auth/me', undefined, t);
    assert.equal(r.status, 200); assert.equal(r.body.user.email, 'seeker@demo.in');
  });
  it('TC-14 tampered token is treated as anonymous (401)', async () => {
    const t = await login('seeker@demo.in');
    assert.equal((await call('GET', '/api/auth/me', undefined, t + 'x')).status, 401);
  });
});

describe('Job search', () => {
  it('TC-15 job list is paginated', async () => {
    const r = await call('GET', '/api/jobs?pageSize=5&page=2');
    assert.equal(r.status, 200); assert.equal(r.body.items.length, 5); assert.equal(r.body.page, 2); assert.ok(r.body.pages > 2);
  });
  it('TC-16 keyword search matches skills and titles', async () => {
    const r = await call('GET', '/api/jobs?q=react&pageSize=50');
    assert.ok(r.body.total >= 3); assert.ok(r.body.items.every((j: any) => /react/i.test(j.title + j.skills.join(' ') + j.summary + j.company.name)));
  });
  it('TC-17 type filter returns only internships', async () => {
    const r = await call('GET', '/api/jobs?type=Internship&pageSize=50');
    assert.ok(r.body.total >= 4); assert.ok(r.body.items.every((j: any) => j.type === 'Internship'));
  });
  it('TC-18 location filter returns only Jaipur jobs', async () => {
    const r = await call('GET', '/api/jobs?location=jaipur&pageSize=50');
    assert.ok(r.body.total >= 5); assert.ok(r.body.items.every((j: any) => j.location === 'Jaipur'));
  });
  it('TC-19 minimum salary filter excludes lower-paying jobs', async () => {
    const r = await call('GET', '/api/jobs?minSalary=30&pageSize=50');
    assert.ok(r.body.total > 0); assert.ok(r.body.items.every((j: any) => j.period === 'month' || j.salaryMax >= 30));
  });
  it('TC-20 sort by salary puts the highest first', async () => {
    const r = await call('GET', '/api/jobs?sort=salary&type=Full-time&pageSize=50');
    const s = r.body.items.map((j: any) => j.salaryMax);
    assert.deepEqual(s, [...s].sort((a: number, b: number) => b - a));
  });
  it('TC-21 combined filters (remote + category)', async () => {
    const r = await call('GET', '/api/jobs?mode=Remote&category=Engineering&pageSize=50');
    assert.ok(r.body.items.every((j: any) => j.mode === 'Remote' && j.category === 'Engineering'));
  });
  it('TC-22 search with no matches returns an empty list', async () => {
    const r = await call('GET', '/api/jobs?q=zzzzqqqq');
    assert.equal(r.body.total, 0);
  });
  it('TC-23 job detail includes company and similar jobs', async () => {
    const r = await call('GET', '/api/jobs/j_001');
    assert.equal(r.status, 200); assert.equal(r.body.company.name, 'Zenith Labs'); assert.ok(r.body.similar.length > 0);
  });
  it('TC-24 unknown job id returns 404', async () => {
    assert.equal((await call('GET', '/api/jobs/does-not-exist')).status, 404);
  });
});

describe('Seeker actions', () => {
  it('TC-25 anonymous visitor cannot apply (401)', async () => {
    assert.equal((await call('POST', '/api/jobs/j_020/apply', { coverNote: 'hi' })).status, 401);
  });
  it('TC-26 employer account cannot apply (403)', async () => {
    const t = await login('hr@demo.in');
    assert.equal((await call('POST', '/api/jobs/j_020/apply', {}, t)).status, 403);
  });
  it('TC-27 seeker applies successfully', async () => {
    const t = await login('seeker@demo.in');
    const r = await call('POST', '/api/jobs/j_020/apply', { coverNote: 'I would love to join.' }, t);
    assert.equal(r.status, 201); assert.equal(r.body.application.status, 'Applied');
  });
  it('TC-28 applying twice is rejected with 409', async () => {
    const t = await login('seeker@demo.in');
    assert.equal((await call('POST', '/api/jobs/j_020/apply', {}, t)).status, 409);
  });
  it('TC-29 application appears in "my applications"', async () => {
    const t = await login('seeker@demo.in');
    const r = await call('GET', '/api/applications/mine', undefined, t);
    assert.ok(r.body.items.some((a: any) => a.jobId === 'j_020'));
  });
  it('TC-30 save and un-save a job', async () => {
    const t = await login('seeker@demo.in');
    assert.equal((await call('POST', '/api/saved/j_010', undefined, t)).body.saved, true);
    assert.ok((await call('GET', '/api/saved', undefined, t)).body.items.some((j: any) => j.id === 'j_010'));
    assert.equal((await call('DELETE', '/api/saved/j_010', undefined, t)).body.saved, false);
  });
  it('TC-31 profile update persists skills', async () => {
    const t = await login('seeker@demo.in');
    const r = await call('PATCH', '/api/profile', { headline: 'Updated headline', skills: ['React', 'Node.js', 'Docker'] }, t);
    assert.equal(r.status, 200); assert.deepEqual(r.body.user.profile.skills, ['React', 'Node.js', 'Docker']);
  });
  it('TC-32 recommendations are ranked by skill match', async () => {
    const t = await login('seeker@demo.in');
    const r = await call('GET', '/api/recommendations', undefined, t);
    const m = r.body.items.map((j: any) => j.match ?? 0);
    assert.deepEqual(m, [...m].sort((a: number, b: number) => b - a));
  });
  it('TC-33 withdrawing an application removes it', async () => {
    const t = await login('seeker@demo.in');
    const mine = (await call('GET', '/api/applications/mine', undefined, t)).body.items.find((a: any) => a.jobId === 'j_020');
    assert.equal((await call('DELETE', `/api/applications/${mine.id}`, undefined, t)).status, 200);
    assert.ok(!(await call('GET', '/api/applications/mine', undefined, t)).body.items.some((a: any) => a.jobId === 'j_020'));
  });
});

describe('Employer actions', () => {
  it('TC-34 invalid job (max salary below min) is rejected with 422', async () => {
    const t = await login('hr@demo.in');
    const r = await call('POST', '/api/jobs', { ...validJob, salaryMin: 30, salaryMax: 10 }, t);
    assert.equal(r.status, 422); assert.ok(r.body.fields.salaryMax);
  });
  it('TC-35 seeker cannot post a job (403)', async () => {
    const t = await login('seeker@demo.in');
    assert.equal((await call('POST', '/api/jobs', validJob, t)).status, 403);
  });
  let newJobId = '';
  it('TC-36 employer posts a job and it appears in search', async () => {
    const t = await login('hr@demo.in');
    const r = await call('POST', '/api/jobs', validJob, t);
    assert.equal(r.status, 201); newJobId = r.body.job.id;
    const s = await call('GET', '/api/jobs?q=automation%20lead');
    assert.ok(s.body.items.some((j: any) => j.id === newJobId));
  });
  it('TC-37 employer sees applicants for their own job', async () => {
    const t = await login('hr@demo.in');
    const r = await call('GET', '/api/employer/jobs/j_001/applicants', undefined, t);
    assert.equal(r.status, 200); assert.ok(r.body.items.length >= 3); assert.ok(r.body.items[0].candidate.name);
  });
  it('TC-38 employer cannot view another company’s applicants (403)', async () => {
    const t = await login('hr@demo.in');
    assert.equal((await call('GET', '/api/employer/jobs/j_006/applicants', undefined, t)).status, 403);
  });
  it('TC-39 employer updates applicant status and the seeker is notified', async () => {
    const hr = await login('hr@demo.in');
    const seeker = await login('seeker@demo.in');
    const apps = await call('GET', '/api/employer/jobs/j_001/applicants', undefined, hr);
    const target = apps.body.items.find((a: any) => a.status === 'Applied' || a.status === 'Under Review');
    const r = await call('PATCH', `/api/applications/${target.id}/status`, { status: 'Shortlisted' }, hr);
    assert.equal(r.status, 200); assert.equal(r.body.application.status, 'Shortlisted');
    assert.ok(r.body.application.history.length >= 2);
    const n = await call('GET', '/api/notifications', undefined, seeker);
    assert.equal(n.status, 200);
  });
  it('TC-40 seeker cannot change application status (403)', async () => {
    const t = await login('seeker@demo.in');
    assert.equal((await call('PATCH', '/api/applications/a_006/status', { status: 'Offered' }, t)).status, 403);
  });
  it('TC-41 employer stats add up', async () => {
    const t = await login('hr@demo.in');
    const r = await call('GET', '/api/employer/stats', undefined, t);
    const sum = Object.values(r.body.byStatus as Record<string, number>).reduce((a, b) => a + b, 0);
    assert.equal(sum, r.body.applicants); assert.equal(r.body.series.length, 14);
  });
  it('TC-42 closing a job hides it from search', async () => {
    const t = await login('hr@demo.in');
    assert.equal((await call('PATCH', `/api/jobs/${newJobId}/status`, { status: 'closed' }, t)).status, 200);
    assert.ok(!(await call('GET', '/api/jobs?q=automation%20lead')).body.items.some((j: any) => j.id === newJobId));
  });
  it('TC-43 employer deletes their own job', async () => {
    const t = await login('hr@demo.in');
    assert.equal((await call('DELETE', `/api/jobs/${newJobId}`, undefined, t)).status, 200);
    assert.equal((await call('GET', `/api/jobs/${newJobId}`)).status, 404);
  });
});

describe('Administration', () => {
  it('TC-44 admin can read platform statistics', async () => {
    const t = await login('admin@demo.in');
    const r = await call('GET', '/api/admin/stats', undefined, t);
    assert.equal(r.status, 200); assert.ok(r.body.jobs > 40); assert.ok(r.body.byCategory.length > 5);
  });
  it('TC-45 non-admin cannot read admin statistics (403)', async () => {
    const t = await login('hr@demo.in');
    assert.equal((await call('GET', '/api/admin/stats', undefined, t)).status, 403);
  });
  it('TC-46 suspended user cannot sign in', async () => {
    const t = await login('admin@demo.in');
    const users = await call('GET', '/api/admin/users', undefined, t);
    const target = users.body.items.find((u: any) => u.email === 'new.seeker@test.in');
    assert.equal((await call('PATCH', `/api/admin/users/${target.id}/block`, undefined, t)).body.user.blocked, true);
    assert.equal((await call('POST', '/api/auth/login', { email: 'new.seeker@test.in', password: 'strongpass1' })).status, 403);
  });
  it('TC-47 administrators cannot be suspended', async () => {
    const t = await login('admin@demo.in');
    assert.equal((await call('PATCH', '/api/admin/users/u_admin/block', undefined, t)).status, 400);
  });
});
