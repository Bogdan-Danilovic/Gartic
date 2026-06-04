import type { Metadata, Viewport } from 'next';
import { Space_Grotesk } from 'next/font/google';
import './globals.css';
import { Toaster } from 'sonner';

const spaceGrotesk = Space_Grotesk({ variable: '--font-sans', subsets: ['latin', 'latin-ext'], weight: ['400', '500', '600', '700'] });

export const metadata: Metadata = {
  title: 'Gartic — Telefon igra crtanja',
  description: 'Gartic Phone — svako crta, piše, opisuje. Poruka mutira kroz svaki korak.',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Gartic' },
};

export const viewport: Viewport = {
  themeColor: '#ec4899',
  width: 'device-width', initialScale: 1, maximumScale: 1,
  userScalable: false, viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sr" className={`h-full antialiased ${spaceGrotesk.variable} font-sans`}>
      <body className="min-h-full flex flex-col font-sans selection:bg-pink-500/30"
        style={{ background: 'var(--bg-base)', color: 'var(--text-primary)' }}>
        {children}
        <Toaster position="top-center" richColors theme="dark" />
      </body>
    </html>
  );
}
