import type { Metadata } from 'next';
import './globals.css';
import AuthProvider from '@/components/AuthProvider';

export const metadata: Metadata = {
  title: 'AthleteGuard AI — Live Mobility Mapping System',
  description: 'Real-time AI-powered mobility assessment, joint angle tracking, and recovery readiness scoring for athletes.',
  keywords: 'athlete recovery, mobility mapping, joint angle, ACL recovery, sports medicine AI',
  openGraph: {
    title: 'AthleteGuard AI',
    description: 'Real-time mobility mapping & recovery analytics',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
