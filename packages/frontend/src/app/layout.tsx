import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'AI-BOS Platform',
  description: 'AI-BOS Platform - Next Generation AI Governance and Management',
  keywords: ['AI', 'Governance', 'Platform', 'Management', 'SaaS'],
  authors: [{ name: 'AI-BOS Team' }],
  creator: 'AI-BOS Team',
  publisher: 'AI-BOS',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  openGraph: {
    title: 'AI-BOS Platform',
    description: 'AI-BOS Platform - Next Generation AI Governance and Management',
    url: '/',
    siteName: 'AI-BOS Platform',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'AI-BOS Platform',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI-BOS Platform',
    description: 'AI-BOS Platform - Next Generation AI Governance and Management',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'your-google-verification-code',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='en' suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>
          <div className='min-h-screen bg-secondary-50'>{children}</div>
        </Providers>
      </body>
    </html>
  );
}
