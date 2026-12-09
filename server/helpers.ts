import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { D } from './db';
import type { Company, Job, Role, User } from './types';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

const SECRET = process.env.JWT_SECRET || 'rozgar-dev-secret-change-me';

export const signToken = (u: User) => jwt.sign({ sub: u.id, role: u.role }, SECRET, { expiresIn: '7d' });

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

/** Attaches req.user when a valid Bearer token is present. Never rejects. */
export function attachUser(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      const payload = jwt.verify(header.slice(7), SECRET) as { sub: string };
      const user = D().users.find((u) => u.id === payload.sub);
      if (user && !user.blocked) req.user = user;
    } catch {
      /* invalid or expired token: treated as anonymous */
    }
  }
  next();
}

/** Route guard. Pass the roles that may proceed; no roles = any signed-in user. */
export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new HttpError(401, 'Please sign in to continue.');
    if (roles.length && !roles.includes(req.user.role)) throw new HttpError(403, 'Your account type cannot do this.');
    next();
  };

export const publicUser = (u: User) => {
  const { passwordHash: _hash, ...rest } = u;
  return rest;
};

export const companyCard = (c: Company) => ({
  id: c.id, slug: c.slug, name: c.name, industry: c.industry, location: c.location, color: c.color, size: c.size, tagline: c.tagline,
});

export function matchScore(job: Job, user?: User): number | null {
  if (!user || user.role !== 'seeker' || user.profile.skills.length === 0) return null;
  const mine = new Set(user.profile.skills.map((s) => s.toLowerCase()));
  const hit = job.skills.filter((s) => mine.has(s.toLowerCase())).length;
  return Math.round((hit / Math.max(job.skills.length, 1)) * 100);
}

export function jobView(job: Job, me?: User) {
  const db = D();
  const company = db.companies.find((c) => c.id === job.companyId)!;
  const application = me ? db.applications.find((a) => a.jobId === job.id && a.userId === me.id) : undefined;
  return {
    ...job,
    company: companyCard(company),
    saved: me ? (db.saved[me.id] ?? []).includes(job.id) : false,
    appliedStatus: application?.status ?? null,
    match: matchScore(job, me),
    applicants: db.applications.filter((a) => a.jobId === job.id).length,
  };
}

export function notify(userId: string, title: string, body: string, link?: string) {
  D().notifications.unshift({ id: `n_${Math.random().toString(36).slice(2, 9)}`, userId, title, body, link, read: false, createdAt: new Date().toISOString() });
  D().notifications = D().notifications.slice(0, 500);
}

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export const asArray = (v: unknown): string[] =>
  typeof v === 'string' && v.length ? v.split(',').map((s) => s.trim()).filter(Boolean) : Array.isArray(v) ? (v as string[]) : [];

/** Is the user allowed to manage this job (its poster, or an admin)? */
export const canManage = (user: User, job: Job) => user.role === 'admin' || (user.role === 'employer' && job.postedBy === user.id) || (user.role === 'employer' && !!user.companyId && user.companyId === job.companyId);
