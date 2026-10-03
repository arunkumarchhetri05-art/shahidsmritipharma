"use client";

import React, { useState, useRef } from "react";
import Papa from "papaparse";
import { useAppData } from "@/hooks/use-app-data";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Upload, Download, CheckCircle, AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";

interface ParsedCatalogItem {
  itemCode?: string;
  name: string;
  nepaliName?: string;
  genericName?: string;
  brand?: string;
  category?: string;
  unit?: string;
  costPrice: number;
  price: number;
  mrp?: number;
  wholesalePrice?: number;
  stock: number;
  minStockLevel?: number;
  maxStockLevel?: number;
  requiresPrescription?: boolean;
  isControlled?: boolean;
  isValid: boolean;
  validationError?: string;
}

export default function CatalogImportPage() {
  const { t } = useLanguage();
  const { companyInfo, refreshData } = useAppData();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [parsedItems, setParsedItems] = useState<ParsedCatalogItem[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [importing, setImporting] = useState<boolean>(false);
  const [importResult, setImportResult] = useState<{
    createdCount: number;
    updatedCount: number;
    errorsCount: number;
  } | null>(null);

  const currency = companyInfo?.currency || 'Rs';

  const downloadTemplate = () => {
    const templateData = [
      {
        itemCode: "SKU-1001",
        name: "Paracetamol 500mg",
        nepaliName: "प्यारासिटामोल ५०० एमजी",
        genericName: "Paracetamol",
        brand: "Cetanol",
        category: "ANALGESIC",
        unit: "tablet",
        costPrice: "1.20",
        price: "2.50",
        mrp: "3.00",
        wholesalePrice: "1.80",
        stock: "200",
        minStockLevel: "50",
        maxStockLevel: "500",
        requiresPrescription: "false",
        isControlled: "false",
      },
      {
        itemCode: "SKU-1002",
        name: "Amoxicillin 250mg",
        nepaliName: "एमोक्सिसिलिन २५० एमजी",
        genericName: "Amoxicillin",
        brand: "Moxikind",
        category: "ANTIBIOTIC",
        unit: "capsule",
        costPrice: "4.50",
        price: "8.00",
        mrp: "10.00",
        wholesalePrice: "6.00",
        stock: "150",
        minStockLevel: "30",
        maxStockLevel: "300",
        requiresPrescription: "true",
        isControlled: "false",
      },
    ];

    const csv = Papa.unparse(templateData);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", "master_catalog_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setImportResult(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows = results.data as any[];
        const validated: ParsedCatalogItem[] = rows.map((row) => {
          const name = (row.name || '').trim();
          const costPrice = parseFloat(row.costPrice || row.cost_price || row.cost || '0') || 0;
          const price = parseFloat(row.price || row.sellingPrice || row.selling_price || '0') || costPrice;
          const stock = parseInt(row.stock, 10) || 0;

          let isValid = true;
          let validationError = '';

          if (!name) {
            isValid = false;
            validationError = 'Item Name is missing.';
          } else if (costPrice < 0 || price < 0 || stock < 0) {
            isValid = false;
            validationError = 'Numeric values (cost, price, stock) cannot be negative.';
          }

          return {
            itemCode: (row.itemCode || row.sku || '').trim() || undefined,
            name,
            nepaliName: (row.nepaliName || row.nepali_name || '').trim() || undefined,
            genericName: (row.genericName || row.generic_name || '').trim() || undefined,
            brand: (row.brand || row.manufacturer || '').trim() || undefined,
            category: (row.category || 'General').trim(),
            unit: (row.unit || 'piece').trim(),
            costPrice,
            price,
            mrp: row.mrp ? parseFloat(row.mrp) : undefined,
            wholesalePrice: row.wholesalePrice ? parseFloat(row.wholesalePrice) : undefined,
            stock,
            minStockLevel: row.minStockLevel ? parseInt(row.minStockLevel, 10) : undefined,
            maxStockLevel: row.maxStockLevel ? parseInt(row.maxStockLevel, 10) : undefined,
            requiresPrescription: row.requiresPrescription === 'true' || row.requiresPrescription === true,
            isControlled: row.isControlled === 'true' || row.isControlled === true,
            isValid,
            validationError,
          };
        });

        setParsedItems(validated);
        toast({
          title: "File Loaded",
          description: `Loaded ${validated.length} items from ${file.name}. Review below before confirming.`,
        });
      },
      error: (err) => {
        toast({
          variant: "destructive",
          title: "Parse Error",
          description: `Failed to read CSV: ${err.message}`,
        });
      },
    });
  };

  const handleConfirmImport = async () => {
    const validItems = parsedItems.filter((i) => i.isValid);
    if (validItems.length === 0) {
      toast({
        variant: "destructive",
        title: "No Valid Items",
        description: "Please fix validation errors or upload a valid CSV file.",
      });
      return;
    }

    setImporting(true);
    try {
      const response = await fetch("/api/items/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: validItems }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setImportResult({
          createdCount: data.createdCount,
          updatedCount: data.updatedCount,
          errorsCount: data.errorsCount,
        });
        toast({
          title: "Catalog Import Succeeded",
          description: data.message,
        });
        refreshData();
      } else {
        throw new Error(data.error || "Catalog import failed.");
      }
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Import Error",
        description: err.message,
      });
    } finally {
      setImporting(false);
    }
  };

  const validCount = parsedItems.filter((i) => i.isValid).length;
  const invalidCount = parsedItems.length - validCount;

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/items-setup">
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <h2 className="text-3xl font-bold tracking-tight">Master Catalog Bulk Import</h2>
          </div>
          <p className="text-muted-foreground text-sm">
            Import your entire product/item catalog for go-live onboarding. Distinct from opening stock quantity adjustments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={downloadTemplate}>
            <Download className="mr-2 h-4 w-4" />
            Download CSV Template
          </Button>
        </div>
      </div>

      {/* Upload Zone Card */}
      <Card>
        <CardHeader>
          <CardTitle>Upload Catalog File</CardTitle>
          <CardDescription>
            Upload a CSV file containing your product catalog. Columns: SKU, Name, Nepali Name, Generic Name, Brand, Category, Unit, Cost Price, Selling Price, MRP, Wholesale Price, Stock, Min/Max Limits, Rx & Controlled flags.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-6 border-2 border-dashed rounded-lg bg-muted/20">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-full text-primary">
                <Upload className="h-6 w-6" />
              </div>
              <div>
                <p className="font-medium text-sm">
                  {fileName ? `Selected: ${fileName}` : "Select a CSV catalog file to import"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Supports comma-separated values (.csv) with standard column headers.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept=".csv"
                className="hidden"
              />
              <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                Choose CSV File
              </Button>
            </div>
          </div>

          {/* Success Banner */}
          {importResult && (
            <div className="mt-4 p-4 rounded-lg bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-300 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <span className="font-semibold">
                  Catalog successfully imported: {importResult.createdCount} new items created, {importResult.updatedCount} items updated.
                </span>
              </div>
              <Link href="/items-setup">
                <Button size="sm" variant="outline" className="border-green-300">
                  View Items Setup
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Preview Table */}
      {parsedItems.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-xl">Import Preview ({parsedItems.length} items)</CardTitle>
              <CardDescription>
                <span className="text-green-600 font-semibold">{validCount} Ready to Import</span>
                {invalidCount > 0 && (
                  <span className="text-red-600 font-semibold ml-2">({invalidCount} Validation Errors)</span>
                )}
              </CardDescription>
            </div>
            <Button onClick={handleConfirmImport} disabled={importing || validCount === 0}>
              {importing ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Importing Catalog...
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Confirm & Import ({validCount} items)
                </>
              )}
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="rounded-md border overflow-x-auto max-h-[450px]">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                  <tr className="border-b text-muted-foreground text-left">
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5">SKU / Code</th>
                    <th className="p-2.5">Item Name</th>
                    <th className="p-2.5">Generic / Brand</th>
                    <th className="p-2.5">Category</th>
                    <th className="p-2.5">Unit</th>
                    <th className="p-2.5 text-right">Cost ({currency})</th>
                    <th className="p-2.5 text-right">Price ({currency})</th>
                    <th className="p-2.5 text-right">Stock</th>
                    <th className="p-2.5 text-center">Flags</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedItems.map((item, idx) => (
                    <tr
                      key={idx}
                      className={`border-b last:border-0 ${
                        !item.isValid ? "bg-red-50/50 dark:bg-red-950/20" : ""
                      }`}
                    >
                      <td className="p-2.5">
                        {item.isValid ? (
                          <Badge variant="outline" className="text-[10px] text-green-600 border-green-300">
                            Valid
                          </Badge>
                        ) : (
                          <div className="flex items-center gap-1 text-red-600">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span className="text-[10px]">{item.validationError}</span>
                          </div>
                        )}
                      </td>
                      <td className="p-2.5 font-mono">{item.itemCode || "Auto-generate"}</td>
                      <td className="p-2.5 font-medium">{item.name}</td>
                      <td className="p-2.5 text-muted-foreground">
                        {item.genericName || item.brand || "—"}
                      </td>
                      <td className="p-2.5">{item.category}</td>
                      <td className="p-2.5">{item.unit}</td>
                      <td className="p-2.5 text-right font-mono">{item.costPrice.toFixed(2)}</td>
                      <td className="p-2.5 text-right font-mono font-semibold">{item.price.toFixed(2)}</td>
                      <td className="p-2.5 text-right font-mono">{item.stock}</td>
                      <td className="p-2.5 text-center">
                        <div className="flex justify-center gap-1">
                          {item.requiresPrescription && (
                            <Badge variant="outline" className="text-[9px] px-1 border-amber-400 text-amber-600">
                              Rx
                            </Badge>
                          )}
                          {item.isControlled && (
                            <Badge variant="destructive" className="text-[9px] px-1">
                              Narcotic
                            </Badge>
                          )}
                          {!item.requiresPrescription && !item.isControlled && "—"}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
