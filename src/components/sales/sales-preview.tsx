"use client";

import React from 'react';
import { useLanguage } from '@/hooks/use-language';
import { useAppData } from '@/hooks/use-app-data';
import type { SaleItem } from '@/lib/types';
import { BillLayout, type BillData, type BillItem } from './bill-layout';

interface SalesPreviewProps {
  items: SaleItem[];
  summary: {
    subtotal: number;
    tax: number;
    total: number;
  };
  patientInfo?: {
    regNo?: string;
    patientType?: string;
    patientName?: string;
    doctorName?: string;
    beemaNo?: string;
    claimNo?: string;
    paymentMode?: string;
    details?: string;
    pan?: string;
    contact?: string;
  };
  billNumber: number | string;
}

export function SalesPreview({ items, summary, patientInfo, billNumber }: SalesPreviewProps) {
  const { language } = useLanguage();
  const { inventory, companyInfo } = useAppData();

  // Map sale items to normalized BillItem
  const billItems: BillItem[] = (items || []).map((item, index) => {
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

  const itemsTotal = billItems.reduce((acc, it) => acc + (it.total !== undefined ? it.total : it.price * it.quantity), 0);
  const total = Number(summary?.total) > 0 ? Number(summary.total) : itemsTotal;

  const billData: BillData = {
    billNumber,
    date: new Date(),
    patientName: patientInfo?.patientName || 'LAL BAHADUR',
    address: patientInfo?.details || patientInfo?.contact || 'ODP, s',
    items: billItems,
    total,
    companyInfo: {
      name: companyInfo?.name || "Sahid Smriti Ayurveda Hospital Pvt. Ltd.",
      nepaliName: (companyInfo as any)?.nepaliName || "शहिद स्मृती आयुर्वेद हस्पिटल प्रा. लि.",
      pan: companyInfo?.pan || "605964428",
      logo: companyInfo?.logo || "/logo.png",
      address: companyInfo?.address || "Balaju, Kathmandu, Nepal",
    },
  };

  return (
    <div className="w-full flex justify-center py-2 select-text">
      <BillLayout data={billData} />
    </div>
  );
}