"use client";

import { useLanguage } from "@/hooks/use-language";
import { SuggestionForm } from "@/components/suggest/suggestion-form";

export default function SuggestPage() {
  const { t } = useLanguage();

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">{t('ai_suggester_page_title')}</h2>
        <p className="text-muted-foreground">
          {t('symptom_description_placeholder')}
        </p>
      </div>
      <SuggestionForm />
    </div>
  );
}
