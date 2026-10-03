"use client";

import { useLanguage } from "@/hooks/use-language";
import { AccountsList } from "@/components/accounts/accounts-list";

export default function AccountsReceivablePage() {
  const { t } = useLanguage();

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">{t('accounts_receivable')}</h2>
      </div>
      
      <AccountsList type="receivable" />
    </div>
  );
}