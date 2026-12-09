import { Link } from 'react-router-dom';

export function ArchMark({ size = 28, className = '', door = 'var(--bg)' }: { size?: number; className?: string; door?: string }) {
  return (
    <svg width={size} height={(size * 28) / 24} viewBox="0 0 24 28" className={className} aria-hidden="true">
      <path d="M1 28V12a11 11 0 0 1 22 0v16z" fill="currentColor" />
      <path d="M8 28v-8.5a4 4 0 0 1 8 0V28z" fill={door} />
    </svg>
  );
}

export function Logo({ to = '/', className = '', door }: { to?: string; className?: string; door?: string }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2 ${className}`} aria-label="Rozgar home">
      <ArchMark className="text-accent" door={door} />
      <span className="font-display text-[1.6rem] font-bold tracking-[-0.04em]">Rozgar</span>
    </Link>
  );
}
