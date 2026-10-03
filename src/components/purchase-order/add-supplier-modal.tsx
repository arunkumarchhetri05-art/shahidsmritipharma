
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { useLanguage } from "@/hooks/use-language";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const supplierSchema = z.object({
  supplyId: z.string().min(1, "Supply ID is required"),
  name: z.string().min(1, "Supplier name is required"),
  pan: z.string().min(1, "PAN No. is required"),
  contactNo: z.string().min(1, "Contact No. is required"),
  dateOfEntry: z.date({
    required_error: "A date of entry is required.",
  }),
});

type SupplierFormValues = z.infer<typeof supplierSchema>;

interface AddSupplierModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onAddSupplier: (supplier: SupplierFormValues) => void;
}

export function AddSupplierModal({ isOpen, onOpenChange, onAddSupplier }: AddSupplierModalProps) {
  const { t } = useLanguage();

  const form = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      supplyId: `sup-${Date.now().toString().slice(-6)}`,
      name: "",
      pan: "",
      contactNo: "",
      dateOfEntry: new Date(),
    },
  });

  const onSubmit = (data: SupplierFormValues) => {
    onAddSupplier(data);
    onOpenChange(false);
    form.reset();
     form.setValue('supplyId', `sup-${Date.now().toString().slice(-6)}`);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('add_new_supplier')}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="supplyId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('supply_id')}</FormLabel>
                  <FormControl>
                    <Input {...field} readOnly disabled />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('supplier_name')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('supplier_name')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="pan"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('pan_no')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('pan_no')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="contactNo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('contact_no')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('contact_no')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="dateOfEntry"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>{t('date_of_entry')}</FormLabel>
                   <Popover>
                        <PopoverTrigger asChild>
                            <FormControl>
                                <Button
                                variant={"outline"}
                                className={cn(
                                    "w-full pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                )}
                                >
                                {field.value ? (
                                    format(field.value, "PPP")
                                ) : (
                                    <span>{t('pick_a_date')}</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                            </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                                date > new Date() || date < new Date("1900-01-01")
                            }
                            initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {t('cancel')}
              </Button>
              <Button type="submit">{t('add_item')}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
