'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useMobilityStore } from '@/lib/store';

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useMobilityStore();
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      if (!isAuthenticated && pathname !== '/login') {
        router.push('/login');
      }
    }
  }, [isAuthenticated, pathname, router, mounted]);

  // Don't render anything until we've checked auth state to prevent flash of content
  if (!mounted) return null;

  // If not authenticated and not on login page, render nothing while redirecting
  if (!isAuthenticated && pathname !== '/login') return null;

  return <>{children}</>;
}
