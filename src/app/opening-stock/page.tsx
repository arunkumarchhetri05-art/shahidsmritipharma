"use client";

import React, { useState, useRef, useEffect } from "react";
import Papa from "papaparse";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";

import { useAppData } from "@/hooks/use-app-data";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, Upload, FileDown, SaveAll, Loader2 } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { Medicine } from "@/lib/types";
import { GridCell } from "@/components/opening-stock/grid-cell";
import { SavedOpeningStockGrid } from "@/components/opening-stock/saved-opening-stock-grid";
import { Trash2 } from "lucide-react";

const formSchema = z.object({
  id: z.string().optional(),
  itemCode: z.string().optional(),
  name: z.string().min(1, "Item name is required"),
  batch: z.string().optional(),
  expiryDate: z.date().optional(),
  serialNumber: z.string().optional(),
  category: z.string().optional(),
  costPrice: z.coerce.number().min(0, "Cost price must be positive").optional(),
  price: z.coerce.number().min(0, "Selling price must be a positive number"),
  stock: z.coerce.number().min(0, "Stock must be a positive number"),
  nepaliName: z.string().optional(),
  manufacturer: z.string().optional(),
  unit: z.string().optional(),
});

type ItemFormValues = z.infer<typeof formSchema>;

interface VerticalTrackingConfig {
  requiresBatchTracking: boolean;
  requiresExpiryTracking: boolean;
  requiresSerialTracking: boolean;
  displayName: string;
}

export default function OpeningStockPage() {
  const { refreshData, companyInfo } = useAppData();
  const { t } = useLanguage();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Medicine[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [units, setUnits] = useState<string[]>([]);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [savedRefreshKey, setSavedRefreshKey] = useState(0);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [verticalConfig, setVerticalConfig] = useState<VerticalTrackingConfig>({
    requiresBatchTracking: false,
    requiresExpiryTracking: false,
    requiresSerialTracking: false,
    displayName: 'Electric Shop',
  });

  const form = useForm<ItemFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      id: '',
      itemCode: '',
      name: '',
      batch: '',
      serialNumber: '',
      category: '',
      costPrice: 0,
      price: 0,
      stock: 0,
      nepaliName: '',
      manufacturer: '',
      unit: '',
    }
  });

  // Load vertical configuration, category settings, and active units dynamically
  useEffect(() => {
    async function loadDynamicConfiguration() {
      try {
        setLoadingConfig(true);
        const [catsRes, unitsRes, btRes] = await Promise.all([
          fetch('/api/category-settings').then(r => r.json()).catch(() => ({ data: [] })),
          fetch('/api/units?activeOnly=true').then(r => r.json()).catch(() => ({ data: [] })),
          fetch('/api/platform/business-types').then(r => r.json()).catch(() => null),
        ]);

        // 1. Categories from DB
        if (catsRes?.data && Array.isArray(catsRes.data)) {
          const catList = catsRes.data
            .map((c: any) => c.category_name || c.categoryName)
            .filter(Boolean);
          setCategories(catList);
          if (catList.length > 0 && !form.getValues('category')) {
            form.setValue('category', catList[0]);
          }
        }

        // 2. Active Units from DB
        if (unitsRes?.data && Array.isArray(unitsRes.data)) {
          const unitList = unitsRes.data
            .map((u: any) => u.unitName || u.unit_name)
            .filter(Boolean);
          setUnits(unitList);
          if (unitList.length > 0 && !form.getValues('unit')) {
            form.setValue('unit', unitList[0]);
          }
        }

        // 3. Business Vertical tracking configuration
        if (btRes?.data) {
          const activeTypeId = btRes.data.activeTypeId;
          const template = btRes.data.activeTemplate || btRes.data.availableTemplates?.[activeTypeId];
          if (template) {
            setVerticalConfig({
              requiresBatchTracking: !!template.requiresBatchTracking,
              requiresExpiryTracking: !!template.requiresExpiryTracking,
              requiresSerialTracking: !!template.requiresSerialTracking,
              displayName: template.displayName || 'Active Vertical',
            });
          }
        }
      } catch (err) {
        console.error('Failed to load opening stock configuration:', err);
      } finally {
        setLoadingConfig(false);
      }
    }

    loadDynamicConfiguration();
  }, [form]);

  const handleAddItem = (data: ItemFormValues) => {
    const newItem: Medicine = {
      id: data.id || `med-${Date.now()}`,
      name: data.name,
      nepaliName: data.nepaliName || '',
      costPrice: data.costPrice || 0,
      price: data.price,
      stock: data.stock,
      manufacturer: data.manufacturer || '',
      batch: verticalConfig.requiresBatchTracking ? (data.batch || '') : '',
      category: data.category || (categories[0] || 'General'),
      itemCode: data.itemCode || '',
      expiryDate: (verticalConfig.requiresExpiryTracking && data.expiryDate)
        ? format(data.expiryDate, 'yyyy-MM-dd')
        : undefined,
      unit: data.unit || (units[0] || 'piece'),
    };

    setItems([...items, newItem]);
    form.reset({
      id: '',
      itemCode: '',
      name: '',
      batch: '',
      serialNumber: '',
      category: categories[0] || '',
      costPrice: 0,
      price: 0,
      stock: 0,
      nepaliName: '',
      manufacturer: '',
      unit: units[0] || '',
    });
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  // Excel-style edit of a pending (not yet saved) row
  const updatePendingItem = (id: string, field: keyof Medicine, raw: string): boolean => {
    const numeric = field === 'stock' || field === 'price' || field === 'costPrice';
    const value = numeric ? Number(raw) : raw;
    if (numeric && (!Number.isFinite(value as number) || (value as number) < 0)) {
      toast({ variant: 'destructive', title: 'Invalid number', description: 'Enter 0 or a positive number.' });
      return false;
    }
    if (field === 'stock' && !Number.isInteger(value as number)) {
      toast({ variant: 'destructive', title: 'Invalid quantity', description: 'Stock must be a whole number.' });
      return false;
    }
    if (field === 'name' && !String(value).trim()) return false;
    setItems(prev => prev.map(it => (it.id === id ? { ...it, [field]: field === 'expiryDate' && !value ? undefined : value } : it)));
    return true;
  };

  const pendingTotals = items.reduce(
    (acc, it) => {
      acc.qty += Number(it.stock) || 0;
      acc.cost += (Number(it.stock) || 0) * (Number(it.costPrice) || 0);
      return acc;
    },
    { qty: 0, cost: 0 }
  );

  const handleSaveAll = async () => {
    if (items.length === 0) {
      toast({
        variant: "destructive",
        title: "No Items",
        description: "Please add items before saving.",
      });
      return;
    }

    try {
      const response = await fetch('/api/medicines/opening-stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items })
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || err.message || 'Failed to save opening stock');
      }

      setItems([]);
      setSavedRefreshKey(k => k + 1);
      if (refreshData) {
        await refreshData();
      }

      toast({
        title: "Opening Stock Saved",
        description: `${items.length} items have been added as opening stock to database and inventory.`,
      });
    } catch (error: any) {
      console.error('Error saving opening stock:', error);
      toast({
        variant: "destructive",
        title: "Save Failed",
        description: error?.message || "Failed to persist opening stock to database."
      });
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          const newItems = results.data as any[];
          const parsedItems: Medicine[] = [];

          newItems.forEach(item => {
            const name = item['Item Name'] || item.name;
            const stockRaw = item['Stock'] || item.stock;
            const costPrice = parseFloat(item['Cost Price'] || item.costPrice || item.cost_price || item.cost || '0') || 0;
            const sellingPrice = parseFloat(item['Selling Price'] || item.price || item.selling_price || item.sellingPrice || '0') || costPrice;
            const stock = parseInt(stockRaw, 10) || 0;

            if (name && stock > 0) {
              const newItemData: Medicine = {
                id: item.id || `med-${Date.now()}-${Math.random().toString().slice(2, 6)}`,
                name: String(name).trim(),
                nepaliName: item['Nepali Name'] || item.nepaliName || '',
                costPrice,
                price: sellingPrice,
                stock,
                manufacturer: item['Manufacturer'] || item.manufacturer || '',
                batch: verticalConfig.requiresBatchTracking ? (item['Batch'] || item.batch || '') : '',
                category: item['Category'] || item.category || (categories[0] || 'General'),
                itemCode: item['Item Code'] || item.itemCode || item.sku || '',
                expiryDate: verticalConfig.requiresExpiryTracking ? (item['Expiry Date'] || item.expiryDate || undefined) : undefined,
                unit: item['Unit'] || item.unit || (units[0] || 'piece'),
              };

              parsedItems.push(newItemData);
            }
          });

          setItems(prev => [...prev, ...parsedItems]);
          toast({
            title: "Import Complete",
            description: `${parsedItems.length} items have been imported successfully.`
          });
        },
        error: (error) => {
          toast({
            variant: "destructive",
            title: "Import Failed",
            description: error.message,
          });
        }
      });
    }
  };

  const handleExport = () => {
    const exportRows = (items.length > 0 ? items : []).map(item => {
      const row: Record<string, any> = {
        'Item Code': item.itemCode || '',
        'Item Name': item.name,
        'Nepali Name': item.nepaliName || '',
        'Category': item.category || '',
        'Cost Price': item.costPrice || 0,
        'Selling Price': item.price || 0,
        'Stock': item.stock || 0,
        'Unit': item.unit || '',
      };
      if (verticalConfig.requiresBatchTracking) {
        row['Batch'] = item.batch || '';
      }
      if (verticalConfig.requiresExpiryTracking) {
        row['Expiry Date'] = item.expiryDate || '';
      }
      if (verticalConfig.requiresSerialTracking) {
        row['Serial Number'] = (item as any).serialNumber || '';
      }
      return row;
    });

    // If no items in queue, produce a clean template row aligned with active vertical fields
    const dataToExport = exportRows.length > 0 ? exportRows : [{
      'Item Code': 'SKU-001',
      'Item Name': 'Sample Product',
      'Nepali Name': '',
      'Category': categories[0] || 'Electrical Supplies',
      'Cost Price': 100,
      'Selling Price': 125,
      'Stock': 10,
      'Unit': units[0] || 'piece',
      ...(verticalConfig.requiresBatchTracking ? { 'Batch': 'B001' } : {}),
      ...(verticalConfig.requiresExpiryTracking ? { 'Expiry Date': '2027-12-31' } : {}),
      ...(verticalConfig.requiresSerialTracking ? { 'Serial Number': 'SN-001' } : {}),
    }];

    const csv = Papa.unparse(dataToExport);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `opening-stock-${verticalConfig.displayName.toLowerCase().replace(/\s+/g, '-')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Template Exported", description: `Opening stock CSV template exported for ${verticalConfig.displayName}.` });
  };

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{t('opening_stock_entry')}</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Active Vertical: <span className="font-semibold text-primary">{verticalConfig.displayName}</span>
            {!verticalConfig.requiresBatchTracking && !verticalConfig.requiresExpiryTracking && (
              <span className="ml-2 text-xs bg-muted px-2 py-0.5 rounded text-muted-foreground">
                Standard Item Stock Mode (No Batch/Expiry required)
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".csv" className="hidden" />
          <Button variant="outline" onClick={handleImportClick}>
            <Upload className="mr-2 h-4 w-4" />
            {t('import')}
          </Button>
          <Button variant="secondary" onClick={handleExport}>
            <FileDown className="mr-2 h-4 w-4" />
            {items.length === 0 ? 'Export CSV Template' : t('export')}
          </Button>
          <Button onClick={handleSaveAll} disabled={items.length === 0}>
            <SaveAll className="mr-2 h-4 w-4" />
            {t('save_all')} ({items.length})
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>{t('add_opening_stock_items')}</span>
            {loadingConfig && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(handleAddItem)}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4 items-end">
              <div className="space-y-2">
                <Label htmlFor="item-code">{t('item_code')}</Label>
                <Input id="item-code" placeholder="e.g. SKU-001" {...form.register("itemCode")} />
              </div>
              
              <div className="lg:col-span-2 space-y-2">
                <Label htmlFor="item-name">{t('item_name')} *</Label>
                <Input id="item-name" placeholder="Item Name" {...form.register("name")} />
              </div>

              {/* Conditional Batch Field */}
              {verticalConfig.requiresBatchTracking && (
                <div className="space-y-2">
                  <Label htmlFor="batch">{t('batch')}</Label>
                  <Input id="batch" {...form.register("batch")} />
                </div>
              )}

              {/* Conditional Expiry Date Field */}
              {verticalConfig.requiresExpiryTracking && (
                <div className="space-y-2">
                  <Label htmlFor="exp-date">{t('exp_date')}</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !form.watch("expiryDate") && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {form.watch("expiryDate") ? format(form.watch("expiryDate")!, "PPP") : <span>{t('pick_a_date')}</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={form.watch("expiryDate")}
                        onSelect={(date) => form.setValue('expiryDate', date as Date)}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              )}

              {/* Conditional Serial Number Field */}
              {verticalConfig.requiresSerialTracking && (
                <div className="space-y-2">
                  <Label htmlFor="serial-number">Serial Number</Label>
                  <Input id="serial-number" placeholder="SN / IMEI" {...form.register("serialNumber")} />
                </div>
              )}

              {/* Dynamic Category Dropdown loaded from DB */}
              <div className="space-y-2">
                <Label htmlFor="category">{t('category')}</Label>
                <Select 
                  onValueChange={(value) => form.setValue('category', value)} 
                  value={form.watch('category') || (categories[0] || '')}
                >
                  <SelectTrigger id="category">
                    <SelectValue placeholder={t('select_category')} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.length > 0 ? (
                      categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="General">General</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cost-price">Cost Price ({companyInfo?.currency || 'Rs'})</Label>
                <Input id="cost-price" type="number" step="0.01" min="0" {...form.register("costPrice")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="unit-price">{t('unit_price')} ({companyInfo?.currency || 'Rs'}) *</Label>
                <Input id="unit-price" type="number" step="0.01" min="0" {...form.register("price")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="stock">{t('stock')} *</Label>
                <Input id="stock" type="number" min="1" {...form.register("stock")} />
              </div>

              {/* Dynamic Unit Dropdown loaded from DB */}
              <div className="space-y-2">
                <Label htmlFor="unit">{t('unit')}</Label>
                <Select 
                  onValueChange={(value) => form.setValue('unit', value)} 
                  value={form.watch('unit') || (units[0] || '')}
                >
                  <SelectTrigger id="unit">
                    <SelectValue placeholder={t('select_unit')} />
                  </SelectTrigger>
                  <SelectContent>
                    {units.length > 0 ? (
                      units.map((u) => (
                        <SelectItem key={u} value={u}>
                          {u.charAt(0).toUpperCase() + u.slice(1)}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="piece">Piece</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 flex items-end">
                <Button type="submit" className="w-full">
                  {t('add_item')}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Pending Items – Excel-style editable grid (not yet saved) */}
      {items.length > 0 && (
        <Card className="border-amber-200">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between">
              <span>
                {t('new_stock_items')} ({items.length})
                <span className="ml-2 text-xs font-normal rounded bg-amber-100 text-amber-800 px-2 py-0.5">Not saved yet — click cells to edit, then Save All</span>
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto border-y">
              <table className="w-full text-sm border-collapse">
                <thead className="bg-slate-50">
                  <tr className="border-b text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="h-10 px-2 text-left font-semibold min-w-[200px]">{t('item_name')} ✎</th>
                    <th className="h-10 px-2 text-left font-semibold">{t('category')}</th>
                    {verticalConfig.requiresBatchTracking && <th className="h-10 px-2 text-left font-semibold w-28">{t('batch')} ✎</th>}
                    {verticalConfig.requiresExpiryTracking && <th className="h-10 px-2 text-left font-semibold w-36">{t('exp_date')} ✎</th>}
                    <th className="h-10 px-2 text-left font-semibold">{t('unit')}</th>
                    <th className="h-10 px-2 text-right font-semibold w-24">{t('stock')} ✎</th>
                    <th className="h-10 px-2 text-right font-semibold w-28">Cost ✎</th>
                    <th className="h-10 px-2 text-right font-semibold w-28">Selling ✎</th>
                    <th className="h-10 px-2 text-right font-semibold w-32">Amount ({companyInfo?.currency || 'Rs'})</th>
                    <th className="h-10 px-2 w-12" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, rowIdx) => (
                    <tr key={item.id} className="border-b hover:bg-slate-50/70">
                      <td className="px-2 py-0.5 border-r border-slate-100">
                        <GridCell grid="pending" row={rowIdx} col={0} value={item.name} ariaLabel="Item name"
                          className="font-medium" onCommit={(v) => updatePendingItem(item.id, 'name', v)} />
                      </td>
                      <td className="px-2 border-r border-slate-100 text-muted-foreground">{item.category || 'N/A'}</td>
                      {verticalConfig.requiresBatchTracking && (
                        <td className="px-2 py-0.5 border-r border-slate-100">
                          <GridCell grid="pending" row={rowIdx} col={1} value={item.batch} ariaLabel="Batch"
                            onCommit={(v) => updatePendingItem(item.id, 'batch', v)} />
                        </td>
                      )}
                      {verticalConfig.requiresExpiryTracking && (
                        <td className="px-2 py-0.5 border-r border-slate-100">
                          <GridCell grid="pending" row={rowIdx} col={2} type="date" value={item.expiryDate} ariaLabel="Expiry date"
                            onCommit={(v) => updatePendingItem(item.id, 'expiryDate', v)} />
                        </td>
                      )}
                      <td className="px-2 border-r border-slate-100 capitalize text-muted-foreground">{item.unit || 'N/A'}</td>
                      <td className="px-2 py-0.5 border-r border-slate-100">
                        <GridCell grid="pending" row={rowIdx} col={3} type="number" step="1" min={0} align="right"
                          value={item.stock} className="font-semibold" ariaLabel="Stock"
                          onCommit={(v) => updatePendingItem(item.id, 'stock', v)} />
                      </td>
                      <td className="px-2 py-0.5 border-r border-slate-100">
                        <GridCell grid="pending" row={rowIdx} col={4} type="number" step="0.01" min={0} align="right"
                          value={item.costPrice ?? 0} format={(v) => Number(v).toFixed(2)} ariaLabel="Cost price"
                          onCommit={(v) => updatePendingItem(item.id, 'costPrice', v)} />
                      </td>
                      <td className="px-2 py-0.5 border-r border-slate-100">
                        <GridCell grid="pending" row={rowIdx} col={5} type="number" step="0.01" min={0} align="right"
                          value={item.price} format={(v) => Number(v).toFixed(2)} ariaLabel="Selling price"
                          onCommit={(v) => updatePendingItem(item.id, 'price', v)} />
                      </td>
                      <td className="px-2 border-r border-slate-100 text-right tabular-nums font-semibold">
                        {((Number(item.stock) || 0) * (Number(item.costPrice) || 0)).toFixed(2)}
                      </td>
                      <td className="px-1 text-center">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-600 hover:bg-rose-50"
                          onClick={() => handleRemoveItem(item.id)} aria-label={`Remove ${item.name}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-100/80 font-semibold border-t-2 border-slate-300">
                  <tr>
                    <td className="px-2 py-2.5" colSpan={3 + (verticalConfig.requiresBatchTracking ? 1 : 0) + (verticalConfig.requiresExpiryTracking ? 1 : 0)}>Total</td>
                    <td className="px-2 text-right tabular-nums">{pendingTotals.qty}</td>
                    <td colSpan={2} />
                    <td className="px-2 text-right tabular-nums text-emerald-700">{pendingTotals.cost.toFixed(2)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Saved opening stock – live from database, editable like Excel */}
      <SavedOpeningStockGrid
        refreshKey={savedRefreshKey}
        currency={companyInfo?.currency || 'Rs'}
        companyInfo={companyInfo}
        showBatch={verticalConfig.requiresBatchTracking}
        showExpiry={verticalConfig.requiresExpiryTracking}
        onChanged={() => {
          // debounce the app-wide background refresh so rapid cell edits stay snappy
          if (refreshTimer.current) clearTimeout(refreshTimer.current);
          refreshTimer.current = setTimeout(() => refreshData?.(), 1500);
        }}
      />
    </div>
  );
}