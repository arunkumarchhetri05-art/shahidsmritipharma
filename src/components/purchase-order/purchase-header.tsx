"use client";

import { useState, useEffect } from "react";
import { useLanguage } from "@/hooks/use-language";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, Plus, Loader2, RotateCcw } from "lucide-react";
import { format, isValid } from "date-fns";
import { AddSupplierModal } from "./add-supplier-modal";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Calendar } from "../ui/calendar";
import { cn } from "@/lib/utils";
import { toAD, toBS } from "@/lib/nepali-date-converter";

export interface Supplier {
    id: string;
    name: string;
    pan: string;
    contact: string;
}

interface PurchaseHeaderProps {
    suppliers: Supplier[];
    selectedSupplier: Supplier | null;
    onSupplierChange: (supplier: Supplier) => void;
    onAddSupplier: (supplier: { name: string; pan: string; contactNo: string; }) => void;
    invoiceNumber: string;
    isPurchaseReturn?: boolean;
    onPurchaseReturnChange?: (checked: boolean) => void;
    refBillNumber?: string;
    onLoadBillNumber?: (billNo: string) => Promise<boolean | void>;
    isLoadingBill?: boolean;
    onResetReturnBill?: () => void;
}

export function PurchaseHeader({ 
    suppliers, 
    selectedSupplier, 
    onSupplierChange, 
    onAddSupplier, 
    invoiceNumber,
    isPurchaseReturn = false,
    onPurchaseReturnChange,
    refBillNumber,
    onLoadBillNumber,
    isLoadingBill = false,
    onResetReturnBill
}: PurchaseHeaderProps) {
    const { t } = useLanguage();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [returnQueryBillNo, setReturnQueryBillNo] = useState('');
    
    const today = new Date();
    const [englishDate, setEnglishDate] = useState<Date | undefined>(today);
    const [nepaliDate, setNepaliDate] = useState(toBS(today));
    const [isUpdating, setIsUpdating] = useState(false);

    const handleSupplierSelect = (supplierId: string) => {
        const supplier = suppliers.find(s => s.id === supplierId);
        if (supplier) {
            onSupplierChange(supplier);
        }
    }

    // Validate Nepali date format (YYYY-MM-DD)
    const isValidNepaliDate = (dateStr: string): boolean => {
        const regex = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
        if (!regex.test(dateStr)) return false;
        
        const [year, month, day] = dateStr.split('-').map(Number);
        return year >= 2000 && year <= 2090 && month >= 1 && month <= 12 && day >= 1 && day <= 32;
    };

    const handleEnglishDateChange = (date: Date | undefined) => {
        if (isUpdating) return;
        
        setEnglishDate(date);
        
        if (date && isValid(date)) {
            setIsUpdating(true);
            try {
                const bsDate = toBS(date);
                setNepaliDate(bsDate);
            } catch (error) {
                console.error("Error converting to BS date:", error);
            } finally {
                setIsUpdating(false);
            }
        }
    }

    const handleNepaliDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const bsDate = e.target.value;
        setNepaliDate(bsDate);
        
        if (isUpdating) return;
        
        if (isValidNepaliDate(bsDate)) {
            const [year, month, day] = bsDate.split('-').map(Number);
            setIsUpdating(true);
            try {
                const adDate = toAD({ year, month, day });
                if (adDate && isValid(adDate)) {
                    setEnglishDate(adDate);
                }
            } catch (error) {
                console.error("Error converting to AD date:", error);
            } finally {
                setIsUpdating(false);
            }
        }
    };

    // Sync dates on initial load
    useEffect(() => {
        if (englishDate && isValid(englishDate)) {
            setNepaliDate(toBS(englishDate));
        }
    }, []);

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>{t('purchase_entry')}</CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                        <div className="space-y-2">
                            {isPurchaseReturn ? (
                                !refBillNumber ? (
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="ref-bill-input" className="text-xs font-semibold text-rose-700">
                                                Bill No. to Return
                                            </Label>
                                            <span className="text-[10px] text-muted-foreground">e.g. 1, 2</span>
                                        </div>
                                        <div className="flex gap-1.5">
                                            <Input
                                                id="ref-bill-input"
                                                placeholder="Enter Bill No."
                                                value={returnQueryBillNo}
                                                onChange={(e) => setReturnQueryBillNo(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        if (returnQueryBillNo.trim() && onLoadBillNumber) {
                                                            onLoadBillNumber(returnQueryBillNo.trim());
                                                        }
                                                    }
                                                }}
                                                className="h-9 border-rose-300 focus-visible:ring-rose-500 font-mono"
                                            />
                                            <Button
                                                type="button"
                                                size="sm"
                                                onClick={() => {
                                                    if (returnQueryBillNo.trim() && onLoadBillNumber) {
                                                        onLoadBillNumber(returnQueryBillNo.trim());
                                                    }
                                                }}
                                                disabled={isLoadingBill || !returnQueryBillNo.trim()}
                                                className="bg-rose-600 hover:bg-rose-700 text-white h-9 px-3 shrink-0"
                                            >
                                                {isLoadingBill ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Load"}
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="invoice-no" className="text-xs font-semibold text-rose-700">
                                                Return Bill No.
                                            </Label>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    onResetReturnBill?.();
                                                    setReturnQueryBillNo('');
                                                }}
                                                className="text-[11px] text-rose-600 hover:text-rose-800 underline font-medium"
                                            >
                                                Change Bill
                                            </button>
                                        </div>
                                        <Input
                                            id="invoice-no"
                                            value={invoiceNumber}
                                            readOnly
                                            disabled
                                            className="h-9 bg-rose-50 text-rose-900 border-rose-200 font-bold font-mono"
                                        />
                                        <p className="text-[11px] text-emerald-700 font-medium truncate flex items-center gap-1">
                                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                            Loaded: <span className="font-bold">{refBillNumber}</span>
                                        </p>
                                    </div>
                                )
                            ) : (
                                <>
                                    <Label htmlFor="invoice-no">{t('bill_no') || 'Bill No.'}</Label>
                                    <Input id="invoice-no" value={invoiceNumber} readOnly disabled className="h-9 font-mono" />
                                </>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label>Transaction Type</Label>
                            <div className="flex rounded-lg border bg-muted p-1">
                                <button
                                    type="button"
                                    onClick={() => onPurchaseReturnChange && onPurchaseReturnChange(false)}
                                    className={cn(
                                        "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                                        !isPurchaseReturn 
                                            ? "bg-emerald-600 text-white shadow-sm font-semibold" 
                                            : "text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    Purchase (In)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onPurchaseReturnChange && onPurchaseReturnChange(true)}
                                    className={cn(
                                        "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                                        isPurchaseReturn 
                                            ? "bg-rose-600 text-white shadow-sm font-semibold" 
                                            : "text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    Purchase Return (Out)
                                </button>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="nepali-date">{t('nepali_date')}</Label>
                            <Input 
                                id="nepali-date"
                                placeholder="YYYY-MM-DD"
                                value={nepaliDate} 
                                onChange={handleNepaliDateChange}
                                className={nepaliDate && !isValidNepaliDate(nepaliDate) ? "border-red-500" : ""}
                            />
                            {nepaliDate && !isValidNepaliDate(nepaliDate) && (
                                <p className="text-xs text-red-500">Please use YYYY-MM-DD format (2000-2090)</p>
                            )}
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
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                        <div className="space-y-2 lg:col-span-1">
                            <Label htmlFor="supplier-name">{t('supplier_name')}</Label>
                            <div className="flex gap-2">
                                <Select value={selectedSupplier?.id} onValueChange={handleSupplierSelect}>
                                    <SelectTrigger id="supplier-name">
                                        <SelectValue placeholder="Select a supplier" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {suppliers.map(sup => (
                                            <SelectItem key={sup.id} value={sup.id}>{sup.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Button variant="outline" size="icon" onClick={() => setIsModalOpen(true)}>
                                    <Plus className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    
                        <div className="space-y-2">
                            <Label>{t('pan_no')}</Label>
                            <Input value={selectedSupplier?.pan || ''} readOnly disabled />
                        </div>
                        <div className="space-y-2">
                            <Label>{t('contact_no')}</Label>
                            <Input value={selectedSupplier?.contact || ''} readOnly disabled />
                        </div>
                    </div>
                </CardContent>
            </Card>
            <AddSupplierModal 
                isOpen={isModalOpen}
                onOpenChange={setIsModalOpen}
                onAddSupplier={onAddSupplier}
            />
        </>
    );
}