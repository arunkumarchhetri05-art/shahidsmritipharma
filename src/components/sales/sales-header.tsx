"use client";

import { useState, useEffect } from "react";
import { useLanguage } from "@/hooks/use-language";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { toBS } from "@/lib/nepali-date-converter";

interface SalesHeaderProps {
    billNo: string;
}

export function SalesHeader({ billNo }: SalesHeaderProps) {
    const { t } = useLanguage();
    
    const [englishDate, setEnglishDate] = useState<string>('');
    const [nepaliDate, setNepaliDate] = useState<string>('');

    useEffect(() => {
        const today = new Date();
        setEnglishDate(format(today, "dd-MMM-yy"));
        setNepaliDate(toBS(today));
    }, []);

    return (
        <Card>
            <CardContent className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div className="space-y-2">
                        <Label htmlFor="bill-no">{t('bill_no')}</Label>
                        <Input id="bill-no" value={billNo} readOnly disabled />
                    </div>
                    <div className="space-y-2">
                        <Label>{t('nepali_date')}</Label>
                        <Input value={nepaliDate} readOnly disabled />
                    </div>
                    <div className="space-y-2">
                        <Label>{t('english_date')}</Label>
                        <Input value={englishDate} readOnly disabled />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}