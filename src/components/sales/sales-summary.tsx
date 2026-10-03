"use client";

import { useState } from "react";
import { useLanguage } from "@/hooks/use-language";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Save, Eye, RotateCcw, Wallet, ArrowRightLeft } from "lucide-react";
import { useAppData } from "@/hooks/use-app-data";

interface SalesSummaryProps {
    grossTotal: number;
    taxTotal: number;
    totalWithTax: number;
    onSave: () => void;
    onCancel: () => void;
    onPreview?: () => void;
}

export function SalesSummary({ grossTotal, taxTotal, totalWithTax, onSave, onCancel, onPreview }: SalesSummaryProps) {
    const { t } = useLanguage();
    const { companyInfo } = useAppData();
    const curr = companyInfo?.currency || 'Rs';
    const [receivedAmount, setReceivedAmount] = useState<number | ''>('');

    const numericReceived = typeof receivedAmount === 'number' ? receivedAmount : 0;
    const excessAmount = numericReceived > 0 ? numericReceived - totalWithTax : 0;

    const handleQuickExactAmount = () => {
        setReceivedAmount(Math.round(totalWithTax * 100) / 100);
    };

    return (
        <Card className="shadow-sm border-slate-200">
            <CardContent className="p-4">
                <div className="flex flex-col lg:flex-row gap-4 items-stretch justify-between">
                    {/* Summary Inputs Grid */}
                    <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 items-end bg-slate-50/70 p-3.5 rounded-lg border border-slate-200/80">
                        {/* Gross */}
                        <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground font-medium">{t('gross')}</Label>
                            <Input 
                                value={`${curr} ${grossTotal.toFixed(2)}`} 
                                readOnly 
                                disabled 
                                className="h-9 bg-white font-mono font-medium text-xs text-slate-800"
                            />
                        </div>

                        {/* Tax */}
                        <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground font-medium">{t('tax')} (0%)</Label>
                            <Input 
                                value={`${curr} ${taxTotal.toFixed(2)}`} 
                                readOnly 
                                disabled 
                                className="h-9 bg-white font-mono font-medium text-xs text-slate-800"
                            />
                        </div>

                        {/* Grand Total */}
                        <div className="space-y-1 col-span-2 sm:col-span-1">
                            <Label className="text-xs text-emerald-800 font-bold tracking-tight uppercase">
                                {t('grand_total')}
                            </Label>
                            <div className="h-9 px-3 bg-emerald-50 border border-emerald-300 rounded-md flex items-center justify-between">
                                <span className="text-xs font-semibold text-emerald-700">{curr}</span>
                                <span className="font-mono font-bold text-base text-emerald-900">
                                    {totalWithTax.toFixed(2)}
                                </span>
                            </div>
                        </div>

                        {/* Receive Amount */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="receive-amount" className="text-xs text-slate-700 font-semibold">
                                    {t('receive_amount')}
                                </Label>
                                {totalWithTax > 0 && (
                                    <button
                                        type="button"
                                        onClick={handleQuickExactAmount}
                                        className="text-[10px] text-blue-600 hover:text-blue-800 font-medium underline"
                                    >
                                        Exact
                                    </button>
                                )}
                            </div>
                            <div className="relative">
                                <Input 
                                    id="receive-amount" 
                                    type="number" 
                                    placeholder="0.00"
                                    value={receivedAmount} 
                                    onChange={(e) => setReceivedAmount(e.target.value === '' ? '' : Number(e.target.value))}
                                    className="h-9 bg-white font-mono font-bold text-xs pr-7 text-blue-900 border-blue-200 focus-visible:ring-blue-400"
                                />
                                <Wallet className="h-3.5 w-3.5 text-muted-foreground absolute right-2.5 top-2.5 pointer-events-none" />
                            </div>
                        </div>

                        {/* Excess or Short Amount */}
                        <div className="space-y-1 col-span-2 sm:col-span-2 lg:col-span-1">
                            <Label className="text-xs text-muted-foreground font-medium">
                                {excessAmount >= 0 ? t('excess_amount') || 'Change Due' : 'Short Due'}
                            </Label>
                            <div className={`h-9 px-3 rounded-md flex items-center justify-between border ${
                                excessAmount >= 0 
                                    ? 'bg-blue-50 border-blue-200 text-blue-800' 
                                    : 'bg-rose-50 border-rose-200 text-rose-800'
                            }`}>
                                <span className="text-[10px] font-semibold">{excessAmount >= 0 ? 'Change' : 'Due'}</span>
                                <span className="font-mono font-bold text-xs">
                                    {curr} {Math.abs(excessAmount).toFixed(2)}
                                </span>
                            </div>
                        </div>
                    </div>
                    
                    {/* Action Buttons: Vertically Aligned Inline */}
                    <div className="flex flex-col gap-2 w-full lg:w-44 shrink-0 justify-center">
                        <Button 
                            onClick={onSave} 
                            className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm flex items-center justify-center gap-2"
                        >
                            <Save className="h-4 w-4" />
                            {t('save')}
                        </Button>
                        <Button 
                            variant="outline" 
                            onClick={onPreview} 
                            className="w-full h-9 font-medium text-xs border-slate-300 hover:bg-slate-50 flex items-center justify-center gap-2"
                        >
                            <Eye className="h-3.5 w-3.5 text-blue-600" />
                            {t('print_preview')}
                        </Button>
                        <Button 
                            variant="destructive" 
                            onClick={onCancel} 
                            className="w-full h-9 font-medium text-xs bg-rose-600 hover:bg-rose-700 flex items-center justify-center gap-2"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {t('cancel')}
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}