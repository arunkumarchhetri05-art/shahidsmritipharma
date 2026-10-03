"use client";

import React, { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Papa from "papaparse";
import Link from "next/link";
import { format, parseISO, isValid } from "date-fns";

import { useAppData } from "@/hooks/use-app-data";
import { useLanguage } from "@/hooks/use-language";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { DataTable } from "@/components/inventory/data-table";
import { columns } from "@/components/items-setup/columns";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Calendar as CalendarIcon, 
  Trash2, 
  FileDown, 
  X, 
  Upload, 
  Plus, 
  Layers, 
  Sliders, 
  AlertTriangle, 
  Info, 
  Tag, 
  ShieldAlert,
  Hash,
  Check,
  Sparkles,
  Percent,
  Package,
  ShieldCheck
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Medicine, UOMConversion, CategorySetting, ItemAttributeDefinition } from "@/lib/types";

const formSchema = z.object({
  id: z.string().optional(),
  itemCode: z.string().optional(),
  name: z.string().min(1, "Item name is required"),
  genericName: z.string().optional(),
  brand: z.string().optional(),
  batch: z.string().optional(),
  expiryDate: z.date().optional(),
  category: z.string().default("General"),
  price: z.coerce.number().min(0, "Price must be a positive number"),
  costPrice: z.coerce.number().optional(),
  mrp: z.coerce.number().optional(),
  wholesalePrice: z.coerce.number().optional(),
  stock: z.coerce.number().min(0, "Stock must be a positive number").default(0),
  minStockLevel: z.coerce.number().optional(),
  nepaliName: z.string().optional(),
  manufacturer: z.string().optional(),
  unit: z.string().default("piece"),
  taxCategoryId: z.string().optional(),
  requiresPrescription: z.boolean().optional(),
  isControlled: z.boolean().optional(),
  barcode: z.string().optional(),
  pricingMethod: z.string().default('manual'),
  defaultMarkupPercent: z.coerce.number().optional(),
});

type ItemFormValues = z.infer<typeof formSchema>;

export interface VariantItem {
  id?: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  attributes: Record<string, string>;
}

interface ItemsEntryFormProps {
  onSubmit: (
    data: ItemFormValues,
    attributeValues: Record<string, any>,
    variants: VariantItem[],
    uomConversions: Array<{ baseUom: string; packageUom: string; conversionFactor: number }>
  ) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
  onImport: (file: File) => void;
  onExport: () => void;
  selectedMedicine: any | null;
  taxCategories: any[];
  initialUOMs: UOMConversion[];
  categorySettings: CategorySetting[];
  allAttributes: ItemAttributeDefinition[];
  masterUnits?: any[];
  activeBusinessType?: string;
}

const ItemsEntryForm = ({
  onSubmit,
  onDelete,
  onClear,
  onImport,
  onExport,
  selectedMedicine,
  taxCategories,
  initialUOMs,
  categorySettings,
  allAttributes,
  masterUnits = [],
  activeBusinessType = 'pharmacy',
}: ItemsEntryFormProps) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { companyInfo } = useAppData();
  const { hasPermission, role } = useAuth();
  const currency = companyInfo?.currency || 'Rs';

  const canCreate = hasPermission('inventory', 'create');
  const canEdit = hasPermission('inventory', 'edit');
  const canDelete = hasPermission('inventory', 'delete');

  // UOM state
  const [uomList, setUomList] = useState<Array<{ id?: number; baseUom: string; packageUom: string; conversionFactor: number }>>([]);
  const [newBaseUom, setNewBaseUom] = useState('piece');
  const [newPackageUom, setNewPackageUom] = useState('box');
  const [newFactor, setNewFactor] = useState<number>(10);
  const [showUomSection, setShowUomSection] = useState(false);

  // Dynamic EAV Attribute values state: { [attrCode]: value }
  const [attributeValues, setAttributeValues] = useState<Record<string, any>>({});

  // Variant state: Array of child variants
  const [variants, setVariants] = useState<VariantItem[]>([]);
  const [newVariantName, setNewVariantName] = useState("");
  const [newVariantSku, setNewVariantSku] = useState("");
  const [newVariantPrice, setNewVariantPrice] = useState<number>(0);
  const [newVariantStock, setNewVariantStock] = useState<number>(0);
  const [newVariantAttrs, setNewVariantAttrs] = useState<Record<string, string>>({});

  // Category Switch Confirmation State
  const [isCategoryConfirmOpen, setIsCategoryConfirmOpen] = useState(false);
  const [targetCategory, setTargetCategory] = useState<string | null>(null);
  const [lostDataSummary, setLostDataSummary] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<ItemFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      id: '',
      itemCode: '',
      name: '',
      genericName: '',
      brand: '',
      batch: '',
      category: 'General',
      price: 0,
      costPrice: 0,
      mrp: 0,
      wholesalePrice: 0,
      stock: 0,
      minStockLevel: 0,
      nepaliName: '',
      manufacturer: '',
      unit: 'piece',
      taxCategoryId: '',
      requiresPrescription: false,
      isControlled: false,
      barcode: '',
      pricingMethod: 'manual',
      defaultMarkupPercent: 0,
    }
  });

  const currentCategory = form.watch('category') || 'General';

  // Find active profile for current category
  const activeCatSetting = categorySettings.find(
    c => c.categoryName.toLowerCase() === currentCategory.toLowerCase()
  ) || {
    categoryName: currentCategory,
    trackBatchExpiry: currentCategory.toLowerCase() === 'medicines' || currentCategory.toLowerCase() === 'ayurvedic',
    trackSerialNumber: currentCategory.toLowerCase() === 'hardware' || currentCategory.toLowerCase() === 'electronics',
    hasVariants: currentCategory.toLowerCase() === 'apparel',
    createdAt: new Date().toISOString()
  };

  // Filter dynamic attribute definitions applicable to this category (or global)
  const applicableAttributes = allAttributes.filter(
    attr => !attr.category || attr.category.toLowerCase() === currentCategory.toLowerCase()
  );

  // Decoupled vertical & regulatory conditions
  const isPharmacyVertical = 
    activeBusinessType === 'pharmacy' || 
    activeBusinessType === 'ayurvedic_pharmacy' || 
    currentCategory.toLowerCase().includes('medicine') || 
    currentCategory.toLowerCase().includes('prescription') ||
    applicableAttributes.some(a => a.code.toLowerCase().includes('dosage') || a.code.toLowerCase().includes('ayurvedic'));

  const showMrpField = 
    isPharmacyVertical || 
    activeBusinessType === 'grocery' ||
    applicableAttributes.some(a => a.code.toLowerCase().includes('mrp'));

  const defaultFallbackUnits = [
    { id: 'piece', unitName: 'piece', unitType: 'count' },
    { id: 'box', unitName: 'box', unitType: 'package' },
    { id: 'strip', unitName: 'strip', unitType: 'package' },
    { id: 'bottle', unitName: 'bottle', unitType: 'package' },
    { id: 'packet', unitName: 'packet', unitType: 'package' },
    { id: 'kg', unitName: 'kg', unitType: 'weight' },
    { id: 'gm', unitName: 'gm', unitType: 'weight' },
    { id: 'meter', unitName: 'meter', unitType: 'length' },
    { id: 'set', unitName: 'set', unitType: 'package' },
  ];
  const displayUnits = masterUnits.length > 0 ? masterUnits : defaultFallbackUnits;

  // Live pricing & margin suggestion calculation
  const defaultMargin = activeCatSetting.defaultMarginPercent ?? (
    currentCategory.toLowerCase() === 'medicines' || currentCategory.toLowerCase() === 'ayurvedic' ? 16 :
    currentCategory.toLowerCase() === 'apparel' ? 40 :
    currentCategory.toLowerCase() === 'hardware' ? 25 : 20
  );

  const watchedPricingMethod = form.watch('pricingMethod') || 'manual';
  const watchedMarkupPercent = Number(form.watch('defaultMarkupPercent') ?? defaultMargin);
  const watchedMrp = Number(form.watch('mrp') || 0);
  const watchedCostPrice = Number(form.watch('costPrice') || 0);

  let suggestedSellingPrice: number | null = null;
  if (watchedPricingMethod === 'markup' && watchedCostPrice > 0) {
    suggestedSellingPrice = Number((watchedCostPrice * (1 + (watchedMarkupPercent || defaultMargin) / 100)).toFixed(2));
  } else if (watchedPricingMethod === 'margin' && watchedCostPrice > 0) {
    const marginPct = watchedMarkupPercent || defaultMargin;
    suggestedSellingPrice = marginPct < 100 ? Number((watchedCostPrice / (1 - marginPct / 100)).toFixed(2)) : null;
  } else if (watchedPricingMethod === 'mrp' && watchedMrp > 0) {
    suggestedSellingPrice = Number((watchedMrp * (1 - (watchedMarkupPercent || 0) / 100)).toFixed(2));
  } else if (watchedCostPrice > 0) {
    suggestedSellingPrice = Number((watchedCostPrice * (1 + defaultMargin / 100)).toFixed(2));
  }

  const handleApplySuggestedMargin = () => {
    if (suggestedSellingPrice !== null) {
      form.setValue('price', suggestedSellingPrice, { shouldValidate: true, shouldDirty: true });
      toast({
        title: 'Price Applied',
        description: `Selling price set to ${currency} ${suggestedSellingPrice}.`
      });
    }
  };

  // On selected medicine change, hydrate form
  useEffect(() => {
    if (selectedMedicine) {
      let expiryDate: Date | undefined;
      if (selectedMedicine.expiryDate) {
        const parsedDate = parseISO(selectedMedicine.expiryDate);
        if (isValid(parsedDate)) {
          expiryDate = parsedDate;
        }
      }

      form.reset({
        id: selectedMedicine.id,
        itemCode: selectedMedicine.itemCode || selectedMedicine.id.slice(-6).toUpperCase(),
        name: selectedMedicine.name || '',
        genericName: selectedMedicine.genericName || '',
        brand: selectedMedicine.brand || '',
        nepaliName: selectedMedicine.nepaliName || '',
        manufacturer: selectedMedicine.manufacturer || '',
        batch: selectedMedicine.batch || '',
        category: selectedMedicine.category || 'General',
        price: Number(selectedMedicine.price) || 0,
        costPrice: selectedMedicine.costPrice ? Number(selectedMedicine.costPrice) : 0,
        mrp: selectedMedicine.mrp ? Number(selectedMedicine.mrp) : 0,
        wholesalePrice: selectedMedicine.wholesalePrice ? Number(selectedMedicine.wholesalePrice) : 0,
        stock: Number(selectedMedicine.stock) || 0,
        minStockLevel: selectedMedicine.minStockLevel ? Number(selectedMedicine.minStockLevel) : 0,
        expiryDate,
        unit: selectedMedicine.unit || 'piece',
        taxCategoryId: selectedMedicine.taxCategoryId || '',
        requiresPrescription: !!selectedMedicine.requiresPrescription,
        isControlled: !!selectedMedicine.isControlled,
        barcode: selectedMedicine.barcode || '',
        pricingMethod: selectedMedicine.pricingMethod || 'manual',
        defaultMarkupPercent: selectedMedicine.defaultMarkupPercent ? Number(selectedMedicine.defaultMarkupPercent) : 0,
      });

      // Hydrate dynamic attributes
      if (selectedMedicine.attributes) {
        setAttributeValues(selectedMedicine.attributes);
      } else {
        setAttributeValues({});
      }

      // Hydrate variants if present
      if (selectedMedicine.variants && Array.isArray(selectedMedicine.variants)) {
        setVariants(selectedMedicine.variants.map((v: any) => ({
          id: v.id,
          name: v.name,
          sku: v.itemCode || v.sku || '',
          price: Number(v.price) || 0,
          stock: Number(v.stock) || 0,
          attributes: v.variantAttributes || {},
        })));
      } else {
        setVariants([]);
      }

      setUomList(initialUOMs.map(u => ({
        id: u.id,
        baseUom: u.baseUom,
        packageUom: u.packageUom,
        conversionFactor: u.conversionFactor
      })));
      if (initialUOMs.length > 0) {
        setShowUomSection(true);
      }
    } else {
      form.reset({
        id: '',
        itemCode: `item-${Date.now().toString().slice(-4)}`,
        name: '',
        genericName: '',
        brand: '',
        nepaliName: '',
        manufacturer: '',
        batch: '',
        category: 'General',
        price: 0,
        costPrice: 0,
        mrp: 0,
        wholesalePrice: 0,
        stock: 0,
        minStockLevel: 0,
        expiryDate: undefined,
        unit: 'piece',
        taxCategoryId: '',
        requiresPrescription: false,
        isControlled: false,
        barcode: '',
        pricingMethod: 'manual',
        defaultMarkupPercent: 0,
      });
      setAttributeValues({});
      setVariants([]);
      setUomList([]);
      setShowUomSection(false);
    }
  }, [selectedMedicine, initialUOMs, form]);

  const isEditing = !!selectedMedicine;

  // Handle Category Change with Data Loss Prevention Check
  const handleCategorySelectChange = (newCat: string) => {
    if (newCat === currentCategory) return;

    const oldCatSetting = activeCatSetting;
    const newCatSetting = categorySettings.find(
      c => c.categoryName.toLowerCase() === newCat.toLowerCase()
    ) || {
      categoryName: newCat,
      trackBatchExpiry: newCat.toLowerCase() === 'medicines' || newCat.toLowerCase() === 'ayurvedic',
      trackSerialNumber: newCat.toLowerCase() === 'hardware' || newCat.toLowerCase() === 'electronics',
      hasVariants: newCat.toLowerCase() === 'apparel',
      createdAt: ''
    };

    const lostItems: string[] = [];

    // Check batch/expiry loss
    const hasBatchData = !!(form.getValues('batch') || form.getValues('expiryDate'));
    if (oldCatSetting.trackBatchExpiry && !newCatSetting.trackBatchExpiry && hasBatchData) {
      lostItems.push("Batch Number & Expiry Date (not tracked in " + newCat + ")");
    }

    // Check variant loss
    if (oldCatSetting.hasVariants && !newCatSetting.hasVariants && variants.length > 0) {
      lostItems.push(`${variants.length} defined child product variant(s)`);
    }

    // Check category-specific attributes loss
    const lostAttrs = allAttributes.filter(
      attr => attr.category && 
              attr.category.toLowerCase() === currentCategory.toLowerCase() &&
              attributeValues[attr.code] !== undefined &&
              attributeValues[attr.code] !== ''
    );
    if (lostAttrs.length > 0) {
      lostItems.push(`Category-specific attribute(s): ${lostAttrs.map(a => a.name).join(', ')}`);
    }

    if (lostItems.length > 0) {
      setLostDataSummary(lostItems);
      setTargetCategory(newCat);
      setIsCategoryConfirmOpen(true);
    } else {
      // Clean switch with no data loss
      form.setValue('category', newCat);
      pruneIncompatibleData(newCatSetting);
    }
  };

  const confirmCategoryChange = () => {
    if (!targetCategory) return;
    const newCatSetting = categorySettings.find(
      c => c.categoryName.toLowerCase() === targetCategory.toLowerCase()
    ) || {
      categoryName: targetCategory,
      trackBatchExpiry: false,
      trackSerialNumber: false,
      hasVariants: false,
      createdAt: ''
    };

    form.setValue('category', targetCategory);
    pruneIncompatibleData(newCatSetting);
    setIsCategoryConfirmOpen(false);
    setTargetCategory(null);
    setLostDataSummary([]);
  };

  const cancelCategoryChange = () => {
    setIsCategoryConfirmOpen(false);
    setTargetCategory(null);
    setLostDataSummary([]);
  };

  const pruneIncompatibleData = (newSetting: Partial<CategorySetting>) => {
    // Clear batch if not tracked
    if (!newSetting.trackBatchExpiry) {
      form.setValue('batch', '');
      form.setValue('expiryDate', undefined);
    }
    // Clear variants if not supported
    if (!newSetting.hasVariants) {
      setVariants([]);
    }
    // Prune attributes belonging to old category
    setAttributeValues(prev => {
      const updated = { ...prev };
      for (const attr of allAttributes) {
        if (attr.category && attr.category.toLowerCase() !== (newSetting.categoryName || '').toLowerCase()) {
          delete updated[attr.code];
        }
      }
      return updated;
    });
  };

  const handleFormSubmit = (data: ItemFormValues) => {
    onSubmit(data, attributeValues, variants, uomList);
  };

  const handleAddVariant = () => {
    if (!newVariantName.trim()) return;
    const sku = newVariantSku.trim() || `${form.getValues('itemCode') || 'VAR'}-${variants.length + 1}`;
    const price = newVariantPrice > 0 ? newVariantPrice : form.getValues('price') || 0;
    
    setVariants(prev => [
      ...prev,
      {
        name: newVariantName.trim(),
        sku,
        price,
        stock: newVariantStock,
        attributes: { ...newVariantAttrs },
      }
    ]);

    setNewVariantName("");
    setNewVariantSku("");
    setNewVariantStock(0);
    setNewVariantAttrs({});
  };

  const handleRemoveVariant = (index: number) => {
    setVariants(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddUom = () => {
    if (!newBaseUom || !newPackageUom || newFactor <= 0) return;
    setUomList(prev => [...prev, { baseUom: newBaseUom, packageUom: newPackageUom, conversionFactor: newFactor }]);
    setNewPackageUom('');
    setNewFactor(10);
  };

  const handleRemoveUom = (index: number) => {
    setUomList(prev => prev.filter((_, i) => i !== index));
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImport(file);
    }
  };

  return (
    <>
      {/* Category Change Confirmation Dialog */}
      <AlertDialog open={isCategoryConfirmOpen} onOpenChange={setIsCategoryConfirmOpen}>
        <AlertDialogContent className="border-amber-500/30">
          <AlertDialogHeader>
            <div className="flex items-center gap-2 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
              <AlertDialogTitle>Change Category & Clear Incompatible Data?</AlertDialogTitle>
            </div>
            <AlertDialogDescription className="space-y-2 pt-2 text-foreground/90">
              <p>
                Switching category from <strong>{currentCategory}</strong> to <strong>{targetCategory}</strong> will clear the following data that is not supported by {targetCategory}:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-sm text-destructive font-medium bg-destructive/5 p-3 rounded-md border border-destructive/20">
                {lostDataSummary.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground pt-1">
                This prevents saving stale or orphaned data in the catalog.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelCategoryChange}>Cancel & Keep Current Category</AlertDialogCancel>
            <AlertDialogAction onClick={confirmCategoryChange} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
              Proceed & Clear Data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Card className="border shadow-sm">
        <CardHeader className="pb-3 border-b bg-muted/20">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                <span>{isEditing ? "Edit Product Master" : t('items_entry')}</span>
                {activeCatSetting.trackBatchExpiry && (
                  <Badge variant="secondary" className="bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20 text-[11px]">
                    Batch-Tracked
                  </Badge>
                )}
                {activeCatSetting.hasVariants && (
                  <Badge variant="secondary" className="bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20 text-[11px]">
                    Multi-Variant
                  </Badge>
                )}
                {activeCatSetting.trackSerialNumber && (
                  <Badge variant="secondary" className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20 text-[11px]">
                    Serialized
                  </Badge>
                )}
              </CardTitle>
              <CardDescription className="text-xs">
                Adaptive inventory master form dynamically customized for {currentCategory}.
              </CardDescription>
            </div>

            {/* Role restriction badge */}
            {(!canCreate || !canEdit) && (
              <Badge variant="outline" className="text-amber-700 bg-amber-50 dark:bg-amber-950/30 border-amber-500/30 flex items-center gap-1.5 py-1">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>View-Only Mode ({role.toUpperCase()})</span>
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">

            {/* TOP BAR: CATEGORY SELECTOR & PROFILE SUMMARY */}
            <div className="p-3.5 rounded-lg border bg-gradient-to-r from-muted/50 to-muted/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Sliders className="h-4 w-4" />
                </div>
                <div>
                  <Label htmlFor="category-select" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Merchandise Vertical / Category *
                  </Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Select onValueChange={handleCategorySelectChange} value={currentCategory}>
                      <SelectTrigger id="category-select" className="w-[200px] h-9 font-semibold bg-background">
                        <SelectValue placeholder="Select Category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categorySettings.map((cat) => (
                          <SelectItem key={cat.categoryName} value={cat.categoryName} className="font-medium">
                            {cat.categoryName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Link href="/category-builder">
                      <Button type="button" variant="ghost" size="sm" className="text-xs text-primary h-9">
                        Configure Profiles
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Dynamic Feature Toggles Summary */}
              <div className="flex items-center gap-3 text-xs">
                <span className="text-muted-foreground">Active Profile Features:</span>
                <span className={cn(
                  "px-2 py-0.5 rounded border text-[11px] font-medium",
                  activeCatSetting.trackBatchExpiry ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/30" : "bg-muted text-muted-foreground border-transparent opacity-60"
                )}>
                  Batch/Expiry: {activeCatSetting.trackBatchExpiry ? "ON" : "OFF"}
                </span>
                <span className={cn(
                  "px-2 py-0.5 rounded border text-[11px] font-medium",
                  activeCatSetting.hasVariants ? "bg-purple-500/10 text-purple-700 border-purple-500/30" : "bg-muted text-muted-foreground border-transparent opacity-60"
                )}>
                  Variants: {activeCatSetting.hasVariants ? "ON" : "OFF"}
                </span>
                <span className={cn(
                  "px-2 py-0.5 rounded border text-[11px] font-medium",
                  activeCatSetting.trackSerialNumber ? "bg-amber-500/10 text-amber-700 border-amber-500/30" : "bg-muted text-muted-foreground border-transparent opacity-60"
                )}>
                  Serial: {activeCatSetting.trackSerialNumber ? "ON" : "OFF"}
                </span>
              </div>
            </div>

            {/* SECTION 1: CORE IDENTIFICATION */}
            <div className="space-y-3">
              <div className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Tag className="h-4 w-4 text-primary" />
                <span>Basic Product Information</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="item-code">{t('item_code')}</Label>
                  <Input id="item-code" placeholder="SKU / Barcode" {...form.register("itemCode")} />
                </div>
                <div className="lg:col-span-2 space-y-1.5">
                  <Label htmlFor="item-name">{t('item_name')} *</Label>
                  <Input id="item-name" placeholder="Commercial / Product Name" {...form.register("name")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="unit">{t('unit')}</Label>
                  <Select onValueChange={(val) => { form.setValue('unit', val); setNewBaseUom(val); }} value={form.watch('unit')}>
                    <SelectTrigger id="unit">
                      <SelectValue placeholder="Select Unit" />
                    </SelectTrigger>
                    <SelectContent>
                      {displayUnits.map((u) => (
                        <SelectItem key={u.id} value={u.unitName}>
                          {u.unitName.charAt(0).toUpperCase() + u.unitName.slice(1)} {u.unitType ? `(${u.unitType})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="brand">{t('brand')}</Label>
                  <Input id="brand" placeholder="Brand / Label" {...form.register("brand")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="manufacturer">{t('manufacturer')}</Label>
                  <Input id="manufacturer" placeholder="Manufacturer / Vendor" {...form.register("manufacturer")} />
                </div>
              </div>
            </div>

            {/* SECTION 2: ADAPTIVE BATCH & EXPIRY TRACKING (CONDITIONAL PER CATEGORY TOGGLE) */}
            {activeCatSetting.trackBatchExpiry ? (
              <Card className="border-blue-500/20 bg-blue-50/20 dark:bg-blue-950/10">
                <CardHeader className="p-3 pb-2 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-blue-900 dark:text-blue-300">
                    <CalendarIcon className="h-4 w-4 text-blue-600" />
                    <span>Batch Number & Expiry Tracking</span>
                    <Badge variant="outline" className="text-[10px] text-blue-600 border-blue-400 bg-blue-50">
                      Required for Stock
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">Enabled via category "{currentCategory}"</span>
                </CardHeader>
                <CardContent className="p-3 pt-0 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="batch">{t('batch')} *</Label>
                    <Input id="batch" placeholder="e.g. BTH-2026-X" {...form.register("batch")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="exp-date">{t('exp_date')} *</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal bg-background",
                            !form.watch("expiryDate") && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {form.watch("expiryDate") ? format(form.watch("expiryDate")!, "PPP") : <span>Pick Expiry Date</span>}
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
                </CardContent>
              </Card>
            ) : (
              /* COLLAPSED NOTIFICATION WHEN BATCH TRACKING IS DISABLED FOR THIS VERTICAL */
              <div className="p-3 rounded-lg border border-dashed bg-muted/20 text-xs text-muted-foreground flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span>
                    <strong>Batch & Expiry Disabled:</strong> Merchandise under <em>"{currentCategory}"</em> does not track batch numbers or expiry dates.
                  </span>
                </div>
                <Badge variant="outline" className="text-[10px] text-muted-foreground">
                  Retail / General Mode
                </Badge>
              </div>
            )}

            {/* SECTION: PHARMACEUTICAL & DRUG SCHEDULE CONTROLS (DECOUPLED - PHARMACY ONLY) */}
            {isPharmacyVertical && (
              <Card className="border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-950/10">
                <CardHeader className="p-3 pb-2 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-950 dark:text-emerald-200">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>Pharmaceutical & Drug Schedule Controls</span>
                  </div>
                  <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-700 dark:text-emerald-300">
                    Regulatory Compliance
                  </Badge>
                </CardHeader>
                <CardContent className="p-3 pt-0 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="generic-name">Generic / Scientific Name</Label>
                    <Input id="generic-name" placeholder="e.g. Paracetamol IP" {...form.register("genericName")} />
                  </div>
                  <div className="flex items-center gap-6 pt-5">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="requires-prescription" 
                        checked={form.watch('requiresPrescription')}
                        onCheckedChange={(checked) => form.setValue('requiresPrescription', !!checked)}
                      />
                      <Label htmlFor="requires-prescription" className="text-xs font-medium cursor-pointer">
                        Requires Prescription (Rx)
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="is-controlled" 
                        checked={form.watch('isControlled')}
                        onCheckedChange={(checked) => form.setValue('isControlled', !!checked)}
                      />
                      <Label htmlFor="is-controlled" className="text-xs font-medium cursor-pointer text-amber-700 dark:text-amber-300">
                        Controlled Substance
                      </Label>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* SECTION 3: DYNAMIC ATTRIBUTES (RENDERED DYNAMICALLY FROM EAV DEFINITIONS) */}
            {applicableAttributes.length > 0 && (
              <Card className="border border-muted-foreground/20">
                <CardHeader className="p-3 pb-2 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Tag className="h-4 w-4 text-primary" />
                    <span>Dynamic Category Attributes ({currentCategory})</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{applicableAttributes.length} custom fields configured</span>
                </CardHeader>
                <CardContent className="p-3 pt-1 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {applicableAttributes.map((attr) => {
                    const value = attributeValues[attr.code] ?? "";

                    return (
                      <div key={attr.id} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-medium">
                            {attr.name} {attr.isRequired && <span className="text-destructive">*</span>}
                          </Label>
                          {attr.category && (
                            <span className="text-[10px] text-muted-foreground">{attr.category}</span>
                          )}
                        </div>

                        {attr.dataType === "select" && (
                          <Select
                            value={value}
                            onValueChange={(val) => setAttributeValues(prev => ({ ...prev, [attr.code]: val }))}
                          >
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue placeholder={`Select ${attr.name}`} />
                            </SelectTrigger>
                            <SelectContent>
                              {(attr.options || []).map((opt: string) => (
                                <SelectItem key={opt} value={opt} className="text-xs">
                                  {opt}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}

                        {attr.dataType === "boolean" && (
                          <div className="flex items-center justify-between p-2 rounded border bg-background h-9">
                            <span className="text-xs">{value === true || value === 'true' ? "Enabled" : "Disabled"}</span>
                            <Switch 
                              checked={value === true || value === 'true'}
                              onCheckedChange={(checked) => setAttributeValues(prev => ({ ...prev, [attr.code]: checked }))}
                            />
                          </div>
                        )}

                        {attr.dataType === "text" && (
                          <Input 
                            value={value}
                            placeholder={`Enter ${attr.name}`}
                            onChange={(e) => setAttributeValues(prev => ({ ...prev, [attr.code]: e.target.value }))}
                            className="h-9 text-xs"
                          />
                        )}

                        {attr.dataType === "number" && (
                          <Input 
                            type="number"
                            value={value}
                            placeholder="0"
                            onChange={(e) => setAttributeValues(prev => ({ ...prev, [attr.code]: e.target.value }))}
                            className="h-9 text-xs"
                          />
                        )}

                        {attr.dataType === "date" && (
                          <Input 
                            type="date"
                            value={value}
                            onChange={(e) => setAttributeValues(prev => ({ ...prev, [attr.code]: e.target.value }))}
                            className="h-9 text-xs"
                          />
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* SECTION 4: VARIANT MATRIX BUILDER (CONDITIONAL PER CATEGORY TOGGLE) */}
            {activeCatSetting.hasVariants && (
              <Card className="border-purple-500/30 bg-purple-50/15 dark:bg-purple-950/10">
                <CardHeader className="p-3 pb-2 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-purple-900 dark:text-purple-300">
                    <Layers className="h-4 w-4 text-purple-600" />
                    <span>Variant Matrix Builder (Apparel / Multi-SKU)</span>
                    <Badge variant="outline" className="text-[10px] text-purple-600 border-purple-400 bg-purple-50">
                      {variants.length} Variants Defined
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">Category "{currentCategory}" supports child SKUs</span>
                </CardHeader>
                <CardContent className="p-3 pt-1 space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end p-3 rounded-lg border bg-background">
                    <div className="space-y-1 md:col-span-2">
                      <Label className="text-xs font-medium">Variant Name *</Label>
                      <Input 
                        placeholder="e.g. Cotton T-Shirt - M / Navy" 
                        value={newVariantName} 
                        onChange={(e) => setNewVariantName(e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">Custom SKU</Label>
                      <Input 
                        placeholder="e.g. TSH-M-NVY" 
                        value={newVariantSku} 
                        onChange={(e) => setNewVariantSku(e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">Variant Price ({currency})</Label>
                      <Input 
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00" 
                        value={newVariantPrice || ""} 
                        onChange={(e) => setNewVariantPrice(parseFloat(e.target.value) || 0)}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">Initial Stock</Label>
                      <div className="flex gap-2">
                        <Input 
                          type="number"
                          min="0"
                          placeholder="0" 
                          value={newVariantStock || ""} 
                          onChange={(e) => setNewVariantStock(parseInt(e.target.value, 10) || 0)}
                          className="h-8 text-xs"
                        />
                        <Button type="button" size="sm" className="h-8 text-xs shrink-0" onClick={handleAddVariant}>
                          <Plus className="h-3.5 w-3.5 mr-1" />
                          Add
                        </Button>
                      </div>
                    </div>
                  </div>

                  {variants.length > 0 && (
                    <div className="border rounded bg-background overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b bg-muted/40 text-muted-foreground">
                            <th className="p-2 text-left font-medium">Variant Description</th>
                            <th className="p-2 text-left font-medium">SKU / Code</th>
                            <th className="p-2 text-right font-medium">Price ({currency})</th>
                            <th className="p-2 text-right font-medium">Stock</th>
                            <th className="p-2 text-center w-16 font-medium">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {variants.map((v, idx) => (
                            <tr key={idx} className="border-b last:border-0 hover:bg-muted/20">
                              <td className="p-2 font-medium">{v.name}</td>
                              <td className="p-2 font-mono text-muted-foreground">{v.sku}</td>
                              <td className="p-2 text-right">{currency} {Number(v.price).toFixed(2)}</td>
                              <td className="p-2 text-right font-semibold">{v.stock}</td>
                              <td className="p-2 text-center">
                                <Button 
                                  type="button" 
                                  variant="ghost" 
                                  size="sm" 
                                  className="h-6 w-6 p-0 text-destructive hover:bg-destructive/10"
                                  onClick={() => handleRemoveVariant(idx)}
                                >
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* SECTION 5: PRICING, INVENTORY SYNCHRONIZATION & TAX */}
            <div className="space-y-4">
              <div className="text-sm font-semibold text-foreground flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Hash className="h-4 w-4 text-primary" />
                  <span>Pricing, Inventory & Tax</span>
                </div>
                {selectedMedicine && (
                  <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300">
                    Stock Synchronized via Central Ledger
                  </Badge>
                )}
              </div>

              {/* Read-Only Synchronized Inventory Indicators (When editing an item) */}
              {selectedMedicine ? (
                <div className="bg-muted/40 border rounded-lg p-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
                  <div className="space-y-0.5">
                    <span className="text-muted-foreground block">Current Stock</span>
                    <span className="font-bold text-sm text-foreground">{selectedMedicine.stock ?? 0} {selectedMedicine.unit || 'pcs'}</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-muted-foreground block">Available Stock</span>
                    <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400">{selectedMedicine.stock ?? 0} {selectedMedicine.unit || 'pcs'}</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-muted-foreground block">Weighted Avg Cost</span>
                    <span className="font-bold text-sm text-foreground">{currency} {selectedMedicine.costPrice ? Number(selectedMedicine.costPrice).toFixed(2) : '0.00'}</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-muted-foreground block">Last Purchase Cost</span>
                    <span className="font-bold text-sm text-foreground">{currency} {selectedMedicine.lastPurchaseCost ? Number(selectedMedicine.lastPurchaseCost).toFixed(2) : (selectedMedicine.costPrice ? Number(selectedMedicine.costPrice).toFixed(2) : '0.00')}</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-muted-foreground block">Nearest Expiry</span>
                    <span className="font-bold text-sm text-foreground">{selectedMedicine.expiryDate ? format(new Date(selectedMedicine.expiryDate), 'yyyy-MM-dd') : 'None'}</span>
                  </div>
                </div>
              ) : (
                <div className="bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3 text-xs text-blue-800 dark:text-blue-300 flex items-center gap-2">
                  <Package className="h-4 w-4 shrink-0" />
                  <span>Initial stock is set to 0. Stock is recorded through Opening Stock or Purchase Entry.</span>
                </div>
              )}

              {/* Pricing Method & Calculations */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-3 border rounded-lg bg-card/60">
                <div className="space-y-1.5">
                  <Label htmlFor="pricing-method">Pricing Method</Label>
                  <Select
                    value={form.watch('pricingMethod') || 'manual'}
                    onValueChange={(val) => form.setValue('pricingMethod', val, { shouldDirty: true })}
                  >
                    <SelectTrigger id="pricing-method">
                      <SelectValue placeholder="Pricing Method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manual Entry</SelectItem>
                      <SelectItem value="markup">Markup % over Cost</SelectItem>
                      <SelectItem value="margin">Margin % on Selling Price</SelectItem>
                      {showMrpField && <SelectItem value="mrp">MRP-based</SelectItem>}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="default-markup">
                    {form.watch('pricingMethod') === 'margin' ? 'Margin %' : 'Markup / Discount %'}
                  </Label>
                  <Input
                    id="default-markup"
                    type="number"
                    step="0.1"
                    placeholder="e.g. 16"
                    {...form.register('defaultMarkupPercent')}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="barcode">Barcode / EAN</Label>
                  <Input
                    id="barcode"
                    placeholder="Scan or enter barcode"
                    {...form.register('barcode')}
                  />
                </div>

                <div className="space-y-1.5 flex flex-col justify-end">
                  {suggestedSellingPrice !== null && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleApplySuggestedMargin}
                      className="h-9 text-xs text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Apply Suggestion: {currency} {suggestedSellingPrice}
                    </Button>
                  )}
                </div>
              </div>

              <div className={`grid grid-cols-1 md:grid-cols-2 ${showMrpField ? 'lg:grid-cols-5' : 'lg:grid-cols-4'} gap-4`}>
                <div className="space-y-1.5">
                  <Label htmlFor="unit-price">{t('unit_price')} ({currency}) *</Label>
                  <Input id="unit-price" type="number" step="0.01" min="0" {...form.register("price")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cost-price">Cost Price ({currency})</Label>
                  <Input id="cost-price" type="number" step="0.01" min="0" placeholder="Purchase Cost" {...form.register("costPrice")} />
                </div>
                {showMrpField && (
                  <div className="space-y-1.5">
                    <Label htmlFor="mrp">{t('mrp')} ({currency})</Label>
                    <Input id="mrp" type="number" step="0.01" min="0" placeholder="Max Retail Price" {...form.register("mrp")} />
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="wholesale-price">{t('wholesale_price')} ({currency})</Label>
                  <Input id="wholesale-price" type="number" step="0.01" min="0" placeholder="Wholesale Rate" {...form.register("wholesalePrice")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tax-category">{t('tax_category')}</Label>
                  <Select 
                    onValueChange={(value) => form.setValue('taxCategoryId', value)} 
                    value={form.watch('taxCategoryId')}
                  >
                    <SelectTrigger id="tax-category">
                      <SelectValue placeholder="Tax Slab" />
                    </SelectTrigger>
                    <SelectContent>
                      {taxCategories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* SECTION 6: UOM PACKAGING CONVERSIONS */}
            <div className="border-t pt-3">
              <div className="flex items-center justify-between">
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm" 
                  className="text-xs font-semibold flex items-center gap-1.5 text-primary"
                  onClick={() => setShowUomSection(!showUomSection)}
                >
                  <Layers className="h-3.5 w-3.5" />
                  {t('uom_conversions')} ({uomList.length})
                </Button>
              </div>

              {showUomSection && (
                <div className="mt-3 p-3 bg-muted/40 rounded-lg border space-y-3">
                  <div className="text-xs text-muted-foreground">
                    Define packaging conversions (e.g. 1 Box = 10 Strips, 1 Strip = 10 Tablets).
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <div className="space-y-1">
                      <Label className="text-xs">{t('base_uom')}</Label>
                      <Input 
                        value={newBaseUom} 
                        onChange={(e) => setNewBaseUom(e.target.value)} 
                        placeholder="e.g. tablet / piece" 
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t('package_uom')}</Label>
                      <Input 
                        value={newPackageUom} 
                        onChange={(e) => setNewPackageUom(e.target.value)} 
                        placeholder="e.g. strip / box" 
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t('conversion_factor')}</Label>
                      <Input 
                        type="number" 
                        min="1" 
                        value={newFactor} 
                        onChange={(e) => setNewFactor(parseInt(e.target.value, 10) || 1)} 
                        className="h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Button type="button" size="sm" variant="outline" className="h-8 w-full text-xs" onClick={handleAddUom}>
                        <Plus className="h-3.5 w-3.5 mr-1" />
                        {t('add_conversion')}
                      </Button>
                    </div>
                  </div>

                  {uomList.length > 0 && (
                    <div className="border rounded bg-background">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b bg-muted/50 text-muted-foreground">
                            <th className="p-2 text-left">Packaging Rule</th>
                            <th className="p-2 text-right">Factor</th>
                            <th className="p-2 text-center w-16">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {uomList.map((uom, idx) => (
                            <tr key={idx} className="border-b last:border-0">
                              <td className="p-2">
                                1 <span className="font-semibold text-primary">{uom.packageUom}</span> = {uom.conversionFactor} {uom.baseUom}s
                              </td>
                              <td className="p-2 text-right font-mono">{uom.conversionFactor}x</td>
                              <td className="p-2 text-center">
                                <Button 
                                  type="button" 
                                  variant="ghost" 
                                  size="sm" 
                                  className="h-6 w-6 p-0 text-destructive" 
                                  onClick={() => handleRemoveUom(idx)}
                                >
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ACTION BUTTONS WITH ROLE ENFORCEMENT */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t">
              <div className="flex items-center gap-2">
                <Link href="/catalog-import">
                  <Button type="button" variant="outline" size="sm" disabled={!canCreate}>
                    <Upload className="mr-2 h-4 w-4" />
                    Bulk Master Import
                  </Button>
                </Link>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".csv" className="hidden" />
                <Button type="button" variant="secondary" size="sm" onClick={handleImportClick} disabled={!canCreate}>
                  <Upload className="mr-2 h-4 w-4" />
                  {t('import')}
                </Button>
                <Button type="button" variant="secondary" size="sm" onClick={onExport}>
                  <FileDown className="mr-2 h-4 w-4" />
                  {t('export')}
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={onClear}>
                  <X className="mr-2 h-4 w-4" />
                  {t('cancel')}
                </Button>
                <Button 
                  type="button" 
                  variant="destructive" 
                  size="sm" 
                  onClick={() => selectedMedicine && onDelete(selectedMedicine.id)} 
                  disabled={!isEditing || !canDelete}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t('delete')}
                </Button>
                <Button 
                  type="submit" 
                  size="sm" 
                  className="bg-primary text-primary-foreground font-semibold px-5"
                  disabled={isEditing ? !canEdit : !canCreate}
                >
                  <Check className="mr-2 h-4 w-4" />
                  {isEditing ? t('save_changes') : t('add_item')}
                </Button>
              </div>
            </div>

          </form>
        </CardContent>
      </Card>
    </>
  );
};

export default function ItemsSetupPage() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { inventory, refreshData, companyInfo } = useAppData();
  
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [taxCategories, setTaxCategories] = useState<any[]>([]);
  const [itemUOMs, setItemUOMs] = useState<UOMConversion[]>([]);
  const [categorySettings, setCategorySettings] = useState<CategorySetting[]>([]);
  const [allAttributes, setAllAttributes] = useState<ItemAttributeDefinition[]>([]);
  const [masterUnits, setMasterUnits] = useState<any[]>([]);
  const [activeBusinessType, setActiveBusinessType] = useState<string>('pharmacy');

  // Load initial settings, tax categories, units, and business type
  useEffect(() => {
    const fetchMasterData = async () => {
      try {
        const [taxRes, catRes, attrRes, unitRes, typeRes] = await Promise.all([
          fetch('/api/tax/categories'),
          fetch('/api/category-settings'),
          fetch('/api/items/attributes'),
          fetch('/api/units?activeOnly=true'),
          fetch('/api/platform/business-types'),
        ]);

        if (taxRes.ok) {
          const taxData = await taxRes.json();
          setTaxCategories(taxData);
        }
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategorySettings(catData.data || []);
        }
        if (attrRes.ok) {
          const attrData = await attrRes.json();
          setAllAttributes(attrData.data || []);
        }
        if (unitRes?.ok) {
          const unitData = await unitRes.json();
          if (unitData.success && Array.isArray(unitData.data)) {
            setMasterUnits(unitData.data);
          }
        }
        if (typeRes?.ok) {
          const typeData = await typeRes.json();
          if (typeData.success && typeData.data?.activeTypeId) {
            setActiveBusinessType(typeData.data.activeTypeId);
          }
        }
      } catch (error) {
        console.error('Error fetching master setup data:', error);
      }
    };
    
    fetchMasterData();
  }, []);

  const handleRowClick = async (medicine: Medicine) => {
    try {
      // Fetch full item with dynamic attributes and variants
      const [itemRes, uomRes] = await Promise.all([
        fetch(`/api/items/${medicine.id}`),
        fetch(`/api/uom?medicineId=${medicine.id}`)
      ]);

      if (itemRes.ok) {
        const itemData = await itemRes.json();
        setSelectedItem(itemData.data);
      } else {
        setSelectedItem(medicine);
      }

      if (uomRes.ok) {
        const uoms = await uomRes.json();
        setItemUOMs(uoms);
      } else {
        setItemUOMs([]);
      }
    } catch (e) {
      setSelectedItem(medicine);
      setItemUOMs([]);
    }
  };
  
  const handleClearSelection = () => {
    setSelectedItem(null);
    setItemUOMs([]);
  };

  const handleSubmit = async (
    data: ItemFormValues, 
    attributeValues: Record<string, any>,
    variants: VariantItem[],
    uomConversions: Array<{ baseUom: string; packageUom: string; conversionFactor: number }>
  ) => {
    const { stock, ...cleanData } = data;
    const payload = {
      ...cleanData,
      nepaliName: data.nepaliName || '',
      manufacturer: data.manufacturer || '',
      expiryDate: data.expiryDate ? format(data.expiryDate, 'yyyy-MM-dd') : undefined,
      genericName: data.genericName || undefined,
      brand: data.brand || undefined,
      mrp: data.mrp || undefined,
      wholesalePrice: data.wholesalePrice || undefined,
      costPrice: data.costPrice || undefined,
      requiresPrescription: !!data.requiresPrescription,
      isControlled: !!data.isControlled,
      attributes: attributeValues,
      barcode: data.barcode || undefined,
      pricingMethod: data.pricingMethod || 'manual',
      defaultMarkupPercent: data.defaultMarkupPercent !== undefined ? Number(data.defaultMarkupPercent) : undefined,
    };
    
    try {
      let savedItemId = payload.id;

      if (selectedItem && payload.id) {
        // UPDATE ITEM via PUT /api/items/[id] (stock is never updated directly)
        const response = await fetch(`/api/items/${payload.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error || 'Failed to update item');
        }

        toast({
          title: t('item_updated_title') || "Item Updated",
          description: `Updated "${data.name}" successfully.`
        });
      } else {
        // CREATE ITEM via POST /api/items (stock is strictly initialized to 0)
        const newId = `item-${Date.now()}`;
        savedItemId = newId;

        const response = await fetch('/api/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, stock: 0, id: newId })
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error || 'Failed to create item');
        }

        const createdParent = await response.json();

        // If variants defined, create child items
        if (variants.length > 0) {
          for (const v of variants) {
            await fetch('/api/items', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: v.name,
                itemCode: v.sku,
                category: payload.category,
                unit: payload.unit,
                price: v.price,
                stock: v.stock,
                parentItemId: createdParent.data.id,
                variantAttributes: v.attributes,
              })
            });
          }
        }

        toast({
          title: t('item_added_title') || "Item Created",
          description: `Created "${data.name}" successfully.`
        });
      }

      // Persist UOM conversions if provided
      if (savedItemId && uomConversions.length > 0) {
        await fetch('/api/uom', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            medicineId: savedItemId,
            conversions: uomConversions
          })
        });
      }

      handleClearSelection();
      await refreshData();
    } catch (error: any) {
      console.error('Error saving item:', error);
      toast({
        title: "Save Failed",
        description: error.message || 'Unknown error occurred while saving item',
        variant: "destructive"
      });
    }
  };
  
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this item?")) return;

    try {
      const response = await fetch(`/api/items/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to delete item');
      }

      toast({
        title: "Item Deleted",
        description: "The item has been deleted successfully."
      });

      handleClearSelection();
      await refreshData();
    } catch (error: any) {
      console.error('Error deleting item:', error);
      toast({
        title: "Delete Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleExport = () => {
    const csv = Papa.unparse(inventory);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'catalog-inventory.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({
      title: "Data Exported",
      description: "Inventory exported as catalog-inventory.csv"
    });
  };
  
  const handleImport = (file: File) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const newItems = results.data as any[];
        let itemsAdded = 0;

        for (const item of newItems) {
          if (item.name && item.price) {
            try {
              await fetch('/api/items', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  id: item.id || `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
                  name: item.name,
                  category: item.category || 'General',
                  price: parseFloat(item.price) || 0,
                  stock: parseInt(item.stock, 10) || 0,
                  unit: item.unit || 'piece',
                  batch: item.batch || undefined,
                  expiryDate: item.expiryDate || undefined,
                  itemCode: item.itemCode || item.sku || undefined,
                  brand: item.brand || undefined,
                })
              });
              itemsAdded++;
            } catch (error) {
              console.error('Error importing item:', item.name, error);
            }
          }
        }
        
        await refreshData();
        toast({
          title: "Import Complete",
          description: `${itemsAdded} items have been imported successfully.`
        });
      },
      error: (error) => {
        toast({
          title: "Import Failed",
          description: error.message,
          variant: "destructive"
        });
      }
    });
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-extrabold tracking-tight">Product & Item Master</h1>
            <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 font-mono text-xs">
              Universal Catalog
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Create, configure, and manage items across all verticals with adaptive schema forms.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/category-builder">
            <Button variant="outline" size="sm">
              <Sliders className="h-4 w-4 mr-2" />
              Category & Attribute Builder
            </Button>
          </Link>
        </div>
      </div>
      
      <ItemsEntryForm 
        onSubmit={handleSubmit}
        onDelete={handleDelete}
        onClear={handleClearSelection}
        onImport={handleImport}
        onExport={handleExport}
        selectedMedicine={selectedItem}
        taxCategories={taxCategories}
        initialUOMs={itemUOMs}
        categorySettings={categorySettings}
        allAttributes={allAttributes}
        masterUnits={masterUnits}
        activeBusinessType={activeBusinessType}
      />

      <div className="container mx-auto py-4">
        <DataTable 
          columns={columns({ 
            onRowClick: handleRowClick, 
            onDelete: handleDelete,
            currency: companyInfo?.currency || 'Rs'
          })} 
          data={inventory} 
          updateStock={() => {}}
          selectedRowId={selectedItem?.id}
        />
      </div>
    </div>
  );
}