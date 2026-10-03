"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Layers, 
  Plus, 
  Trash2, 
  Check, 
  Sliders, 
  Sparkles, 
  ArrowRight, 
  Tag, 
  Calendar, 
  Hash, 
  ToggleLeft, 
  Package, 
  ShieldCheck,
  RefreshCw,
  Info,
  Percent
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import type { CategorySetting, ItemAttributeDefinition } from "@/lib/types";

export default function CategoryBuilderPage() {
  const { toast } = useToast();
  const { hasPermission, role } = useAuth();
  const canEdit = role === 'super_admin' || hasPermission('platform_config', 'edit');

  const [categories, setCategories] = useState<CategorySetting[]>([]);
  const [attributes, setAttributes] = useState<ItemAttributeDefinition[]>([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [savingCategory, setSavingCategory] = useState<string | null>(null);

  // New Category Dialog State
  const [isAddCatOpen, setIsAddCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatBatch, setNewCatBatch] = useState(false);
  const [newCatSerial, setNewCatSerial] = useState(false);
  const [newCatVariants, setNewCatVariants] = useState(false);
  const [newCatMargin, setNewCatMargin] = useState("20");

  // New Attribute Dialog State
  const [isAddAttrOpen, setIsAddAttrOpen] = useState(false);
  const [newAttrName, setNewAttrName] = useState("");
  const [newAttrCode, setNewAttrCode] = useState("");
  const [newAttrType, setNewAttrType] = useState<"text" | "number" | "select" | "boolean" | "date">("select");
  const [newAttrOptions, setNewAttrOptions] = useState("");
  const [newAttrCategory, setNewAttrCategory] = useState("all");
  const [newAttrRequired, setNewAttrRequired] = useState(false);

  // Auto-slugify code when name changes
  const handleAttrNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setNewAttrName(val);
    if (!newAttrCode || newAttrCode === slugify(newAttrName)) {
      setNewAttrCode(slugify(val));
    }
  };

  const slugify = (text: string) => {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  };

  // Fetch initial data
  const loadData = async () => {
    try {
      setLoading(true);
      const [catRes, attrRes] = await Promise.all([
        fetch("/api/category-settings"),
        fetch("/api/items/attributes")
      ]);

      if (catRes.ok) {
        const catData = await catRes.json();
        setCategories(catData.data || []);
      }
      if (attrRes.ok) {
        const attrData = await attrRes.json();
        setAttributes(attrData.data || []);
      }
    } catch (err: any) {
      toast({
        title: "Error loading configuration",
        description: err.message || "Failed to load category and attribute data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Toggle Category Setting inline
  const handleToggleCategory = async (catName: string, field: "trackBatchExpiry" | "trackSerialNumber" | "hasVariants", value: boolean) => {
    try {
      setSavingCategory(catName);
      const current = categories.find(c => c.categoryName === catName);
      if (!current) return;

      const payload = {
        categoryName: catName,
        trackBatchExpiry: field === "trackBatchExpiry" ? value : current.trackBatchExpiry,
        trackSerialNumber: field === "trackSerialNumber" ? value : current.trackSerialNumber,
        hasVariants: field === "hasVariants" ? value : current.hasVariants,
      };

      const res = await fetch("/api/category-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error("Failed to update category setting");

      setCategories(prev => prev.map(c => c.categoryName === catName ? { ...c, [field]: value } : c));
      toast({
        title: "Setting Updated",
        description: `Updated ${field} for "${catName}".`
      });
    } catch (err: any) {
      toast({
        title: "Update failed",
        description: err.message,
        variant: "destructive"
      });
    } finally {
      setSavingCategory(null);
    }
  };

  // Update Category Margin
  const handleUpdateMargin = async (catName: string, margin: number) => {
    try {
      setSavingCategory(catName);
      const current = categories.find(c => c.categoryName === catName);
      if (!current) return;
      if (isNaN(margin) || margin < 0) return;

      const payload = {
        categoryName: catName,
        trackBatchExpiry: current.trackBatchExpiry,
        trackSerialNumber: current.trackSerialNumber,
        hasVariants: current.hasVariants,
        defaultMarginPercent: margin,
      };

      const res = await fetch("/api/category-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error("Failed to update category margin");

      setCategories(prev => prev.map(c => c.categoryName === catName ? { ...c, defaultMarginPercent: margin } : c));
      toast({
        title: "Margin Updated",
        description: `Set default margin for "${catName}" to ${margin}%.`
      });
    } catch (err: any) {
      toast({
        title: "Update failed",
        description: err.message,
        variant: "destructive"
      });
    } finally {
      setSavingCategory(null);
    }
  };

  // Create New Category
  const handleCreateCategory = async () => {
    if (!newCatName.trim()) {
      toast({ title: "Name required", description: "Please provide a category name", variant: "destructive" });
      return;
    }

    try {
      const res = await fetch("/api/category-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryName: newCatName.trim(),
          trackBatchExpiry: newCatBatch,
          trackSerialNumber: newCatSerial,
          hasVariants: newCatVariants,
          defaultMarginPercent: parseFloat(newCatMargin) || 20,
        })
      });

      if (!res.ok) throw new Error("Failed to create category");
      const data = await res.json();

      setCategories(prev => [...prev.filter(c => c.categoryName !== data.data.categoryName), data.data]);
      setIsAddCatOpen(false);
      setNewCatName("");
      setNewCatBatch(false);
      setNewCatSerial(false);
      setNewCatVariants(false);
      setNewCatMargin("20");

      toast({
        title: "Category Created",
        description: `Category "${data.data.categoryName}" is now active with ${data.data.defaultMarginPercent || 20}% margin.`
      });
    } catch (err: any) {
      toast({ title: "Error creating category", description: err.message, variant: "destructive" });
    }
  };

  // Create New Attribute Definition
  const handleCreateAttribute = async () => {
    if (!newAttrName.trim() || !newAttrCode.trim()) {
      toast({ title: "Validation Error", description: "Attribute Name and Code are required", variant: "destructive" });
      return;
    }

    try {
      const optionsArray = newAttrType === "select"
        ? newAttrOptions.split(",").map(s => s.trim()).filter(Boolean)
        : [];

      const res = await fetch("/api/items/attributes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newAttrName.trim(),
          code: newAttrCode.trim(),
          dataType: newAttrType,
          options: optionsArray,
          category: newAttrCategory === "all" ? null : newAttrCategory,
          isRequired: newAttrRequired
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to create attribute definition");
      }

      const created = (await res.json()).data;
      setAttributes(prev => [...prev, created]);
      setIsAddAttrOpen(false);
      setNewAttrName("");
      setNewAttrCode("");
      setNewAttrType("select");
      setNewAttrOptions("");
      setNewAttrCategory("all");
      setNewAttrRequired(false);

      toast({
        title: "Attribute Created",
        description: `Attribute "${created.name}" is now available for category forms.`
      });
    } catch (err: any) {
      toast({ title: "Creation Failed", description: err.message, variant: "destructive" });
    }
  };

  // Delete Attribute Definition
  const handleDeleteAttribute = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete attribute definition "${name}"?`)) return;

    try {
      const res = await fetch(`/api/items/attributes?id=${id}`, {
        method: "DELETE"
      });

      if (!res.ok) throw new Error("Failed to delete attribute");
      setAttributes(prev => prev.filter(a => a.id !== id));
      toast({ title: "Attribute Deleted", description: `"${name}" has been removed.` });
    } catch (err: any) {
      toast({ title: "Delete Failed", description: err.message, variant: "destructive" });
    }
  };

  const filteredAttributes = selectedCategoryFilter === "all"
    ? attributes
    : attributes.filter(a => !a.category || a.category.toLowerCase() === selectedCategoryFilter.toLowerCase());

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-extrabold tracking-tight">Category & Attribute Builder</h1>
            <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-mono text-xs">
              Multi-Vertical Core
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Configure vertical retail profiles (Pharmacy, Fashion, Hardware, General) and build dynamic EAV attribute schemas.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Link href="/items-setup">
            <Button size="sm" className="bg-primary text-primary-foreground shadow-sm">
              <Package className="h-4 w-4 mr-2" />
              Item Master Setup
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Role Restriction Banner if Read-Only */}
      {!canEdit && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            <strong>View-Only Mode ({role.toUpperCase()}):</strong> Category Profiles and Dynamic Attributes are managed centrally.
            Modifying business type categories, units, and custom schema requires Super Administrator permission.
          </span>
        </div>
      )}

      {/* Main Tabs */}
      <Tabs defaultValue="categories" className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="categories" className="flex items-center gap-2">
            <Sliders className="h-4 w-4" />
            Category Profiles ({categories.length})
          </TabsTrigger>
          <TabsTrigger value="attributes" className="flex items-center gap-2">
            <Tag className="h-4 w-4" />
            Dynamic Attributes ({attributes.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: CATEGORY PROFILES & TOGGLES */}
        <TabsContent value="categories" className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-semibold">Category Feature Profiles</h2>
              <p className="text-sm text-muted-foreground">
                Control which inventory behaviors are required or supported for each merchandise category.
              </p>
            </div>
            <Dialog open={isAddCatOpen} onOpenChange={setIsAddCatOpen}>
              <DialogTrigger asChild>
                <Button size="sm" disabled={!canEdit}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Category
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Category Profile</DialogTitle>
                  <DialogDescription>
                    Configure feature toggles for this retail vertical.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-3">
                  <div className="space-y-2">
                    <Label htmlFor="catName">Category Name</Label>
                    <Input 
                      id="catName" 
                      placeholder="e.g. Optical, Footwear, Electrical" 
                      value={newCatName} 
                      onChange={e => setNewCatName(e.target.value)} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="catMargin">Default Profit Margin (%)</Label>
                    <Input 
                      id="catMargin" 
                      type="number"
                      step="0.5"
                      placeholder="20" 
                      value={newCatMargin} 
                      onChange={e => setNewCatMargin(e.target.value)} 
                    />
                    <p className="text-xs text-muted-foreground">Used to suggest default selling prices from cost price</p>
                  </div>
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <Label className="text-sm font-medium">Batch & Expiry Tracking</Label>
                        <p className="text-xs text-muted-foreground">Requires batch number and expiration date for stock items</p>
                      </div>
                      <Switch checked={newCatBatch} onCheckedChange={setNewCatBatch} />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <Label className="text-sm font-medium">Serial Number Tracking</Label>
                        <p className="text-xs text-muted-foreground">Enables individual serialization (electronics, machinery)</p>
                      </div>
                      <Switch checked={newCatSerial} onCheckedChange={setNewCatSerial} />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <Label className="text-sm font-medium">Variant Matrix Support</Label>
                        <p className="text-xs text-muted-foreground">Enables parent/child variants (Size, Color, Dimension)</p>
                      </div>
                      <Switch checked={newCatVariants} onCheckedChange={setNewCatVariants} />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddCatOpen(false)}>Cancel</Button>
                  <Button onClick={handleCreateCategory}>Save Category</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {/* Category Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => {
              const isPharmacy = cat.trackBatchExpiry && !cat.hasVariants;
              const isApparel = cat.hasVariants && !cat.trackBatchExpiry;
              const isHardware = cat.trackSerialNumber;
              const isGeneral = !cat.trackBatchExpiry && !cat.hasVariants && !cat.trackSerialNumber;

              return (
                <Card key={cat.categoryName} className="border shadow-sm hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg font-bold">{cat.categoryName}</CardTitle>
                      {isPharmacy && <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">Pharmacy / Ayurvedic</Badge>}
                      {isApparel && <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20">Fashion / Cloth</Badge>}
                      {isHardware && <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20">Hardware / Serialized</Badge>}
                      {isGeneral && <Badge variant="outline" className="text-muted-foreground">General Retail</Badge>}
                    </div>
                    <CardDescription className="text-xs flex items-center justify-between mt-1">
                      <span>Controls form layout and validation rules.</span>
                      <Badge variant="secondary" className="font-mono text-[11px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                        +{cat.defaultMarginPercent ?? 20}% margin
                      </Badge>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-0">
                    <div className="divide-y rounded-md border text-sm">
                      <div className="flex items-center justify-between p-3">
                        <div className="flex items-center gap-2">
                          <Percent className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <span className="font-medium text-xs">Default Margin</span>
                            <p className="text-[10px] text-muted-foreground">Auto-suggests selling price</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="number"
                            step="0.5"
                            className="w-20 h-7 text-xs text-right font-mono"
                            defaultValue={cat.defaultMarginPercent ?? 20}
                            disabled={!canEdit || savingCategory === cat.categoryName}
                            onBlur={(e) => handleUpdateMargin(cat.categoryName, Number(e.target.value))}
                          />
                          <span className="text-xs text-muted-foreground">%</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between p-3">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium text-xs">Track Batch & Expiry</span>
                        </div>
                        <Switch 
                          checked={cat.trackBatchExpiry} 
                          disabled={!canEdit || savingCategory === cat.categoryName}
                          onCheckedChange={(val) => handleToggleCategory(cat.categoryName, "trackBatchExpiry", val)} 
                        />
                      </div>
                      <div className="flex items-center justify-between p-3">
                        <div className="flex items-center gap-2">
                          <Hash className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium text-xs">Serial Number Tracking</span>
                        </div>
                        <Switch 
                          checked={cat.trackSerialNumber} 
                          disabled={!canEdit || savingCategory === cat.categoryName}
                          onCheckedChange={(val) => handleToggleCategory(cat.categoryName, "trackSerialNumber", val)} 
                        />
                      </div>
                      <div className="flex items-center justify-between p-3">
                        <div className="flex items-center gap-2">
                          <Layers className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium text-xs">Variant Support</span>
                        </div>
                        <Switch 
                          checked={cat.hasVariants} 
                          disabled={!canEdit || savingCategory === cat.categoryName}
                          onCheckedChange={(val) => handleToggleCategory(cat.categoryName, "hasVariants", val)} 
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* TAB 2: DYNAMIC ATTRIBUTES BUILDER */}
        <TabsContent value="attributes" className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-lg font-semibold">Dynamic EAV Attribute Definitions</h2>
              <p className="text-sm text-muted-foreground">
                Define custom product specifications that render dynamically on item master forms per vertical.
              </p>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Select value={selectedCategoryFilter} onValueChange={setSelectedCategoryFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map(c => (
                    <SelectItem key={c.categoryName} value={c.categoryName}>{c.categoryName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Dialog open={isAddAttrOpen} onOpenChange={setIsAddAttrOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" disabled={!canEdit}>
                    <Plus className="h-4 w-4 mr-2" />
                    New Attribute
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Dynamic Attribute Definition</DialogTitle>
                    <DialogDescription>
                      This attribute will be dynamically rendered on item forms matching the selected category.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-2">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="attrName">Attribute Name</Label>
                        <Input 
                          id="attrName" 
                          placeholder="e.g. Size, Color, Prescription" 
                          value={newAttrName} 
                          onChange={handleAttrNameChange} 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="attrCode">Attribute Code</Label>
                        <Input 
                          id="attrCode" 
                          placeholder="e.g. apparel_size" 
                          value={newAttrCode} 
                          onChange={e => setNewAttrCode(e.target.value)} 
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label>Data Type</Label>
                        <Select value={newAttrType} onValueChange={(val: any) => setNewAttrType(val)}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="select">Select Dropdown</SelectItem>
                            <SelectItem value="text">Text</SelectItem>
                            <SelectItem value="number">Number</SelectItem>
                            <SelectItem value="boolean">Boolean (Toggle)</SelectItem>
                            <SelectItem value="date">Date</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Target Category</Label>
                        <Select value={newAttrCategory} onValueChange={setNewAttrCategory}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Global (All Categories)</SelectItem>
                            {categories.map(c => (
                              <SelectItem key={c.categoryName} value={c.categoryName}>{c.categoryName}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {newAttrType === "select" && (
                      <div className="space-y-2">
                        <Label htmlFor="attrOpts">Dropdown Options (Comma separated)</Label>
                        <Input 
                          id="attrOpts" 
                          placeholder="e.g. S, M, L, XL, XXL or Red, Blue, Black" 
                          value={newAttrOptions} 
                          onChange={e => setNewAttrOptions(e.target.value)} 
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <Label className="text-sm font-medium">Required Field</Label>
                        <p className="text-xs text-muted-foreground">Item cannot be saved without a value for this attribute</p>
                      </div>
                      <Switch checked={newAttrRequired} onCheckedChange={setNewAttrRequired} />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsAddAttrOpen(false)}>Cancel</Button>
                    <Button onClick={handleCreateAttribute}>Create Attribute</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Attributes Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Data Type</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Options / Validation</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAttributes.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                        No attribute definitions found. Click "New Attribute" to create your first dynamic attribute.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAttributes.map((attr) => (
                      <TableRow key={attr.id}>
                        <TableCell className="font-semibold">{attr.name}</TableCell>
                        <TableCell>
                          <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono text-muted-foreground">
                            {attr.code}
                          </code>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize text-xs">
                            {attr.dataType}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {attr.category ? (
                            <Badge variant="secondary">{attr.category}</Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">Global</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {attr.options && attr.options.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {attr.options.map((opt: string) => (
                                <span key={opt} className="text-xs bg-accent px-1.5 py-0.5 rounded">
                                  {opt}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              {attr.isRequired ? "Required" : "Optional"}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            disabled={!canEdit}
                            className="text-destructive hover:text-destructive hover:bg-destructive/10 disabled:opacity-30"
                            onClick={() => handleDeleteAttribute(attr.id, attr.name)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
