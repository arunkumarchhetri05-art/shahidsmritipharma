"use client";

import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Printer, Edit, X, RefreshCw, ShoppingCart, ArrowLeftRight, 
  Building2, Phone, Mail, MapPin, FileText, CheckCircle2, ShieldCheck, User
} from "lucide-react";
import { useAppData } from "@/hooks/use-app-data";

interface PurchaseBillModalProps {
  orderId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: (id: string) => void;
}

// Convert numbers to Indian / Nepali English words (Crore, Lakh, Thousand)
function numberToSouthAsianWords(num: number): string {
  const n = Math.floor(Math.abs(num));
  if (n === 0) return "Zero Rupees Only";

  const singleDigits = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function convertTwoDigits(val: number): string {
    if (val === 0) return "";
    if (val < 10) return singleDigits[val];
    if (val < 20) return teens[val - 10];
    const t = Math.floor(val / 10);
    const rem = val % 10;
    return tens[t] + (rem > 0 ? " " + singleDigits[rem] : "");
  }

  function convertThreeDigits(val: number): string {
    const hundred = Math.floor(val / 100);
    const rem = val % 100;
    let res = "";
    if (hundred > 0) {
      res += singleDigits[hundred] + " Hundred";
      if (rem > 0) res += " ";
    }
    if (rem > 0) {
      res += convertTwoDigits(rem);
    }
    return res;
  }

  const crore = Math.floor(n / 10000000);
  const remCrore = n % 10000000;
  const lakh = Math.floor(remCrore / 100000);
  const remLakh = remCrore % 100000;
  const thousand = Math.floor(remLakh / 1000);
  const remThousand = remLakh % 1000;

  let result = "";
  if (crore > 0) {
    result += convertTwoDigits(crore) + " Crore ";
  }
  if (lakh > 0) {
    result += convertTwoDigits(lakh) + " Lakh ";
  }
  if (thousand > 0) {
    result += convertTwoDigits(thousand) + " Thousand ";
  }
  if (remThousand > 0) {
    result += convertThreeDigits(remThousand) + " ";
  }

  const paisa = Math.round((Math.abs(num) - n) * 100);
  let finalStr = result.trim() + " Rupees";
  if (paisa > 0) {
    finalStr += " and " + convertTwoDigits(paisa) + " Paisa";
  }
  return finalStr + " Only";
}

export function PurchaseBillModal({ orderId, isOpen, onClose, onEdit }: PurchaseBillModalProps) {
  const { companyInfo } = useAppData();
  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !orderId) {
      setOrder(null);
      return;
    }

    const fetchOrder = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/purchase-orders?id=${encodeURIComponent(orderId.trim())}`);
        if (!res.ok) {
          throw new Error(`Failed to load purchase order (${res.status})`);
        }
        const data = await res.json();
        setOrder(data);
      } catch (err: any) {
        console.error("Error loading purchase order:", err);
        setError(err.message || "Failed to load order");
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [isOpen, orderId]);

  const handlePrint = () => {
    window.print();
  };

  const isReturn = order?.isPurchaseReturn || String(order?.id).startsWith("PR-");
  const subtotal = parseFloat(String(order?.subtotal ?? 0)) || 0;
  const discount = parseFloat(String(order?.discount ?? 0)) || 0;
  const vat = parseFloat(String(order?.vat ?? 0)) || 0;
  const total = parseFloat(String(order?.total ?? 0)) || 0;
  const currency = companyInfo?.currency || "Rs.";

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl w-[96vw] max-h-[92vh] flex flex-col p-0 overflow-hidden bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl">
        {/* Style injection for flawless printing */}
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            body * {
              visibility: hidden !important;
            }
            #printable-purchase-bill, #printable-purchase-bill * {
              visibility: visible !important;
            }
            #printable-purchase-bill {
              position: fixed !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              height: auto !important;
              margin: 0 !important;
              padding: 24px !important;
              background: white !important;
              color: black !important;
              box-shadow: none !important;
              border: none !important;
              z-index: 999999 !important;
            }
            .no-print {
              display: none !important;
            }
          }
        `}} />

        {/* Modal Action Header */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Purchase Invoice / Bill Details
                </DialogTitle>
                {order && (
                  <Badge variant="outline" className={`font-mono text-xs ${isReturn ? 'border-amber-400 text-amber-700 bg-amber-50' : 'border-blue-400 text-blue-700 bg-blue-50'}`}>
                    {isReturn ? <ArrowLeftRight className="h-3 w-3 mr-1" /> : <ShoppingCart className="h-3 w-3 mr-1" />}
                    {order.id}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500">Official verified inventory entry record</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              disabled={loading || !order}
              className="h-8 text-xs font-semibold gap-1.5 border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Bill</span>
            </Button>
            {onEdit && order && !isReturn && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onEdit(order.id);
                }}
                className="h-8 text-xs font-semibold gap-1.5 border-blue-200 text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-950"
              >
                <Edit className="h-3.5 w-3.5" />
                <span>Edit Order</span>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Scrollable Bill Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 text-slate-400">
              <RefreshCw className="h-8 w-8 animate-spin mb-3 text-blue-600" />
              <p className="text-sm font-semibold">Loading purchase bill details...</p>
            </div>
          ) : error ? (
            <div className="p-8 text-center bg-red-50 dark:bg-red-950/40 rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400">
              <p className="font-semibold">{error}</p>
              <Button variant="outline" size="sm" onClick={onClose} className="mt-4">
                Close
              </Button>
            </div>
          ) : !order ? (
            <div className="p-8 text-center text-slate-400">No bill data found.</div>
          ) : (
            /* Printable Document Card */
            <div
              id="printable-purchase-bill"
              className="bg-white text-slate-900 p-6 sm:p-8 rounded-xl border border-slate-200 shadow-sm max-w-3xl mx-auto font-sans"
            >
              {/* Document Header */}
              <div className="border-b-2 border-slate-900 pb-5 mb-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h1 className="text-2xl font-black tracking-tight text-slate-950 uppercase">
                      {companyInfo?.name || "Electric Store"}
                    </h1>
                    <div className="text-xs text-slate-600 mt-1 space-y-0.5">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3 w-3 text-slate-400" />
                        {companyInfo?.address || "Kathmandu, Nepal"}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3 w-3 text-slate-400" />
                        {(companyInfo as any)?.phone || "+977-1-4XXXXXX"}
                        {companyInfo?.pan && (
                          <span className="ml-2 font-mono font-semibold">PAN/VAT: {companyInfo.pan}</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200 shrink-0 min-w-[200px]">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full inline-block mb-1">
                      {isReturn ? "Purchase Return Memo" : "Purchase Invoice / GRN"}
                    </span>
                    <div className="text-lg font-black font-mono text-slate-950 tracking-tight">
                      {order.id}
                    </div>
                    <div className="text-xs text-slate-600 font-medium mt-1">
                      Date: {new Date(order.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Vendor & Transaction Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                {/* Supplier Information Card */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-blue-600" />
                    Supplier / Vendor Details
                  </div>
                  <div className="font-bold text-sm text-slate-900">{order.supplierName || "General Electric Suppliers"}</div>
                  <div className="text-xs text-slate-600 mt-1 space-y-0.5 font-medium">
                    <p>PAN / Tax ID: <span className="font-mono font-semibold text-slate-800">{order.supplierPan || "N/A (Exempt / Local)"}</span></p>
                    <p>Contact: <span>{order.supplierContact || "9800000000"}</span></p>
                  </div>
                </div>

                {/* Entry & Ledger Metadata */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Accounting & Inventory Status
                  </div>
                  <div className="text-xs text-slate-700 space-y-1 font-medium">
                    <p className="flex justify-between">
                      <span className="text-slate-500">Transaction Type:</span>
                      <span className="font-semibold text-slate-900">{isReturn ? "Stock Out / Return" : "Stock Receipt (Inbound)"}</span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-slate-500">Payment Status:</span>
                      <span className="font-semibold text-emerald-700">Verified & Posted</span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-slate-500">Total Lines:</span>
                      <span className="font-mono font-bold text-slate-900">{order.items?.length || 0} items</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden mb-6">
                <Table>
                  <TableHeader className="bg-slate-100">
                    <TableRow className="border-b border-slate-200">
                      <TableHead className="w-10 text-[11px] font-bold text-slate-600 uppercase text-center">#</TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-600 uppercase">Item Description</TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-600 uppercase">Category</TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-600 uppercase text-center">Unit</TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-600 uppercase text-right">Qty</TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-600 uppercase text-right">Cost Rate (Rs.)</TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-600 uppercase text-right pr-4">Total (Rs.)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(!order.items || order.items.length === 0) ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-6 text-slate-400">
                          No line items found for this order.
                        </TableCell>
                      </TableRow>
                    ) : (
                      order.items.map((item: any, idx: number) => {
                        const qty = parseFloat(String(item.quantity)) || 0;
                        const cost = parseFloat(String(item.costPrice)) || 0;
                        const gross = parseFloat(String(item.gross)) || (qty * cost);

                        return (
                          <TableRow key={item.medicineId ? `${item.medicineId}-${idx}` : idx} className="border-b border-slate-100 hover:bg-slate-50/80 transition-colors">
                            <TableCell className="text-center text-xs font-semibold text-slate-400">
                              {idx + 1}
                            </TableCell>
                            <TableCell>
                              <div className="text-xs font-bold text-slate-900">
                                {item.name || item.medicineName || "Item"}
                              </div>
                              {item.medicineId && (
                                <div className="text-[10px] font-mono text-slate-500">
                                  {item.medicineId}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="text-xs text-slate-600">
                              <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded font-medium text-slate-700">
                                {item.category || "General"}
                              </span>
                            </TableCell>
                            <TableCell className="text-center text-xs font-medium text-slate-600 uppercase">
                              {item.unit || item.uom || "Piece"}
                            </TableCell>
                            <TableCell className="text-right text-xs font-bold font-mono text-slate-900">
                              {qty}
                            </TableCell>
                            <TableCell className="text-right text-xs font-mono text-slate-700">
                              {cost.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell className="text-right text-xs font-black font-mono text-slate-900 pr-4">
                              {gross.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Financial Summary & In-Words */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-end mb-10">
                {/* Left: Amount in Words */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Amount Chargeable (In Words):
                  </div>
                  <p className="text-xs font-bold text-slate-900 leading-relaxed italic">
                    {numberToSouthAsianWords(total)}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-2">
                    Note: Goods received in sound condition and verified against purchase specification.
                  </p>
                </div>

                {/* Right: Totals Breakdown */}
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 text-slate-600">
                    <span className="font-semibold">Sub Total (Gross):</span>
                    <span className="font-mono font-medium">
                      {currency} {subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between py-1 text-emerald-700 font-semibold">
                      <span>Trade Discount:</span>
                      <span className="font-mono">
                        -{currency} {discount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between py-1 text-slate-600">
                    <span className="font-semibold">VAT / Taxes:</span>
                    <span className="font-mono">
                      {vat > 0
                        ? `${currency} ${vat.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : "0.00 (Exempt / PAN)"}
                    </span>
                  </div>
                  <div className="flex justify-between py-2.5 px-3 rounded-lg bg-blue-50/80 border border-blue-200 text-blue-950 font-black text-sm">
                    <span className="uppercase tracking-tight">Grand Total:</span>
                    <span className="font-mono text-base text-blue-900">
                      {currency} {total.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Signatures & Verification Block */}
              <div className="grid grid-cols-3 gap-4 pt-10 border-t border-slate-200 text-center text-xs text-slate-600">
                <div>
                  <div className="border-t border-dashed border-slate-400 pt-1.5 mx-2 font-medium">
                    Storekeeper / Entry
                  </div>
                </div>
                <div>
                  <div className="border-t border-dashed border-slate-400 pt-1.5 mx-2 font-medium">
                    Receiver's Signature
                  </div>
                </div>
                <div>
                  <div className="border-t border-dashed border-slate-400 pt-1.5 mx-2 font-bold text-slate-900">
                    Authorized Signatory
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
