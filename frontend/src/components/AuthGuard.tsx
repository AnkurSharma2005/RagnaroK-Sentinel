'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';

const PUBLIC_ROUTES = ['/login', '/register', '/land'];

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const checkAuth = () => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

      if (!token) {
        if (!isPublicRoute) {
          setAuthorized(false);
          router.replace('/login');
        } else {
          setAuthorized(true);
        }
      } else {
        if (pathname === '/login' || pathname === '/register') {
          setAuthorized(false);
          router.replace('/');
        } else {
          setAuthorized(true);
        }
      }
    };

    checkAuth();
  }, [pathname, router]);

  if (!authorized) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 min-h-screen w-full">
        <div className="flex flex-col items-center">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500 text-sm font-medium font-mono uppercase tracking-wider">
            Verifying Clearance...
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
