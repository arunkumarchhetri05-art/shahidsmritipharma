"use client";

import React from 'react';
import { useLanguage } from '@/hooks/use-language';
import { useAppData } from '@/hooks/use-app-data';
import type { Sale } from '@/lib/types';
import { BillLayout, type BillData, type BillItem } from '@/components/sales/bill-layout';

interface PrintInvoiceProps {
  sale: Sale;
}

export function PrintInvoice({ sale }: PrintInvoiceProps) {
  const { language } = useLanguage();
  const { inventory, companyInfo } = useAppData();

  const customerParts = (sale.customerInfo || '').split(',');
  const patientName = customerParts[0]?.trim() || 'LAL BAHADUR';
  const address = customerParts.slice(1).join(',').trim() || 'ODP, s';

  const billItems: BillItem[] = (sale.items || []).map((item, index) => {
    const medicine = inventory?.find(m => m.id === item.medicineId);
    const name = language === 'np' && medicine?.nepaliName 
      ? medicine.nepaliName 
      : (medicine?.name || (item as any)?.name || 'Medicine Item');
    const price = typeof item.price === 'string' ? parseFloat(item.price) : Number(item.price || 0);
    const qty = Number(item.quantity || 1);
    const gross = (item as any)?.gross !== undefined ? Number((item as any).gross) : qty * price;

    return {
      id: item.medicineId || index,
      medicineId: item.medicineId,
      name,
      quantity: qty,
      price,
      total: gross,
      unit: medicine?.unit || (item as any)?.unit,
    };
  });

  const billData: BillData = {
    billNumber: sale.id || '1',
    date: sale.date || new Date(),
    patientName,
    address,
    items: billItems,
    total: Number(sale.total || 0),
    companyInfo: {
      name: companyInfo?.name || "Sahid Smriti Ayurveda Hospital Pvt. Ltd.",
      nepaliName: (companyInfo as any)?.nepaliName || "शहिद स्मृती आयुर्वेद हस्पिटल प्रा. लि.",
      pan: companyInfo?.pan || "605964428",
      logo: companyInfo?.logo || "/logo.png",
      address: companyInfo?.address || "Balaju, Kathmandu, Nepal",
    },
  };

  return (
    <div className="bg-slate-100 min-h-screen p-4 sm:p-8 flex justify-center items-start print:bg-white print:p-0">
      <BillLayout data={billData} />
    </div>
  );
}