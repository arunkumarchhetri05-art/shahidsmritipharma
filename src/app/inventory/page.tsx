"use client";

import { useAppData } from "@/hooks/use-app-data";
import { useLanguage } from "@/hooks/use-language";
import { DataTable } from "@/components/inventory/data-table";
import { columns } from "@/components/inventory/columns";
import { Button } from "@/components/ui/button";
import { Upload, Download } from "lucide-react";
import type { Medicine } from "@/lib/types";

export default function InventoryPage() {
  const { inventory, updateStock } = useAppData();
  const { t } = useLanguage();

  // These functions are required by the columns definition but not used on this page.
  // We provide empty implementations.
  const handleRowClick = (medicine: Medicine) => {};
  const handleDelete = (id: string) => {};

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">{t('stock_order_opening_title')}</h2>
        <div className="flex gap-2">
            <Button variant="outline">
                <Upload className="mr-2 h-4 w-4" />
                {t('import')}
            </Button>
            <Button>
                <Download className="mr-2 h-4 w-4" />
                {t('export')}
            </Button>
        </div>
      </div>
      <div className="container mx-auto py-4">
        <DataTable columns={columns({ onRowClick: handleRowClick, onDelete: handleDelete })} data={inventory} updateStock={updateStock} />
      </div>
    </div>
  );
}
