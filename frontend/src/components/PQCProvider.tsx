'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { initializePQC } from '@/lib/api-client';

const PUBLIC_ROUTES = ['/login', '/register', '/land'];

export function PQCProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);
  const [isInitializing, setIsInitializing] = useState(!isPublicRoute);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (isPublicRoute) {
      setIsInitializing(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setIsInitializing(true);
    setError(null);

    initializePQC()
      .then(() => {
        if (!cancelled) setIsInitializing(false);
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Failed to initialize PQC:', err);
          setError('Could not connect to the backend. Ensure it is running on port 8000.');
          setIsInitializing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isPublicRoute, retryKey]);

  if (isPublicRoute) {
    return <>{children}</>;
  }

  if (isInitializing) {
    return (
      <div className="h-full flex items-center justify-center bg-transparent">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <h2 className="text-lg font-medium text-slate-700">Establishing Quantum-Secure Connection...</h2>
          <p className="text-slate-500 mt-2 text-sm">Waiting for backend and exchanging ML-KEM-512 keys</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-transparent">
        <div className="text-center text-red-500 bg-red-50 p-6 rounded-lg border border-red-200 max-w-md">
          <h2 className="text-lg font-medium mb-2">Security Error</h2>
          <p className="text-sm mb-4">{error}</p>
          <button
            type="button"
            onClick={() => setRetryKey((k) => k + 1)}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
