import type { AppStatus, Company, Job, Profile, Role } from '../../server/types';

export type { AppStatus, Company, Profile, Role };

export interface CompanyCard {
  id: string; slug: string; name: string; industry: string; location: string; color: string; size: string; tagline: string;
}

export interface JobItem extends Job {
  company: CompanyCard;
  saved: boolean;
  appliedStatus: AppStatus | null;
  match: number | null;
  applicants: number;
}

export interface User {
  id: string; name: string; email: string; role: Role; companyId?: string; blocked?: boolean; createdAt: string; profile: Profile;
}

export interface ApplicationItem {
  id: string; jobId: string; userId: string; status: AppStatus; coverNote: string; createdAt: string; updatedAt: string;
  history: { status: AppStatus; at: string }[];
  job: JobItem;
}

export interface Notice {
  id: string; title: string; body: string; link?: string; read: boolean; createdAt: string;
}

export interface Meta {
  categories: { name: string; count: number }[];
  types: string[]; levels: string[]; modes: string[]; statuses: AppStatus[];
  locations: { name: string; count: number }[];
  stats: { jobs: number; companies: number; applications: number; seekers: number };
}

export interface JobsResponse { items: JobItem[]; total: number; page: number; pages: number }
