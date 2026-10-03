'use client';

import { useState, useEffect } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { SidebarNav } from '@/components/layout/sidebar-nav';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { MobileLayout } from '@/components/layout/mobile-layout';
import { DevRoleSwitcher } from '@/hooks/use-auth';

export function MainLayout({ children }: { children: React.ReactNode }) {
  const isMobile = useIsMobile();
  
  if (isMobile) {
    return <MobileLayout>{children}</MobileLayout>;
  }
  
  return (
    <SidebarProvider>
      <div className="flex h-screen w-full">
        <SidebarNav />
        <main className="flex-1 overflow-hidden">
          <div className="flex items-center justify-between p-4 pt-2 border-b border-border/40 bg-background/95 backdrop-blur">
            <SidebarTrigger />
            <DevRoleSwitcher />
          </div>
          <div className="px-4 pb-4 h-[calc(100vh-64px)] overflow-y-auto">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}