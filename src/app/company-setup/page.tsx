
"use client";

import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLanguage } from "@/hooks/use-language";
import { useAppData } from "@/hooks/use-app-data";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { UploadCloud } from "lucide-react";
import { useEffect } from "react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import Image from "next/image";

const formSchema = z.object({
  name: z.string().min(1, "Company name is required"),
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


export default function CompanySetupPage() {
  const { t } = useLanguage();
  const { companyInfo, updateCompanyInfo } = useAppData();
  const { toast } = useToast();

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
      form.reset(companyInfo);
    }
  }, [companyInfo, form]);

  const onSubmit: SubmitHandler<CompanyFormValues> = (data) => {
    updateCompanyInfo(data);
    toast({
      title: t('company_info_saved_title'),
      description: t('company_info_saved_desc'),
    });
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const base64 = await toBase64(file);
      form.setValue('logo', base64);
    }
  };


  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">{t('company_setup')}</h2>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t('company_information')}</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-lg">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('company_name')}</FormLabel>
                    <FormControl>
                      <Input placeholder={t('company_name_placeholder')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="space-y-2">
                <Label htmlFor="company-logo">{t('company_logo')}</Label>
                <div className="flex items-center gap-4">
                  {(form.watch('logo') || '/logo.png') && (
                    <div className="relative h-20 w-20 rounded-xl border border-emerald-500/20 bg-white p-1 shadow-xs">
                      <Image src={form.watch('logo') || '/logo.png'} alt="Company Logo Preview" fill className="object-contain rounded-lg" />
                    </div>
                  )}
                   <Input id="company-logo" type="file" className="hidden" onChange={handleLogoUpload} accept="image/*" />
                   <Button asChild variant="outline">
                      <label htmlFor="company-logo" className="cursor-pointer">
                        <UploadCloud className="mr-2"/>
                        Choose File
                      </label>
                   </Button>
                </div>
              </div>

              <FormField
                control={form.control}
                name="pan"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('pan_no')}</FormLabel>
                    <FormControl>
                      <Input placeholder={t('pan_no_placeholder')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('address')}</FormLabel>
                    <FormControl>
                      <Input placeholder={t('address_placeholder')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="registrationNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Registration / License Number</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. DDA-PH-10294" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="currency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency Symbol</FormLabel>
                      <FormControl>
                        <Input placeholder="Rs, NPR, $, etc." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="fiscalYearStart"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Financial Year Start</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end">
                  <Button type="submit">{t('save_changes')}</Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
