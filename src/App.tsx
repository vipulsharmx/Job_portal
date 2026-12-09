import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import { AuthProvider } from '@/context/Auth';
import { ThemeProvider } from '@/context/Theme';
import { ToastProvider } from '@/context/Toast';
import { ReadyCtx } from '@/context/Ready';
import { Preloader } from '@/components/Preloader';
import { AppLayout, PublicLayout, RequireRole } from '@/components/Layouts';
import Home from '@/pages/Home';
import Jobs from '@/pages/Jobs';
import { Login, Register } from '@/pages/Auth';
import NotFound from '@/pages/NotFound';

const JobDetail = lazy(() => import('@/pages/JobDetail'));
const Companies = lazy(() => import('@/pages/Companies'));
const CompanyDetail = lazy(() => import('@/pages/CompanyDetail'));
const SeekerOverview = lazy(() => import('@/pages/dashboard/Overview'));
const Applications = lazy(() => import('@/pages/dashboard/Applications'));
const Saved = lazy(() => import('@/pages/dashboard/Saved'));
const Profile = lazy(() => import('@/pages/dashboard/Profile'));
const EmployerOverview = lazy(() => import('@/pages/employer/Overview'));
const MyJobs = lazy(() => import('@/pages/employer/MyJobs'));
const PostJob = lazy(() => import('@/pages/employer/PostJob'));
const Applicants = lazy(() => import('@/pages/employer/Applicants'));
const CompanySettings = lazy(() => import('@/pages/employer/CompanySettings'));
const AdminOverview = lazy(() => import('@/pages/admin/Overview'));
const AdminUsers = lazy(() => import('@/pages/admin/Users'));
const AdminJobs = lazy(() => import('@/pages/admin/Jobs'));

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

const Fallback = () => <div className="grid min-h-[50vh] place-items-center text-ink-3" role="status">Loading&hellip;</div>;

export default function App() {
  const [ready, setReady] = useState(false);
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AuthProvider>
            <ReadyCtx.Provider value={ready}>
              <BrowserRouter>
                <ScrollTop />
                <Suspense fallback={<Fallback />}>
                  <Routes>
                    <Route element={<PublicLayout />}>
                      <Route index element={<Home />} />
                      <Route path="jobs" element={<Jobs />} />
                      <Route path="jobs/:id" element={<JobDetail />} />
                      <Route path="companies" element={<Companies />} />
                      <Route path="companies/:slug" element={<CompanyDetail />} />
                      <Route path="login" element={<Login />} />
                      <Route path="register" element={<Register />} />
                      <Route path="*" element={<NotFound />} />
                    </Route>
                    <Route path="dashboard" element={<RequireRole role="seeker"><AppLayout role="seeker" /></RequireRole>}>
                      <Route index element={<SeekerOverview />} />
                      <Route path="applications" element={<Applications />} />
                      <Route path="saved" element={<Saved />} />
                      <Route path="profile" element={<Profile />} />
                    </Route>
                    <Route path="employer" element={<RequireRole role="employer"><AppLayout role="employer" /></RequireRole>}>
                      <Route index element={<EmployerOverview />} />
                      <Route path="jobs" element={<MyJobs />} />
                      <Route path="jobs/:id/applicants" element={<Applicants />} />
                      <Route path="post" element={<PostJob />} />
                      <Route path="post/:id" element={<PostJob />} />
                      <Route path="company" element={<CompanySettings />} />
                    </Route>
                    <Route path="admin" element={<RequireRole role="admin"><AppLayout role="admin" /></RequireRole>}>
                      <Route index element={<AdminOverview />} />
                      <Route path="users" element={<AdminUsers />} />
                      <Route path="jobs" element={<AdminJobs />} />
                    </Route>
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </ReadyCtx.Provider>
            <Preloader onReveal={() => setReady(true)} />
          </AuthProvider>
        </ToastProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
