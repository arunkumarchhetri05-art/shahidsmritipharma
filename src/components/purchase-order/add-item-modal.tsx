
"use client";

import React, { useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLanguage } from '@/hooks/use-language';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Calendar as CalendarIcon } from 'lucide-react';
import { format, isValid, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Medicine } from '@/lib/types';
import { Sparkles } from 'lucide-react';
import type { CategorySetting } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

const itemSchema = z.object({
  id: z.string().optional(),
  itemCode: z.string().optional(),
  name: z.string().min(1, "Item name is required"),
  batch: z.string().optional(),
  expiryDate: z.date().optional(),
  category: z.string().optional(),
  unit: z.string().default('piece'),
  costPrice: z.coerce.number().min(0, "Cost price must be a positive number").optional(),
  price: z.coerce.number().min(0, "Price must be a positive number"),
  stock: z.coerce.number().min(0, "Purchase quantity must be positive").default(1),
  nepaliName: z.string().optional(),
  manufacturer: z.string().optional(),
});

type ItemFormValues = z.infer<typeof itemSchema>;

interface AddItemModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onAddItem: (item: Medicine) => void;
}

export function AddItemModal({ isOpen, onOpenChange, onAddItem }: AddItemModalProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [categorySettings, setCategorySettings] = React.useState<CategorySetting[]>([]);
  const [units, setUnits] = React.useState<Array<{ id: string; unitName: string; unitType?: string }>>([]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
        id: '',
        itemCode: '',
        name: '',
        batch: '',
        category: '',
        costPrice: undefined,
        price: 0,
        stock: 1,
        unit: 'piece',
        nepaliName: '',
        manufacturer: '',
        expiryDate: undefined,
    }
  });

  useEffect(() => {
    if (isOpen) {
      // Fetch category settings for margin lookup and active master units
      Promise.all([
        fetch('/api/category-settings').then(res => res.json()).catch(() => null),
        fetch('/api/units?activeOnly=true').then(res => res.json()).catch(() => null),
      ]).then(([catData, unitData]) => {
        if (catData?.success && Array.isArray(catData.data)) {
          setCategorySettings(catData.data);
        }
        if (unitData?.success && Array.isArray(unitData.data)) {
          setUnits(unitData.data);
        }
      });

      form.reset({
          id: '',
          itemCode: `ITEM-${Date.now().toString().slice(-4)}`,
          name: '',
          nepaliName: '',
          manufacturer: '',
          batch: '',
          category: '',
          unit: 'piece',
          costPrice: 0,
          price: 0,
          stock: 1,
          expiryDate: undefined,
      });
    }
  }, [isOpen, form]);

  const selectedCategory = form.watch('category');
  const costPriceValue = Number(form.watch('costPrice') || 0);

  // Determine applicable margin percent
  const matchedSetting = categorySettings.find(
    s => s.categoryName.toLowerCase() === (selectedCategory || '').toLowerCase()
  );
  // Default margin: matched setting -> or check if medicine vertical (16%) -> fallback 20%
  const activeMarginPercent = matchedSetting?.defaultMarginPercent ?? (
    ['analgesic', 'nsaid', 'antihistamine', 'antibiotic', 'ppi', 'cardio', 'vitamin', 'psy', 'medicines'].includes((selectedCategory || '').toLowerCase())
      ? 16
      : 20
  );

  const suggestedPrice = costPriceValue > 0
    ? Number((costPriceValue * (1 + activeMarginPercent / 100)).toFixed(2))
    : 0;

  const handleApplySuggestedPrice = () => {
    if (suggestedPrice > 0) {
      form.setValue('price', suggestedPrice, { shouldValidate: true, shouldDirty: true });
      toast({
        title: 'Price Applied',
        description: `Applied Rs. ${suggestedPrice} (${activeMarginPercent}% margin over cost).`,
      });
    }
  };

  const handleFormSubmit: SubmitHandler<ItemFormValues> = async (data) => {
    setIsSubmitting(true);
    try {
      // 1. Create item in Item Master via POST /api/items with stock = 0
      const payload = {
        itemCode: data.itemCode || `ITEM-${Date.now().toString().slice(-6)}`,
        name: data.name,
        nepaliName: data.nepaliName || null,
        manufacturer: data.manufacturer || null,
        category: data.category || 'GENERAL',
        unit: data.unit || 'piece',
        costPrice: data.costPrice !== undefined ? Number(data.costPrice) : 0,
        price: Number(data.price),
        stock: 0, // Stock must be 0 in Item Master; it will be added when Purchase is saved
        batch: data.batch || null,
        expiryDate: data.expiryDate ? format(data.expiryDate, 'yyyy-MM-dd') : null,
      };

      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to create item in Item Master');
      }

      const savedItem = await res.json();

      // Pass the saved item back to the Purchase Order line items
      onAddItem({
        ...savedItem,
        stock: Number(data.stock || 1),
      });

      toast({
        title: t('item_added_title'),
        description: `"${data.name}" added to Item Master and Purchase order.`,
      });
      onOpenChange(false);
    } catch (err: any) {
      toast({
        title: 'Error creating item',
        description: err.message || 'Failed to add item',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t('add_item')}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4 py-4">
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4 items-end">
                <FormField
                    control={form.control}
                    name="itemCode"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('item_code')}</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                    <FormItem className="lg:col-span-2">
                        <FormLabel>{t('item_name')}</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="batch"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('batch')}</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="expiryDate"
                    render={({ field }) => (
                    <FormItem className="flex flex-col">
                        <FormLabel>{t('exp_date')}</FormLabel>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                variant={"outline"}
                                className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}
                                >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {field.value ? format(field.value, "PPP") : <span>{t('pick_a_date')}</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                            </PopoverContent>
                        </Popover>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('category')}</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                             <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder={t('select_category')} />
                                </SelectTrigger>
                             </FormControl>
                            <SelectContent>
                                <SelectItem value="analgesic">ANALGESIC</SelectItem>
                                <SelectItem value="nsaid">NSAID</SelectItem>
                                <SelectItem value="antihistamine">ANTIHISTAMINE</SelectItem>
                                <SelectItem value="antibiotic">ANTIBIOTIC</SelectItem>
                                <SelectItem value="ppi">PPI</SelectItem>
                                <SelectItem value="cardio">CARDIO</SelectItem>
                                <SelectItem value="vitamin">VITAMIN</SelectItem>
                                <SelectItem value="psy">PSY</SelectItem>
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="unit"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Base Unit</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                             <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Unit" />
                                </SelectTrigger>
                             </FormControl>
                            <SelectContent>
                                {(units.length > 0 ? units : [
                                    { id: 'piece', unitName: 'piece', unitType: 'count' },
                                    { id: 'strip', unitName: 'strip', unitType: 'package' },
                                    { id: 'box', unitName: 'box', unitType: 'package' },
                                    { id: 'bottle', unitName: 'bottle', unitType: 'package' },
                                    { id: 'tube', unitName: 'tube', unitType: 'package' },
                                    { id: 'vial', unitName: 'vial', unitType: 'package' },
                                    { id: 'kg', unitName: 'kg', unitType: 'weight' },
                                    { id: 'packet', unitName: 'packet', unitType: 'package' },
                                    { id: 'meter', unitName: 'meter', unitType: 'length' },
                                ]).map((u) => (
                                    <SelectItem key={u.id} value={u.unitName}>
                                        {u.unitName.charAt(0).toUpperCase() + u.unitName.slice(1)} {u.unitType ? `(${u.unitType})` : ''}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="costPrice"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Cost Price</FormLabel>
                        <FormControl><Input type="number" step="0.01" placeholder="0.00" {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                    <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel>{t('unit_price')}</FormLabel>
                          {suggestedPrice > 0 && (
                            <button
                              type="button"
                              onClick={handleApplySuggestedPrice}
                              className="text-xs hover:underline flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400 cursor-pointer"
                              title={`Click to apply ${activeMarginPercent}% margin suggestion`}
                            >
                              <Sparkles className="w-3 h-3" />
                              Suggest: Rs {suggestedPrice} (+{activeMarginPercent}%)
                            </button>
                          )}
                        </div>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="stock"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>PO Quantity</FormLabel>
                        <FormControl><Input type="number" min="1" {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" disabled={isSubmitting} onClick={() => onOpenChange(false)}>
                {t('cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : t('add_item')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
