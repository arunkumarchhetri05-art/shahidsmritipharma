"use client";

import { useLanguage } from "@/hooks/use-language";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "../ui/textarea";
import { Button } from "@/components/ui/button";
import { Plus, Users, Building2 } from "lucide-react";
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAppData } from "@/hooks/use-app-data";

interface PatientInfoProps {
    info: {
        regNo: string;
        patientType: string;
        patientName: string;
        doctorName: string;
        beemaNo: string;
        claimNo: string;
        paymentMode: string;
        details: string;
    };
    onChange: (field: keyof PatientInfoProps['info'], value: string) => void;
}

export function PatientInfo({ info, onChange }: PatientInfoProps) {
    const { t } = useLanguage();
    const { patientTypes, addPatientType } = useAppData();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newCustomerType, setNewCustomerType] = useState("");
    const [savedCustomers, setSavedCustomers] = useState<Array<{ id: string; name: string; address?: string; phone?: string }>>([]);

    // Fetch registered customers for quick selection
    useEffect(() => {
        const fetchCustomers = async () => {
            try {
                const res = await fetch('/api/customers');
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data)) {
                        setSavedCustomers(data);
                    }
                }
            } catch (err) {
                console.error("Failed to fetch customers:", err);
            }
        };
        fetchCustomers();
    }, []);

    const handleAddCustomerType = () => {
        if (newCustomerType.trim()) {
            addPatientType(newCustomerType.trim());
            onChange('patientType', newCustomerType.trim());
            setNewCustomerType("");
            setIsModalOpen(false);
        }
    };

    const handleSelectSavedCustomer = (customerId: string) => {
        const cust = savedCustomers.find(c => c.id === customerId);
        if (cust) {
            onChange('patientName', cust.name);
            if (cust.address || cust.phone) {
                const remarkParts = [];
                if (cust.address) remarkParts.push(`Address: ${cust.address}`);
                if (cust.phone) remarkParts.push(`Phone: ${cust.phone}`);
                onChange('details', remarkParts.join(' | '));
            }
        }
    };

    return (
        <Card className="shadow-sm border-slate-200">
            <CardHeader className="py-3 px-4 bg-slate-50/60 border-b border-slate-100 flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-emerald-600" />
                    <CardTitle className="text-sm font-semibold tracking-wide uppercase text-slate-800">
                        Customer & Billing Information
                    </CardTitle>
                </div>
                {savedCustomers.length > 0 && (
                    <div className="flex items-center gap-2">
                        <Label htmlFor="saved-cust" className="text-xs text-muted-foreground whitespace-nowrap">
                            Quick Pick:
                        </Label>
                        <Select onValueChange={handleSelectSavedCustomer}>
                            <SelectTrigger id="saved-cust" className="h-7 text-xs w-[180px] bg-white">
                                <SelectValue placeholder="Registered Customers" />
                            </SelectTrigger>
                            <SelectContent>
                                {savedCustomers.map(cust => (
                                    <SelectItem key={cust.id} value={cust.id} className="text-xs">
                                        {cust.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}
            </CardHeader>
            <CardContent className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                    {/* Customer Category */}
                    <div className="space-y-1.5">
                        <Label htmlFor="customer-type" className="text-xs font-semibold text-slate-700">
                            Customer Category
                        </Label>
                        <div className="flex gap-1.5">
                            <Select 
                                value={info.patientType} 
                                onValueChange={(value) => onChange('patientType', value)}
                            >
                                <SelectTrigger id="customer-type" className="h-9 text-xs">
                                    <SelectValue placeholder="Select Customer Category" />
                                </SelectTrigger>
                                <SelectContent>
                                    {patientTypes.map((type) => (
                                        <SelectItem key={type} value={type} className="text-xs">
                                            {type}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" title="Add Customer Category">
                                        <Plus className="h-4 w-4" />
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Add Customer Category</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4 pt-2">
                                        <div className="space-y-2">
                                            <Label htmlFor="new-customer-type">Category Name</Label>
                                            <Input 
                                                id="new-customer-type" 
                                                value={newCustomerType} 
                                                onChange={(e) => setNewCustomerType(e.target.value)} 
                                                placeholder="e.g. Contractor, Builder, Wholesale, Regular"
                                            />
                                        </div>
                                        <Button onClick={handleAddCustomerType} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
                                            Add Category
                                        </Button>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </div>

                    {/* Customer Name */}
                    <div className="space-y-1.5">
                        <Label htmlFor="customer-name" className="text-xs font-semibold text-slate-700">
                            Customer Name
                        </Label>
                        <Input 
                            id="customer-name" 
                            placeholder="Customer / Contractor / Firm Name"
                            value={info.patientName} 
                            onChange={(e) => onChange('patientName', e.target.value)}
                            className="h-9 text-xs" 
                        />
                    </div>

                    {/* Payment Mode */}
                    <div className="space-y-1.5">
                        <Label htmlFor="payment-mode" className="text-xs font-semibold text-slate-700">
                            Payment Mode
                        </Label>
                        <Select value={info.paymentMode || 'CASH'} onValueChange={(value) => onChange('paymentMode', value)}>
                            <SelectTrigger id="payment-mode" className="h-9 text-xs font-medium">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="CASH" className="text-xs">CASH (Cash in Hand)</SelectItem>
                                <SelectItem value="CREDIT" className="text-xs">CREDIT (Pay Later)</SelectItem>
                                <SelectItem value="QR / FONEPAY" className="text-xs">QR / FONEPAY (Digital Pay)</SelectItem>
                                <SelectItem value="BANK TRANSFER" className="text-xs">BANK TRANSFER</SelectItem>
                                <SelectItem value="CHEQUE" className="text-xs">CHEQUE</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Site Details / Remarks */}
                    <div className="space-y-1.5">
                        <Label htmlFor="details" className="text-xs font-semibold text-slate-700">
                            Site Address / Contact / Remarks
                        </Label>
                        <Input 
                            id="details" 
                            placeholder="Site location, Phone no., or Delivery notes"
                            value={info.details} 
                            onChange={(e) => onChange('details', e.target.value)} 
                            className="h-9 text-xs" 
                        />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}