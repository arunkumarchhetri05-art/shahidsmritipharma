"use client";

import { useState, useEffect } from "react";
import { useLanguage } from "@/hooks/use-language";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Textarea } from "../ui/textarea";

interface PurchaseSummaryProps {
    subtotal: number;
    onSave: (data: { subtotal: number, discount: number, vat: number, grandTotal: number }) => void;
    onCancel: () => void;
    onPreview: (data: { subtotal: number, discount: number, vat: number, grandTotal: number }) => void;
}

export function PurchaseSummary({ subtotal, onSave, onCancel, onPreview }: PurchaseSummaryProps) {
    const { t } = useLanguage();
    const [discount, setDiscount] = useState(0);
    const [vat, setVat] = useState(13);

    // Guard: subtotal may arrive as a string from the DB/API
    const safeSubtotal = parseFloat(String(subtotal ?? 0)) || 0;
    const discountAmount = (safeSubtotal * discount) / 100;
    const taxableAmount = safeSubtotal - discountAmount;
    const vatAmount = (taxableAmount * vat) / 100;
    const grandTotal = taxableAmount + vatAmount;

    const handlePreviewClick = () => {
        onPreview({
            subtotal,
            discount: discountAmount,
            vat: vatAmount,
            grandTotal,
        });
    };

    const handleSaveClick = () => {
        onSave({
            subtotal,
            discount: discountAmount,
            vat: vatAmount,
            grandTotal,
        });
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="remarks">{t('remarks')}</Label>
                    <Textarea id="remarks" placeholder={t('remarks')} rows={5} />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="mode-of-payment">{t('mode_of_payment')}</Label>
                     <Select defaultValue="CASH">
                        <SelectTrigger id="mode-of-payment" className="w-[180px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="CASH">CASH</SelectItem>
                            <SelectItem value="CREDIT">CREDIT</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <div className="flex flex-col items-end">
                <div className="space-y-2 w-full max-w-sm">
                     <div className="flex items-center justify-between text-sm">
                        <Label>{t('gross')}</Label>
                        <Input value={safeSubtotal.toFixed(2)} readOnly disabled className="w-32 h-8 text-right bg-muted" />
                    </div>
                    <div className="flex items-center justify-between text-sm">
                        <Label htmlFor="discount">{t('discount')}</Label>
                        <div className="flex items-center gap-2">
                             <Input 
                                id="discount" 
                                type="number" 
                                value={discount}
                                onChange={(e) => setDiscount(Number(e.target.value))}
                                className="w-16 h-8 text-right"
                            />
                            <Input 
                                type="number" 
                                value={discountAmount.toFixed(2)}
                                readOnly
                                disabled
                                className="w-32 h-8 text-right bg-muted"
                            />
                        </div>
                    </div>
                     <div className="flex items-center justify-between text-sm">
                        <Label>{t('taxable_amount')}</Label>
                         <Input value={taxableAmount.toFixed(2)} readOnly disabled className="w-32 h-8 text-right bg-muted" />
                    </div>
                     <div className="flex items-center justify-between text-sm">
                        <Label htmlFor="vat">{t('vat')}</Label>
                         <div className="flex items-center gap-2">
                             <Input 
                                id="vat" 
                                type="number" 
                                value={vat}
                                onChange={(e) => setVat(Number(e.target.value))}
                                className="w-16 h-8 text-right"
                            />
                            <Input 
                                type="number" 
                                value={vatAmount.toFixed(2)}
                                readOnly
                                disabled
                                className="w-32 h-8 text-right bg-muted"
                            />
                        </div>
                    </div>
                    <div className="flex items-center justify-between font-bold text-base pt-2">
                        <Label>{t('grand_total')}</Label>
                        <Input value={grandTotal.toFixed(2)} readOnly disabled className="w-32 h-10 text-right font-bold text-base" />
                    </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                    <Button variant="outline" onClick={handlePreviewClick}>{t('print_preview')}</Button>
                    <Button onClick={handleSaveClick}>{t('save')}</Button>
                    <Button variant="destructive" onClick={onCancel}>{t('cancel')}</Button>
                </div>
            </div>
        </div>
    );
}
