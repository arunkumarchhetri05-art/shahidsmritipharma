
"use client";

import { SidebarProvider, Sidebar, SidebarInset } from "@/components/ui/sidebar";
import { SidebarNav } from "./sidebar-nav";
import { Header } from "./header";
import { useLanguage } from "@/hooks/use-language";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { isLoaded } = useLanguage();

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen">
        <Sidebar>
          <SidebarNav />
        </Sidebar>
        <div className="flex flex-col w-full">
            <Header />
            <main className="flex-1 overflow-y-auto">
                <SidebarInset>
                    {children}
                </SidebarInset>
            </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
