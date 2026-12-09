import { Link } from 'react-router-dom';
import { usePageTitle } from '@/lib/hooks';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <div className="wrap grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <div className="arch mx-auto grid h-40 w-32 place-items-end justify-items-center bg-field pb-6 font-display text-6xl font-bold text-accent">4</div>
        <h1 className="mt-8 text-[clamp(2.4rem,5vw,4rem)] font-bold tracking-[-0.05em]">This door leads nowhere.</h1>
        <p className="mx-auto mt-3 max-w-md text-ink-2">The page you wanted does not exist or has moved. Let&rsquo;s get you back to the openings.</p>
        <div className="mt-7 flex justify-center gap-3"><Link to="/" className="btn btn-dark btn-lg">Go home</Link><Link to="/jobs" className="btn btn-soft btn-lg">Browse jobs</Link></div>
      </div>
    </div>
  );
}
