import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { AuthProvider } from '@/lib/auth';
import { ToastProvider } from '@/lib/toast';

export const metadata: Metadata = {
  title: 'Mediport – Hospital Management System',
  description: 'Unified hospital management: reception, doctors and pharmacy in one place.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#138d82' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
