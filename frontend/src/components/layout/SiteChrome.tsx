'use client';

import { usePathname } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { PartFinderChatWidget } from '@/components/parts/PartFinderChatWidget';

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminArea = pathname.startsWith('/dashboard');

  if (isAdminArea) return <>{children}</>;

  return (
    <>
      <Header />
      <div className="min-w-0 flex-1">{children}</div>
      <Footer />
      <PartFinderChatWidget />
    </>
  );
}
