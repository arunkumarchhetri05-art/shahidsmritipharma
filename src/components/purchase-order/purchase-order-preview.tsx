"use client";

import React from 'react';
import Image from 'next/image';
import { useLanguage } from '@/hooks/use-language';
import { useAppData } from '@/hooks/use-app-data';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import type { PurchaseOrderItem } from '@/app/purchase-order/page';
import type { Supplier } from './purchase-header';
import { numberToSouthAsianWords, formatIndianNumber } from '@/lib/utils';
import { Building2, Phone, MapPin, ShoppingCart, ArrowLeftRight, CheckCircle2 } from 'lucide-react';

interface PurchaseOrderPreviewProps {
  items: PurchaseOrderItem[];
  supplier: Supplier | null;
  summary: {
    subtotal: number;
    discount: number;
    vat: number;
    grandTotal: number;
  };
  poNumber?: string | number;
  isPurchaseReturn?: boolean;
}

export function PurchaseOrderPreview({ 
  items, 
  supplier, 
  summary, 
  poNumber,
  isPurchaseReturn = false 
}: PurchaseOrderPreviewProps) {
  const { language } = useLanguage();
  const { inventory, companyInfo } = useAppData();

  const companyName = companyInfo?.name || "Shahid Smiriti Ayurvedic Pharmacy";
  const companyPan = companyInfo?.pan || "304892145";
  const companyAddress = companyInfo?.address || "Main Road, Biratnagar, Morang, Nepal";
  const companyPhone = (companyInfo as any)?.phone || "+977-21-523456";

  const displayBillNo = poNumber 
    ? (typeof poNumber === 'number' ? poNumber.toString().padStart(3, '0') : poNumber)
    : (isPurchaseReturn ? `PR-${Date.now().toString().slice(-4)}` : `PO-${Date.now().toString().slice(-4)}`);

  const subtotal = parseFloat(String(summary?.subtotal ?? 0)) || 0;
  const discount = parseFloat(String(summary?.discount ?? 0)) || 0;
  const vat = parseFloat(String(summary?.vat ?? 0)) || 0;
  const taxableAmount = Math.max(0, subtotal - discount);
  const grandTotal = parseFloat(String(summary?.grandTotal ?? (summary as any)?.total ?? (taxableAmount + vat))) || 0;

  return (
    <div 
      id="printable-po" 
      className="bg-white text-slate-900 p-6 sm:p-8 rounded-xl border border-slate-200 shadow-sm max-w-3xl mx-auto font-sans print:p-0 print:border-0 print:shadow-none"
    >
      {/* Document Header */}
      <div className="border-b-2 border-slate-900 pb-5 mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3.5">
            <div className="relative h-16 w-16 shrink-0 rounded-xl overflow-hidden border border-slate-200 bg-white p-1 shadow-sm">
              <Image 
                src={companyInfo?.logo || "/logo.png"} 
                alt={companyName}
                width={64}
                height={64}
                className="h-full w-full object-contain"
                priority
              />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-950 uppercase">
                {companyName}
              </h1>
              <div className="text-xs text-slate-600 mt-1 space-y-0.5">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3 w-3 text-slate-400" />
                  {companyAddress}
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3 w-3 text-slate-400" />
                  {companyPhone}
                  {companyPan && (
                    <span className="ml-2 font-mono font-semibold">PAN/VAT: {companyPan}</span>
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="text-left sm:text-right bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200 shrink-0 min-w-[210px]">
            <div className="flex items-center justify-start sm:justify-end gap-1.5 mb-1">
              <Badge 
                variant="outline" 
                className={`font-semibold text-xs px-2 py-0.5 gap-1 ${
                  isPurchaseReturn 
                    ? 'border-amber-400 text-amber-800 bg-amber-50' 
                    : 'border-blue-400 text-blue-800 bg-blue-50'
                }`}
              >
                {isPurchaseReturn ? <ArrowLeftRight className="h-3 w-3" /> : <ShoppingCart className="h-3 w-3" />}
                {isPurchaseReturn ? 'PURCHASE RETURN' : 'PURCHASE ORDER'}
              </Badge>
            </div>
            <p className="font-mono text-base font-bold text-slate-900">
              {displayBillNo}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Date: {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
            </p>
          </div>
        </div>
      </div>

      {/* Supplier & Order Meta */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50/80 border border-slate-200 mb-6 text-xs">
        <div>
          <span className="font-bold text-slate-500 uppercase tracking-wider block mb-1">
            {isPurchaseReturn ? 'Return To Supplier' : 'Supplier Details'}
          </span>
          <p className="text-sm font-bold text-slate-900">{supplier?.name || 'Walk-in / Cash Supplier'}</p>
          {supplier?.pan && supplier.pan !== 'N/A' && (
            <p className="text-slate-600 mt-0.5 font-mono">PAN: {supplier.pan}</p>
          )}
          {supplier?.contact && (
            <p className="text-slate-600 mt-0.5">Phone: {supplier.contact}</p>
          )}
        </div>

        <div className="sm:text-right space-y-1">
          <span className="font-bold text-slate-500 uppercase tracking-wider block mb-1">Transaction Terms</span>
          <p className="text-slate-700">Payment Mode: <span className="font-semibold text-slate-900">Cash / Credit</span></p>
          <p className="text-slate-700">Currency: <span className="font-semibold text-slate-900">NPR (Rs.)</span></p>
          <p className="text-slate-700 flex items-center sm:justify-end gap-1">
            Status: <span className="inline-flex items-center text-emerald-700 font-semibold gap-0.5"><CheckCircle2 className="h-3 w-3" /> Verified</span>
          </p>
        </div>
      </div>

      {/* Item List Table with (Rs.) in column header */}
      <div className="rounded-xl border border-slate-200 overflow-hidden mb-6">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-100 hover:bg-slate-100">
              <TableHead className="w-12 text-center text-xs font-bold text-slate-700">#</TableHead>
              <TableHead className="w-24 text-xs font-bold text-slate-700">Item Code</TableHead>
              <TableHead className="text-xs font-bold text-slate-700">Item Name & Description</TableHead>
              <TableHead className="text-center w-16 text-xs font-bold text-slate-700">Qty</TableHead>
              <TableHead className="text-right w-28 text-xs font-bold text-slate-700">Cost Price (Rs.)</TableHead>
              <TableHead className="text-right w-28 text-xs font-bold text-slate-700 pr-4">Gross (Rs.)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-slate-400 text-xs">
                  No items listed on this purchase order
                </TableCell>
              </TableRow>
            ) : (
              items.map((item, index) => {
                const medicine = inventory.find(m => m.id === item.medicineId);
                const name = (language === 'np' ? medicine?.nepaliName : medicine?.name) || (item as any)?.name || medicine?.name || 'Item';
                const unit = medicine?.unit || (item as any)?.unit || 'Unit';
                const code = medicine?.itemCode || (item.medicineId ? String(item.medicineId).slice(-6).toUpperCase() : `ITM-${index + 1}`);
                const costPriceNum = parseFloat(String(item.costPrice ?? 0)) || 0;
                const grossNum = parseFloat(String(item.gross ?? (costPriceNum * item.quantity))) || 0;

                return (
                  <TableRow key={`${item.medicineId || 'item'}-${index}`} className="border-b border-slate-100 hover:bg-slate-50/50">
                    <TableCell className="text-center text-xs text-slate-500 font-mono">{index + 1}</TableCell>
                    <TableCell className="text-xs font-mono font-medium text-slate-600">{code}</TableCell>
                    <TableCell className="text-xs">
                      <div className="font-semibold text-slate-900">{name}</div>
                      <div className="text-[11px] text-slate-500">Unit: {unit}</div>
                    </TableCell>
                    <TableCell className="text-center text-xs font-bold text-slate-900 font-mono">{item.quantity}</TableCell>
                    <TableCell className="text-right text-xs font-mono text-slate-700">{formatIndianNumber(costPriceNum)}</TableCell>
                    <TableCell className="text-right text-xs font-mono font-bold text-slate-900 pr-4">{formatIndianNumber(grossNum)}</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Summary Breakdown & Words */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start pt-2">
        <div className="sm:col-span-7 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Amount in Words</p>
          <p className="text-xs font-medium text-slate-800 italic leading-relaxed">
            {numberToSouthAsianWords(grandTotal)}
          </p>
          {items.length > 0 && (
            <p className="text-[11px] text-slate-500 mt-2">
              Total items: <span className="font-semibold text-slate-700">{items.length}</span> | 
              Total quantity: <span className="font-semibold text-slate-700">{items.reduce((s, it) => s + (Number(it.quantity) || 0), 0)}</span>
            </p>
          )}
        </div>

        <div className="sm:col-span-5 bg-white p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Gross Subtotal (Rs.):</span>
            <span className="font-mono font-semibold text-slate-900">{formatIndianNumber(subtotal)}</span>
          </div>

          {discount > 0 && (
            <div className="flex justify-between text-emerald-600">
              <span>Discount (Rs.):</span>
              <span className="font-mono font-semibold">-{formatIndianNumber(discount)}</span>
            </div>
          )}

          {discount > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>Taxable Amount (Rs.):</span>
              <span className="font-mono font-semibold text-slate-900">{formatIndianNumber(taxableAmount)}</span>
            </div>
          )}

          <div className="flex justify-between text-slate-600">
            <span>VAT (13%) (Rs.):</span>
            <span className="font-mono font-semibold text-violet-700">{formatIndianNumber(vat)}</span>
          </div>

          <div className="flex justify-between text-sm font-black border-t-2 border-slate-900 pt-2 text-slate-950">
            <span>Grand Total (Rs.):</span>
            <span className="font-mono">{formatIndianNumber(grandTotal)}</span>
          </div>
        </div>
      </div>

      {/* Signature Section */}
      <div className="grid grid-cols-3 gap-6 pt-16 mt-8 text-center text-xs text-slate-600 border-t border-slate-100">
        <div>
          <div className="border-t border-slate-400 pt-1.5 font-medium">Prepared By</div>
          <div className="text-[10px] text-slate-400">Inventory Clerk</div>
        </div>
        <div>
          <div className="border-t border-slate-400 pt-1.5 font-medium">Receiver / Verified</div>
          <div className="text-[10px] text-slate-400">Storekeeper</div>
        </div>
        <div>
          <div className="border-t border-slate-400 pt-1.5 font-bold text-slate-900">Authorized Signatory</div>
          <div className="text-[10px] text-slate-400">Shahid Smiriti Pharmacy Mgmt</div>
        </div>
      </div>
    </div>
  );
}
