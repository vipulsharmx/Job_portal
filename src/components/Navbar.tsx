import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, LayoutDashboard, LogOut, Menu, Moon, Sun, User as UserIcon, X } from 'lucide-react';
import { Logo } from './Logo';
import { homeFor, useAuth } from '@/context/Auth';
import { useTheme } from '@/context/Theme';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { useScrolled } from '@/lib/hooks';
import type { Notice } from '@/lib/types';

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button className="icon-btn" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={theme} initial={{ rotate: -80, opacity: 0, scale: 0.7 }} animate={{ rotate: 0, opacity: 1, scale: 1 }} exit={{ rotate: 80, opacity: 0, scale: 0.7 }} transition={{ duration: 0.2 }}>
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

export function Notifications() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notice[]>([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const nav = useNavigate();

  const load = () => api<{ items: Notice[]; unread: number }>('/notifications').then((r) => { setItems(r.items); setUnread(r.unread); }).catch(() => {});
  useEffect(() => { void load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  useEffect(() => {
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, []);

  const toggle = () => {
    setOpen((o) => !o);
    if (!open && unread) { void api('/notifications/read', { method: 'POST' }).then(() => setTimeout(() => setUnread(0), 1200)); }
  };

  return (
    <div className="relative" ref={ref}>
      <button className="icon-btn relative" onClick={toggle} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open}>
        <Bell size={20} />
        {unread > 0 && <span className="absolute right-2 top-2 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[0.65rem] font-bold text-accent-ink">{unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-3xl bg-surface shadow-2xl ring-1 ring-line">
            <p className="px-5 pb-2 pt-4 text-sm font-semibold">Notifications</p>
            <ul className="max-h-80 overflow-y-auto pb-2">
              {items.length === 0 && <li className="px-5 py-6 text-center text-sm text-ink-3">You are all caught up.</li>}
              {items.map((n) => (
                <li key={n.id}>
                  <button className="block w-full px-5 py-3 text-left hover:bg-surface-2" onClick={() => { setOpen(false); if (n.link) nav(n.link); }}>
                    <span className="flex items-center gap-2 text-sm font-semibold">{!n.read && <span className="h-2 w-2 rounded-full bg-accent" />}{n.title}</span>
                    <span className="mt-0.5 block text-sm text-ink-2">{n.body}</span>
                    <span className="mt-1 block text-xs text-ink-3">{timeAgo(n.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const nav = useNavigate();
  useEffect(() => {
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, []);
  if (!user) return null;
  return (
    <div className="relative" ref={ref}>
      <button className="flex min-h-11 items-center gap-2 rounded-full bg-surface-2 py-1 pl-1 pr-3 hover:bg-surface-3" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Account menu">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-field text-sm font-bold text-field-ink">{user.name.slice(0, 1)}</span>
        <span className="hidden max-w-28 truncate text-sm font-semibold sm:block">{user.name.split(' ')[0]}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="absolute right-0 top-12 z-50 w-60 rounded-3xl bg-surface p-2 shadow-2xl ring-1 ring-line">
            <div className="px-3 pb-2 pt-2"><p className="truncate text-sm font-semibold">{user.name}</p><p className="truncate text-xs text-ink-3">{user.email}</p></div>
            <button className="flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-sm font-medium hover:bg-surface-2" onClick={() => { setOpen(false); nav(homeFor(user.role)); }}><LayoutDashboard size={18} />Dashboard</button>
            {user.role === 'seeker' && <button className="flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-sm font-medium hover:bg-surface-2" onClick={() => { setOpen(false); nav('/dashboard/profile'); }}><UserIcon size={18} />My profile</button>}
            <button className="flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-sm font-medium text-bad hover:bg-surface-2" onClick={() => { logout(); setOpen(false); nav('/'); }}><LogOut size={18} />Sign out</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const links = [
  { to: '/jobs', label: 'Find jobs' },
  { to: '/companies', label: 'Companies' },
];

export function Navbar() {
  const { user } = useAuth();
  const scrolled = useScrolled();
  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  useEffect(() => setMenu(false), [loc.pathname]);

  return (
    <header className={`sticky top-0 z-40 transition-colors duration-300 bg-bg ${scrolled ? 'shadow-[0_1px_0_var(--line)]' : ''}`}>
      <nav className="wrap flex h-[72px] items-center justify-between gap-4" aria-label="Main">
        <div className="flex items-center gap-10">
          <Logo />
          <ul className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} className={({ isActive }) => `flex min-h-11 items-center rounded-full px-4 text-[0.95rem] font-medium transition-colors hover:bg-surface-2 ${isActive ? 'bg-surface-2' : ''}`}>{l.label}</NavLink>
              </li>
            ))}
            {(!user || user.role === 'employer') && <li><NavLink to={user ? '/employer/post' : '/register?role=employer'} className="flex min-h-11 items-center rounded-full px-4 text-[0.95rem] font-medium hover:bg-surface-2">Post a job</NavLink></li>}
          </ul>
        </div>
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          {user ? (
            <><Notifications /><UserMenu /></>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost hidden sm:inline-flex">Sign in</Link>
              <Link to="/register" className="btn btn-dark">Get started</Link>
            </>
          )}
          <button className="icon-btn md:hidden" onClick={() => setMenu((m) => !m)} aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu}>{menu ? <X size={22} /> : <Menu size={22} />}</button>
        </div>
      </nav>
      <AnimatePresence>
        {menu && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28 }} className="overflow-hidden bg-bg md:hidden">
            <ul className="wrap space-y-1 pb-5">
              {[...links, { to: user ? '/employer/post' : '/register?role=employer', label: 'Post a job' }, ...(user ? [] : [{ to: '/login', label: 'Sign in' }])].map((l) => (
                <li key={l.label}><Link to={l.to} className="flex min-h-12 items-center rounded-2xl bg-surface px-5 text-lg font-semibold">{l.label}</Link></li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
