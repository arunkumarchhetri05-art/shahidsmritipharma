
"use client";

import React, { createContext, useState, useEffect, useCallback } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { useIsClient } from '@/hooks/use-is-client';

type Language = 'en' | 'np';

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string, replacements?: { [key: string]: string | number }) => string;
  isLoaded: boolean;
}

export const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useLocalStorage<Language>('language', 'en');
  const [translations, setTranslations] = useState<{ [key: string]: string }>({});
  const [filesLoaded, setFilesLoaded] = useState(false);
  const isClient = useIsClient();

  useEffect(() => {
    if (isClient) {
      const loadTranslations = async () => {
        try {
          const module = await import(`@/lib/locales/${language}.json`);
          setTranslations(module.default);
        } catch (error) {
          console.error(`Could not load translations for ${language}`, error);
          // Fallback to English
          const enModule = await import(`@/lib/locales/en.json`);
          setTranslations(enModule.default);
        } finally {
          setFilesLoaded(true);
        }
      };
      loadTranslations();
    }
  }, [language, isClient]);

  const isLoaded = filesLoaded && isClient;

  const t = useCallback((key: string, replacements?: { [key: string]: string | number }) => {
    if (!isLoaded) return key;

    let translation = translations[key] || key;
    if (replacements) {
        Object.keys(replacements).forEach(rKey => {
            translation = translation.replace(`{${rKey}}`, String(replacements[rKey]));
        });
    }
    return translation;
  }, [translations, isLoaded]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isLoaded }}>
      {children}
    </LanguageContext.Provider>
  );
}
