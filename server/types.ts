export type Role = 'seeker' | 'employer' | 'admin';
export type JobType = 'Full-time' | 'Part-time' | 'Internship' | 'Contract';
export type JobLevel = 'Fresher' | 'Junior' | 'Mid' | 'Senior';
export type WorkMode = 'Onsite' | 'Hybrid' | 'Remote';
export type AppStatus = 'Applied' | 'Under Review' | 'Shortlisted' | 'Interview' | 'Offered' | 'Rejected';

export const APP_STATUSES: AppStatus[] = ['Applied', 'Under Review', 'Shortlisted', 'Interview', 'Offered', 'Rejected'];
export const JOB_TYPES: JobType[] = ['Full-time', 'Part-time', 'Internship', 'Contract'];
export const JOB_LEVELS: JobLevel[] = ['Fresher', 'Junior', 'Mid', 'Senior'];
export const WORK_MODES: WorkMode[] = ['Onsite', 'Hybrid', 'Remote'];
export const CATEGORIES = [
  'Engineering', 'Design', 'Data & AI', 'Product', 'Marketing', 'Sales',
  'Finance', 'Human Resources', 'Operations', 'Customer Support', 'Healthcare', 'Education',
] as const;

export interface Profile {
  headline: string;
  location: string;
  phone: string;
  summary: string;
  skills: string[];
  experienceYears: number;
  education: string;
  expectedLpa: number | null;
  resumeLink: string;
  openToWork: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  companyId?: string;
  blocked?: boolean;
  createdAt: string;
  profile: Profile;
}

export interface Company {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  industry: string;
  size: string;
  location: string;
  founded: number;
  website: string;
  about: string;
  color: string;
  perks: string[];
}

export interface Job {
  id: string;
  title: string;
  companyId: string;
  postedBy: string;
  category: string;
  type: JobType;
  level: JobLevel;
  mode: WorkMode;
  location: string;
  salaryMin: number;
  salaryMax: number;
  period: 'LPA' | 'month';
  expMin: number;
  expMax: number;
  skills: string[];
  summary: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  openings: number;
  status: 'open' | 'closed';
  featured: boolean;
  views: number;
  createdAt: string;
  deadline: string;
}

export interface Application {
  id: string;
  jobId: string;
  userId: string;
  status: AppStatus;
  coverNote: string;
  createdAt: string;
  updatedAt: string;
  history: { status: AppStatus; at: string }[];
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface DB {
  version: number;
  users: User[];
  companies: Company[];
  jobs: Job[];
  applications: Application[];
  saved: Record<string, string[]>;
  notifications: Notification[];
}
