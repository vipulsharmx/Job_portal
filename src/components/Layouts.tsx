import { type ReactNode } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { Bookmark, Briefcase, Building2, FilePlus2, LayoutDashboard, ListChecks, ShieldCheck, UserCircle2, Users } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { homeFor, useAuth } from '@/context/Auth';
import type { Role } from '@/lib/types';

const pageMotion = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
};

export function PublicLayout() {
  const { pathname } = useLocation();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-bg">Skip to content</a>
      <Navbar />
      <motion.main id="main" key={pathname} {...pageMotion}><Outlet /></motion.main>
      <Footer />
    </>
  );
}

const nav: Record<Role, { to: string; label: string; icon: typeof Briefcase; end?: boolean }[]> = {
  seeker: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/applications', label: 'Applications', icon: ListChecks },
    { to: '/dashboard/saved', label: 'Saved', icon: Bookmark },
    { to: '/dashboard/profile', label: 'Profile', icon: UserCircle2 },
  ],
  employer: [
    { to: '/employer', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/employer/jobs', label: 'My jobs', icon: Briefcase },
    { to: '/employer/post', label: 'Post a job', icon: FilePlus2 },
    { to: '/employer/company', label: 'Company', icon: Building2 },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/jobs', label: 'Jobs', icon: ShieldCheck },
  ],
};

export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="grid min-h-[60vh] place-items-center text-ink-3">Loading your workspace&hellip;</div>;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />;
  return <>{children}</>;
}

export function AppLayout({ role }: { role: Role }) {
  const { pathname } = useLocation();
  const items = nav[role];
  return (
    <>
      <Navbar />
      <div className="wrap grid gap-8 pb-28 pt-4 lg:grid-cols-[230px_1fr] lg:pb-16">
        <aside className="hidden lg:block">
          <nav aria-label="Workspace" className="sticky top-[92px] space-y-1">
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `flex min-h-12 items-center gap-3 rounded-2xl px-4 text-[0.95rem] font-semibold transition-colors ${isActive ? 'bg-ink text-bg' : 'text-ink-2 hover:bg-surface-2'}`}>
                <i.icon size={19} aria-hidden />{i.label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <motion.main id="main" key={pathname} {...pageMotion} className="min-w-0"><Outlet /></motion.main>
      </div>
      {/* mobile tab bar */}
      <nav aria-label="Workspace" className="fixed inset-x-0 bottom-0 z-40 flex justify-around bg-surface px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-8px_30px_rgb(0_0_0/0.08)] lg:hidden">
        {items.map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 rounded-2xl px-2 text-[0.7rem] font-semibold ${isActive ? 'text-accent' : 'text-ink-3'}`}>
            <i.icon size={22} aria-hidden />{i.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[clamp(2rem,4vw,3rem)] font-bold tracking-[-0.04em]">{title}</h1>
        {sub && <p className="mt-2 max-w-xl text-ink-2">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
