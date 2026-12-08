import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { PartFinderChatWidget } from '@/components/parts/PartFinderChatWidget';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL
    ? new URL(process.env.NEXT_PUBLIC_SITE_URL)
    : undefined,
  title: 'Automobilic — Auto Parts, Engines & Transmissions Store',
  description:
    'Shop OEM and aftermarket auto parts, complete engine assemblies, transmissions, and performance gear with guaranteed vehicle fitment.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased min-h-screen flex flex-col overflow-x-clip bg-neutral-50 text-neutral-900">
        <Header />
        <div className="flex-1 min-w-0">{children}</div>
        <Footer />
        <PartFinderChatWidget />
      </body>
    </html>
  );
}
