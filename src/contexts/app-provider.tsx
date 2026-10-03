"use client";

import React from 'react';
import { LanguageProvider } from './language-provider';
import { AppDataProvider } from './app-data-provider';
import { AuthProvider } from '@/hooks/use-auth';

export function AppProvider({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <LanguageProvider>
        <AppDataProvider>
          {children}
        </AppDataProvider>
      </LanguageProvider>
    </AuthProvider>
  );
}
