"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Image from "next/image";
import { 
  Building, 
  UploadCloud, 
  Check, 
  ShieldCheck, 
  Coins, 
  Receipt, 
  MapPin, 
  Calendar,
  AlertCircle
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useAppData } from "@/hooks/use-app-data";

const formSchema = z.object({
  name: z.string().min(1, "Company / Store name is required"),
  logo: z.string().optional(),
  pan: z.string().optional(),
  address: z.string().optional(),
  currency: z.string().default("Rs"),
  registrationNumber: z.string().optional(),
  fiscalYearStart: z.string().optional(),
});

type CompanyFormValues = z.infer<typeof formSchema>;

const toBase64 = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.readAsDataURL(file);
  reader.onload = () => resolve(reader.result as string);
  reader.onerror = error => reject(error);
});

export default function CompanySettingsPage() {
  const { toast } = useToast();
  const { hasPermission, role } = useAuth();
  const { companyInfo, updateCompanyInfo, refreshData } = useAppData();
  const canEdit = hasPermission('settings', 'edit');

  const [saving, setSaving] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string>("");

  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      logo: "",
      pan: "",
      address: "",
      currency: "Rs",
      registrationNumber: "",
      fiscalYearStart: "2024-07-16",
    },
  });

  useEffect(() => {
    if (companyInfo) {
      form.reset({
        name: companyInfo.name || "",
        logo: companyInfo.logo || "",
        pan: companyInfo.pan || "",
        address: companyInfo.address || "",
        currency: companyInfo.currency || "Rs",
        registrationNumber: companyInfo.registrationNumber || "",
        fiscalYearStart: companyInfo.fiscalYearStart || "2024-07-16",
      });
      setLogoPreview(companyInfo.logo || "");
    }
  }, [companyInfo, form]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Logo image must be under 2MB.",
          variant: "destructive",
        });
        return;
      }
      try {
        const base64 = await toBase64(file);
        form.setValue("logo", base64);
        setLogoPreview(base64);
      } catch (err) {
        toast({ title: "Upload Failed", description: "Could not read logo image.", variant: "destructive" });
      }
    }
  };

  const onSubmit = async (values: CompanyFormValues) => {
    if (!canEdit) {
      toast({
        title: "Permission Denied",
        description: `Role "${role}" does not have permission to modify company settings.`,
        variant: "destructive",
      });
      return;
    }

    try {
      setSaving(true);
      const res = await fetch("/api/company", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to update company settings");
      }

      await updateCompanyInfo(values as any);
      await refreshData();

      toast({
        title: "Company Setup Saved",
        description: `Company profile for "${values.name}" has been updated.`,
      });
    } catch (error: any) {
      console.error("Error saving company info:", error);
      toast({
        title: "Save Failed",
        description: error.message || "Could not save company settings.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
          <Building className="h-5 w-5 text-primary" />
          <span>Company & Store Setup</span>
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Configure legal entity identity, tax PAN/VAT number, receipts currency, and company branding.
        </p>
      </div>

      {!canEdit && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            <strong>View-Only Mode ({role.toUpperCase()}):</strong> Modifying company credentials and registration details requires Administrator permission.
          </span>
        </div>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Card className="border shadow-sm">
          <CardHeader className="pb-3 border-b bg-muted/20">
            <CardTitle className="text-base">Business Identity & Branding</CardTitle>
            <CardDescription className="text-xs">
              This information prints on POS customer invoices, sales receipts, and quotation documents.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="company-name" className="text-xs font-semibold">Store / Company Name *</Label>
                <Input 
                  id="company-name" 
                  placeholder="e.g. Apex Multi-Retail & POS" 
                  disabled={!canEdit}
                  {...form.register("name")} 
                />
                {form.formState.errors.name && (
                  <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pan" className="text-xs font-semibold">PAN / VAT Registration Number</Label>
                <Input 
                  id="pan" 
                  placeholder="e.g. 102938475" 
                  disabled={!canEdit}
                  {...form.register("pan")} 
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-num" className="text-xs font-semibold">Company Registration Number</Label>
                <Input 
                  id="reg-num" 
                  placeholder="e.g. REG-2024-9988" 
                  disabled={!canEdit}
                  {...form.register("registrationNumber")} 
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="currency" className="text-xs font-semibold">Default Currency Symbol</Label>
                <Select 
                  disabled={!canEdit}
                  value={form.watch("currency")} 
                  onValueChange={(val) => form.setValue("currency", val)}
                >
                  <SelectTrigger id="currency">
                    <SelectValue placeholder="Select Currency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Rs">Rs (NPR / INR - Rupees)</SelectItem>
                    <SelectItem value="$">$ (USD - Dollar)</SelectItem>
                    <SelectItem value="€">€ (EUR - Euro)</SelectItem>
                    <SelectItem value="£">£ (GBP - Pound)</SelectItem>
                    <SelectItem value="¥">¥ (JPY - Yen)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <Label htmlFor="address" className="text-xs font-semibold">Physical Head Office / Store Address</Label>
                <Input 
                  id="address" 
                  placeholder="e.g. Main Street, Trade Tower 2nd Floor, Kathmandu" 
                  disabled={!canEdit}
                  {...form.register("address")} 
                />
              </div>
            </div>

            {/* Logo Upload Section */}
            <div className="pt-2 border-t space-y-2">
              <Label className="text-xs font-semibold">Store Logo (Receipts & Invoices)</Label>
              <div className="flex items-center gap-4">
                {logoPreview ? (
                  <div className="h-16 w-32 relative border rounded-md p-1 bg-background flex items-center justify-center overflow-hidden">
                    <img 
                      src={logoPreview} 
                      alt="Company Logo Preview" 
                      className="max-h-full max-w-full object-contain" 
                    />
                  </div>
                ) : (
                  <div className="h-16 w-32 rounded-md border border-dashed flex items-center justify-center text-muted-foreground text-xs bg-muted/20">
                    No Logo Set
                  </div>
                )}
                {canEdit && (
                  <div>
                    <input 
                      type="file" 
                      id="logo-file" 
                      accept="image/*" 
                      onChange={handleLogoUpload} 
                      className="hidden" 
                    />
                    <label htmlFor="logo-file">
                      <Button type="button" variant="outline" size="sm" asChild className="cursor-pointer">
                        <span>
                          <UploadCloud className="h-4 w-4 mr-2" />
                          Upload Logo
                        </span>
                      </Button>
                    </label>
                    <p className="text-[11px] text-muted-foreground mt-1">PNG, JPG or SVG under 2MB</p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {canEdit && (
          <div className="flex justify-end gap-2">
            <Button type="submit" disabled={saving} className="bg-primary text-primary-foreground">
              <Check className="h-4 w-4 mr-2" />
              {saving ? "Saving Changes..." : "Save Company Profile"}
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
