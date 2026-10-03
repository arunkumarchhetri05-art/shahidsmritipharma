"use client";

import { useLanguage } from "@/hooks/use-language";
import { SupplierList } from "@/components/suppliers/supplier-list";

export default function SuppliersPage() {
  const { t } = useLanguage();

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">{t('suppliers')}</h2>
      </div>
      
      <SupplierList />
    </div>
  );
}