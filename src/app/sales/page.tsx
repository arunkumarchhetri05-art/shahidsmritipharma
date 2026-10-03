"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { SalesCart } from '@/components/sales/sales-cart';
import { useLanguage } from '@/hooks/use-language';
import { useAppData } from '@/hooks/use-app-data';
import { useToast } from '@/hooks/use-toast';
import type { Medicine, SaleItem } from '@/lib/types';
import { SalesHeader } from '@/components/sales/sales-header';
import { PatientInfo } from '@/components/sales/patient-info';
import { MedicineAutocomplete } from '@/components/sales/medicine-autocomplete';
import { SalesSummary } from '@/components/sales/sales-summary';
import { format } from "date-fns";
import { toBS, toAD } from "@/lib/nepali-date-converter";
import { Calendar as CalendarIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { SalesPreview } from '@/components/sales/sales-preview';
import { exportBillToPdf, printBillDocument, preloadPdfLibs } from '@/components/sales/bill-layout';

if (typeof window !== 'undefined') preloadPdfLibs();
import { Printer, Scan, Loader2, X, FileText, Receipt, ArrowLeftRight, Download } from 'lucide-react';
import { BarcodeScanner } from '@/components/barcode-scanner/barcode-scanner';

export default function SalesPage() {
  const { t } = useLanguage();
  const { addSale, inventory, addMedicine } = useAppData();
  const { toast } = useToast();
  const router = useRouter();

  const [cart, setCart] = useState<SaleItem[]>([]);
  const [patientInfo, setPatientInfo] = useState({
    regNo: '',
    patientType: '',
    patientName: '',
    doctorName: '',
    beemaNo: '',
    claimNo: '',
    paymentMode: 'CASH',
    details: '',
  });
  
  // Date state
  const today = new Date();
  const [englishDate, setEnglishDate] = useState<Date>(today);
  const [nepaliDate, setNepaliDate] = useState<string>(toBS(today));
  const [billNumber, setBillNumber] = useState<number>(1);
  const [returnBillFormatted, setReturnBillFormatted] = useState<string>('SR-00001');
  const [refSaleBillId, setRefSaleBillId] = useState<string | null>(null);
  const [returnQueryBillNo, setReturnQueryBillNo] = useState<string>('');
  const [isLoadingRefBill, setIsLoadingRefBill] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [summaryData, setSummaryData] = useState({ subtotal: 0, tax: 0, total: 0 });
  const [completedSale, setCompletedSale] = useState<{
    items: SaleItem[];
    summary: { subtotal: number; tax: number; total: number };
    patientInfo: typeof patientInfo;
    billNumber: number | string;
  } | null>(null);
  const [isSalesReturn, setIsSalesReturn] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  
  // Dynamic bill number for normal Sale vs Sales Return
  // We "peek" the next number — but the real ID is always generated atomically server-side.
  // We keep a local counter so that after save we just increment locally without a network
  // race that can show the same number twice.
  useEffect(() => {
    const fetchBillNumber = async () => {
      try {
        const url = isSalesReturn
          ? '/api/sales?action=next-bill-number&type=return'
          : '/api/sales?action=next-bill-number';
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          if (isSalesReturn) {
            setReturnBillFormatted(data.formattedNumber || `SR-${String(data.billNumber).padStart(5, '0')}`);
          } else {
            setBillNumber(data.billNumber);
          }
        }
      } catch (error) {
        console.error('Error fetching bill number:', error);
      }
    };
    fetchBillNumber();
    // Only re-fetch when switching between sale / return modes — NOT after every save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSalesReturn]);

  // Load an existing sale for return / refund
  const handleLoadSaleBill = async (billNoToLoad: string) => {
    const query = billNoToLoad.trim();
    if (!query) return;
    try {
      setIsLoadingRefBill(true);
      const res = await fetch(`/api/sales?id=${encodeURIComponent(query)}`);
      if (!res.ok) {
        toast({
          title: "Bill Not Found",
          description: `No sales record found matching "${query}".`,
          variant: "destructive"
        });
        return;
      }
      const sale = await res.json();
      
      // Parse customerInfo
      const customerParts = (sale.customerInfo || '').split(',').map((s: string) => s.trim());
      setPatientInfo({
        regNo: '',
        patientType: customerParts[1] || 'OPD',
        patientName: customerParts[0] || sale.customerInfo || 'Customer',
        doctorName: sale.doctorName || '',
        beemaNo: '',
        claimNo: '',
        paymentMode: 'CASH',
        details: customerParts.slice(2).join(', ') || '',
      });

      // Load items from original sale
      const loadedCart: SaleItem[] = (sale.items || []).map((it: any) => ({
        medicineId: it.medicineId,
        quantity: it.quantity,
        price: parseFloat(it.price) || 0,
        batchId: it.batchId,
        costPrice: parseFloat(it.costPrice) || 0,
      }));
      setCart(loadedCart);

      setRefSaleBillId(sale.id);
      toast({
        title: "Sale Bill Loaded",
        description: `Loaded ${loadedCart.length} items from Sale Bill ${sale.id} (${sale.customerInfo || 'Customer'}).`,
      });
    } catch (err) {
      console.error('Error loading sale bill:', err);
      toast({
        title: "Error",
        description: "Failed to load sales bill details.",
        variant: "destructive"
      });
    } finally {
      setIsLoadingRefBill(false);
    }
  };

  const handleResetReturnBill = () => {
    setRefSaleBillId(null);
    setReturnQueryBillNo('');
    setCart([]);
  };

  const handlePatientInfoChange = (field: keyof typeof patientInfo, value: string) => {
    setPatientInfo(prev => ({...prev, [field]: value}));
  };

  const handleAddMedicine = (medicine: Medicine, quantity: number, price: number) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.medicineId === medicine.id);
      if (existingItem) {
        return prevCart.map(item =>
          item.medicineId === medicine.id
            ? { ...item, quantity: item.quantity + quantity, price: price }
            : item
        );
      }
      return [...prevCart, { medicineId: medicine.id, quantity, price }];
    });
  };

  const handleUpdateQuantity = (medicineId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart(prevCart => prevCart.filter(item => item.medicineId !== medicineId));
    } else {
      setCart(prevCart =>
        prevCart.map(item =>
          item.medicineId === medicineId ? { ...item, quantity } : item
        )
      );
    }
  };

  const handleUpdateItem = (medicineId: string, updates: { quantity: number; price: number; discount: number }) => {
    setCart(prevCart =>
      prevCart.map(item => {
        if (item.medicineId === medicineId) {
          return {
            ...item,
            quantity: updates.quantity,
            price: updates.price,
            discount: updates.discount,
          };
        }
        return item;
      })
    );
  };

  const handleRemoveItem = (medicineId: string) => {
    setCart(prevCart => prevCart.filter(item => item.medicineId !== medicineId));
  };
  
  const { grossTotal, taxTotal, totalWithTax } = useMemo(() => {
    const grossTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discountTotal = cart.reduce((sum, item) => sum + (item.discount || 0), 0);
    const taxableSubtotal = Math.max(0, grossTotal - discountTotal);
    
    // Default 0% tax for Nepal PAN non-VAT pharmacy billing
    const taxTotal = 0;
    const totalWithTax = taxableSubtotal + taxTotal;
    
    return { grossTotal, taxTotal, totalWithTax };
  }, [cart, inventory]);

  const handleClear = () => {
    setCart([]);
    setPatientInfo({
        regNo: '',
        patientType: '',
        patientName: '',
        doctorName: '',
        beemaNo: '',
        claimNo: '',
        paymentMode: 'CASH',
        details: '',
    });
  }

  const handleCompleteSale = async () => {
    if (cart.length === 0) {
        toast({
            variant: "destructive",
            title: t('empty_cart_error_title'),
            description: t('empty_cart_error_desc'),
        });
        return;
    }

    const savedCart = [...cart];
    const savedPatientInfo = { ...patientInfo };
    const savedBillNumber = isSalesReturn ? returnBillFormatted : billNumber;
    const savedSummary = {
      subtotal: grossTotal,
      tax: taxTotal,
      total: totalWithTax
    };

    const newSale = {
      date: englishDate.toISOString(),
      items: cart,
      subtotal: grossTotal,
      tax: taxTotal,
      total: totalWithTax,
      customerInfo: `${patientInfo.patientName}, ${patientInfo.patientType}, ${patientInfo.details}`,
      doctorName: patientInfo.doctorName,
      isSalesReturn: isSalesReturn,
      referenceId: isSalesReturn ? (refSaleBillId || undefined) : undefined,
    };

    try {
      await addSale(newSale);
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Sale Failed",
        description: err?.message || "Could not save sale. Please try again.",
      });
      return;
    }
    
    // Show success message
    toast({
      title: isSalesReturn ? "Sales Return Recorded" : t('sale_complete'),
      description: isSalesReturn ? "Sales return and refund processed successfully." : t('sale_complete_success'),
    });
    
    // Automatically open the preview with saved sale details
    setCompletedSale({
      items: savedCart,
      summary: savedSummary,
      patientInfo: savedPatientInfo,
      billNumber: savedBillNumber
    });
    setSummaryData(savedSummary);
    setIsPreviewOpen(true);
    
    // Clear the form
    handleClear();
    setRefSaleBillId(null);
    setReturnQueryBillNo('');
    
    // Increment bill number locally (server-side always generates the real ID atomically).
    // We do NOT re-fetch from server here to avoid a race condition that causes duplicate display.
    if (isSalesReturn) {
      const currentNum = parseInt(returnBillFormatted.replace(/\D+/g, '')) || 0;
      setReturnBillFormatted(`SR-${String(currentNum + 1).padStart(5, '0')}`);
    } else {
      setBillNumber(prev => prev + 1);
    }
  };
  
  // Date handling functions
  const handleEnglishDateChange = (date: Date | undefined) => {
    if (date) {
      setEnglishDate(date);
      setNepaliDate(toBS(date));
    }
  };

  const handleNepaliDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const bsDate = e.target.value;
    setNepaliDate(bsDate);
    
    // Try to convert to AD, but only if format is YYYY-MM-DD
    const parts = bsDate.split(/[-/.]/);
    if (parts.length === 3) {
      const [year, month, day] = parts.map(Number);
      if (year > 2000 && month >= 1 && month <= 12 && day >= 1 && day <= 32) {
        try {
          const adDate = toAD({ year, month, day });
          if (!isNaN(adDate.getTime())) {
            setEnglishDate(adDate);
          }
        } catch (error) {
          // Invalid Nepali date, do nothing
          console.error("Invalid Nepali date for conversion:", error);
        }
      }
    }
  };

  const handlePrint = () => {
    printBillDocument('printable-bill');
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    toast({
      title: 'Generating PDF...',
      description: 'Creating high-resolution hospital bill PDF',
    });
    try {
      const rawBill = completedSale?.billNumber || (isSalesReturn ? returnBillFormatted : `BILL-${billNumber}`);
      const cleanBill = String(rawBill).replace(/^(INV|RET|BILL)-0*/i, '') || String(rawBill);
      const success = await exportBillToPdf('printable-bill', `Bill_${cleanBill}.pdf`);
      if (success) {
        toast({
          title: 'PDF Downloaded',
          description: `Bill_${cleanBill}.pdf saved successfully`,
        });
      } else {
        toast({
          variant: 'destructive',
          title: 'Export Failed',
          description: 'Could not generate PDF. Please try browser print.',
        });
      }
    } catch (e) {
      console.error('PDF export error:', e);
      toast({
        variant: 'destructive',
        title: 'Export Error',
        description: 'Failed to export bill PDF',
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleBarcodeScan = (data: string) => {
    // Find medicine by item code or barcode
    const medicine = inventory.find(
      item => item.itemCode === data || item.id === data || item.batch === data
    );
    
    if (medicine) {
      // Add to cart
      const newItem: SaleItem = {
        medicineId: medicine.id,
        quantity: 1,
        price: medicine.price
      };
      setCart([...cart, newItem]);
      toast({
        title: 'Item Added',
        description: `${medicine.name} added to cart`
      });
    } else {
      toast({
        title: 'Item Not Found',
        description: `No item found with code: ${data}`,
        variant: 'destructive'
      });
    }
  };

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">{t('sales_entry_title')}</h2>
        <div className="flex gap-2">
          <p className="text-sm text-muted-foreground">{t('patients_entry_form')}</p>
          <BarcodeScanner onScan={handleBarcodeScan}>
            <Button variant="outline" size="sm">
              <Scan className="h-4 w-4 mr-2" />
              Scan Item
            </Button>
          </BarcodeScanner>
        </div>
      </div>

      {/* Custom Sales Header with Date Pickers */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="space-y-2">
              {isSalesReturn ? (
                !refSaleBillId ? (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="ref-sale-bill-input" className="text-xs font-semibold text-rose-700">
                        Bill No. to Return
                      </Label>
                      <span className="text-[10px] text-muted-foreground">e.g. 1, 2, INV-00001</span>
                    </div>
                    <div className="flex gap-1.5">
                      <Input
                        id="ref-sale-bill-input"
                        placeholder="Enter Bill No."
                        value={returnQueryBillNo}
                        onChange={(e) => setReturnQueryBillNo(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (returnQueryBillNo.trim()) {
                              handleLoadSaleBill(returnQueryBillNo.trim());
                            }
                          }
                        }}
                        className="h-9 border-rose-300 focus-visible:ring-rose-500 font-mono"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (returnQueryBillNo.trim()) {
                            handleLoadSaleBill(returnQueryBillNo.trim());
                          }
                        }}
                        disabled={isLoadingRefBill || !returnQueryBillNo.trim()}
                        className="bg-rose-600 hover:bg-rose-700 text-white h-9 px-3 shrink-0"
                      >
                        {isLoadingRefBill ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Load"}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="bill-no" className="text-xs font-semibold text-rose-700">
                        Return Bill No.
                      </Label>
                      <button
                        type="button"
                        onClick={handleResetReturnBill}
                        className="text-[11px] text-rose-600 hover:text-rose-800 underline font-medium"
                      >
                        Change Bill
                      </button>
                    </div>
                    <Input
                      id="bill-no"
                      value={returnBillFormatted}
                      readOnly
                      disabled
                      className="h-9 bg-rose-50 text-rose-900 border-rose-200 font-bold font-mono"
                    />
                    <p className="text-[11px] text-emerald-700 font-medium truncate flex items-center gap-1">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Loaded: <span className="font-bold">{refSaleBillId}</span>
                    </p>
                  </div>
                )
              ) : (
                <>
                  <Label htmlFor="bill-no">{t('bill_no') || 'Bill No.'}</Label>
                  <Input id="bill-no" value={billNumber.toString().padStart(3, '0')} readOnly disabled className="h-9 font-mono" />
                </>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t('nepali_date')}</Label>
              <Input 
                value={nepaliDate} 
                onChange={handleNepaliDateChange}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('english_date')}</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !englishDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {englishDate ? format(englishDate, "dd-MMM-yy") : <span>{t('pick_a_date')}</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={englishDate}
                    onSelect={handleEnglishDateChange}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label>Transaction Type</Label>
              <div className="flex rounded-lg border bg-muted p-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsSalesReturn(false);
                    setRefSaleBillId(null);
                  }}
                  className={cn(
                    "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                    !isSalesReturn 
                      ? "bg-emerald-600 text-white shadow-sm font-semibold" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Sales (Out)
                </button>
                <button
                  type="button"
                  onClick={() => setIsSalesReturn(true)}
                  className={cn(
                    "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                    isSalesReturn 
                      ? "bg-rose-600 text-white shadow-sm font-semibold" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Sales Return (In)
                </button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <PatientInfo info={patientInfo} onChange={handlePatientInfoChange} />
      <MedicineAutocomplete onAdd={handleAddMedicine} addMedicine={addMedicine} />
      
      {/* Full-Width Dynamic POS Line Items Grid */}
      <div className="w-full">
        <SalesCart 
          cart={cart}
          inventory={inventory}
          onUpdateQuantity={handleUpdateQuantity}
          onUpdateItem={handleUpdateItem}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClear}
        />
      </div>
      
      {/* Summary with Vertically Aligned Action Buttons */}
      <SalesSummary 
        grossTotal={grossTotal}
        taxTotal={taxTotal}
        totalWithTax={totalWithTax}
        onSave={handleCompleteSale}
        onCancel={handleClear}
        onPreview={() => setIsPreviewOpen(true)}
      />
      
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-5xl w-[98vw] max-h-[94vh] flex flex-col p-0 overflow-hidden bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 shadow-2xl rounded-2xl">
          {/* Sticky Modal Action Header */}
          <div className="flex items-center justify-between px-6 py-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Bill Preview
                  </DialogTitle>
                  <Badge variant="outline" className={`font-mono text-xs ${isSalesReturn ? 'border-amber-400 text-amber-700 bg-amber-50' : 'border-emerald-400 text-emerald-700 bg-emerald-50'}`}>
                    {isSalesReturn ? <ArrowLeftRight className="h-3 w-3 mr-1" /> : <Receipt className="h-3 w-3 mr-1" />}
                    {completedSale?.billNumber || (isSalesReturn ? returnBillFormatted : `BILL-${billNumber}`)}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">Official bill preview & duplicate print layout (Customer & Hospital Copy)</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportPdf}
                disabled={isExportingPdf}
                className="h-8 text-xs font-semibold gap-1.5 border-slate-300 hover:bg-slate-50 text-slate-700"
              >
                {isExportingPdf ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5 text-blue-600" />}
                <span>{isExportingPdf ? 'Exporting...' : 'Export PDF'}</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="h-8 text-xs font-semibold gap-1.5 border-slate-200 hover:bg-slate-100"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Bill</span>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsPreviewOpen(false)}
                className="h-8 w-8 rounded-full text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Scrollable Preview Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-200/70 dark:bg-slate-900/50">
            <SalesPreview 
              items={completedSale?.items || cart}
              summary={completedSale?.summary || { subtotal: grossTotal, tax: taxTotal, total: totalWithTax }}
              patientInfo={completedSale?.patientInfo || patientInfo}
              billNumber={completedSale?.billNumber || (isSalesReturn ? returnBillFormatted : billNumber)}
            />
          </div>

          {/* Sticky Modal Footer */}
          <div className="flex items-center justify-between px-6 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shrink-0">
            <span className="text-xs text-slate-500 font-mono">
              Total {(completedSale?.items || cart).length} line items
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsPreviewOpen(false)}>
                Back to Edit
              </Button>
              <Button 
                variant="outline"
                size="sm" 
                onClick={handleExportPdf}
                disabled={isExportingPdf}
                className="border-slate-300 hover:bg-slate-50 text-slate-700 gap-1.5"
              >
                {isExportingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4 text-blue-600" />}
                Export PDF
              </Button>
              <Button size="sm" onClick={handlePrint} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5">
                <Printer className="h-4 w-4" />
                Print Bill
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}