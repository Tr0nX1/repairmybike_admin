'use client';

import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { CommandPalette } from './CommandPalette';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useUIStore } from '@/store/ui.store';
import { usePermissions } from '@/hooks/usePermissions';

const ADMIN_ONLY_PREFIXES = [
  '/dashboard/staff',
  '/dashboard/staff-directory',
  '/dashboard/settings',
  '/dashboard/reports',
  '/dashboard/payments',
];

const SUPERUSER_ONLY_PREFIXES = [
  '/dashboard/logs',
];

export const AppShell = ({ children }: { children: React.ReactNode }) => {
  const setCommandPaletteOpen = useUIStore((state) => state.setCommandPaletteOpen);
  const pathname = usePathname();
  const router = useRouter();
  const { isAdmin, isSuperuser } = usePermissions();
  const isAdminRoute = ADMIN_ONLY_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  const isSuperuserRoute = SUPERUSER_ONLY_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  const isDenied = (isSuperuserRoute && !isSuperuser) || (isAdminRoute && !isAdmin);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // ⌘/ or Ctrl+/ to focus search in current page (not implemented yet)
      if (e.key === '/' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        const searchInput = document.querySelector('input[placeholder*="Search"]') as HTMLInputElement;
        if (searchInput) searchInput.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setCommandPaletteOpen]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F8FAFC] print:h-auto print:overflow-visible print:bg-white">
      {/* Navigation Sidebar */}
      <Sidebar />
      
      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0 print:overflow-visible">
        {/* Header / TopBar */}
        <TopBar />
        
        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-6 pt-4 print:overflow-visible print:p-0">
          {isDenied ? (
            <div className="flex flex-col items-center justify-center rounded-xl border bg-white p-8 text-center shadow-sm mt-8 max-w-md mx-auto">
              <h2 className="text-sm font-bold text-slate-900">
                {isSuperuserRoute ? 'Superuser Access Required' : 'Administrator Access Required'}
              </h2>
              <p className="text-xs text-muted-foreground mt-2">
                Your current account role does not have permission to view this section.
              </p>
              <button
                onClick={() => router.replace('/dashboard')}
                className="mt-4 rounded-md bg-[#378ADD] px-4 py-2 text-xs font-bold text-white hover:bg-[#2D6FA3]"
              >
                Return to Overview
              </button>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Global Command Palette (⌘K) */}
      <CommandPalette />
    </div>
  );
};
