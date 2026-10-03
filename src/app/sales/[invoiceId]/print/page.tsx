"use client";

import React, { useEffect, useState, use } from 'react';
import { useAppData } from '@/hooks/use-app-data';
import { PrintInvoice } from '@/components/print-invoice';
import type { Sale } from '@/lib/types';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Printer, Download, Loader2 } from 'lucide-react';
import { exportBillToPdf, printBillDocument, preloadPdfLibs } from '@/components/sales/bill-layout';
import { useToast } from '@/hooks/use-toast';

export default function PrintPage({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = use(params);
  const { sales } = useAppData();
  const { toast } = useToast();
  const [sale, setSale] = useState<Sale | null | undefined>(undefined);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    preloadPdfLibs();
  }, []);

  useEffect(() => {
    const foundSale = sales.find(s => s.id === invoiceId);
    setSale(foundSale || null);
  }, [sales, invoiceId]);

  // If the sale exists but items are missing (e.g., loaded from list API), fetch full details
  useEffect(() => {
    const fetchSaleWithItems = async () => {
      if (sale && (!sale.items || sale.items.length === 0)) {
        try {
          const res = await fetch(`/api/sales/${invoiceId}`);
          if (res.ok) {
            const fullSale = await res.json();
            setSale(fullSale);
          }
        } catch (err) {
          console.warn('Failed to fetch full sale details:', err);
        }
      }
    };
    fetchSaleWithItems();
  }, [sale, invoiceId]);

  const handleExportPdf = async () => {
    setIsExporting(true);
    toast({
      title: 'Generating PDF...',
      description: 'Rendering high-resolution hospital bill PDF',
    });
    try {
      const cleanBill = String(sale?.id || invoiceId).replace(/^(INV|RET|BILL)-0*/i, '') || invoiceId;
      const ok = await exportBillToPdf('printable-bill', `Bill_${cleanBill}.pdf`);
      if (ok) {
        toast({
          title: 'PDF Downloaded',
          description: `Bill_${cleanBill}.pdf saved to your Downloads folder`,
        });
      } else {
        toast({
          variant: 'destructive',
          title: 'Export Failed',
          description: 'Could not generate the PDF. Please use Print → Save as PDF.',
        });
      }
    } catch (e) {
      console.error('PDF export error:', e);
      toast({ variant: 'destructive', title: 'Export Error', description: String(e) });
    } finally {
      setIsExporting(false);
    }
  };

  if (sale === undefined) {
    return <div className="flex items-center justify-center h-screen">Loading bill...</div>;
  }

  if (sale === null) {
    return notFound();
  }
  
  return (
    <div className="bg-slate-100 min-h-screen">
      <div className="flex justify-center items-center gap-3 p-4 print:hidden bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50">
        <Button variant="outline" size="sm" onClick={() => window.history.back()}>
          Back to Sales
        </Button>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleExportPdf} 
          disabled={isExporting}
          className="border-slate-300 hover:bg-slate-50 gap-1.5"
        >
          {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4 text-blue-600" />}
          Export PDF
        </Button>
        <Button size="sm" onClick={() => printBillDocument('printable-bill')} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5">
          <Printer className="h-4 w-4" />
          Print Bill
        </Button>
      </div>
      <div className="p-4 sm:p-8 flex justify-center">
        <PrintInvoice sale={sale} />
      </div>
    </div>
  );
}
