"use client";

import React, { useState, useEffect } from 'react';
import { 
  Receipt, 
  Percent, 
  Check, 
  ShieldCheck, 
  Plus, 
  Trash2, 
  Tag, 
  Info,
  Sliders,
  DollarSign
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import type { TaxConfiguration } from '@/lib/types';

export default function TaxSettingsPage() {
  const { toast } = useToast();
  const { hasPermission, role } = useAuth();
  const canEdit = hasPermission('settings', 'edit');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Global Tax/VAT settings
  const [isVatRegistered, setIsVatRegistered] = useState(true);
  const [pricesInclusive, setPricesInclusive] = useState(true);
  const [defaultRate, setDefaultRate] = useState<number>(13);
  const [taxNumber, setTaxNumber] = useState<string>('102938475');

  // Tax rates and categories lists
  const [rates, setRates] = useState<TaxConfiguration[]>([]);
  const [categories, setCategories] = useState<any[]>([]);

  // Add Rate Dialog
  const [isAddRateOpen, setIsAddRateOpen] = useState(false);
  const [newRateName, setNewRateName] = useState('');
  const [newRatePercent, setNewRatePercent] = useState<number>(13);
  const [newRateType, setNewRateType] = useState('VAT');

  const loadTaxData = async () => {
    try {
      setLoading(true);
      const [configRes, ratesRes] = await Promise.all([
        fetch('/api/tax/configuration'),
        fetch('/api/tax/configurations'),
      ]);

      if (configRes.ok) {
        const configData = await configRes.json();
        const d = configData.data;
        if (d) {
          setIsVatRegistered(d.isVatRegistered);
          setPricesInclusive(d.pricesInclusive);
          setDefaultRate(d.defaultRate);
          setTaxNumber(d.taxNumber || '');
          setCategories(d.categories || []);
        }
      }

      if (ratesRes.ok) {
        const ratesData = await ratesRes.json();
        setRates(Array.isArray(ratesData) ? ratesData : []);
      }
    } catch (err: any) {
      console.error('Error loading tax configuration:', err);
      toast({
        title: 'Error loading tax settings',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTaxData();
  }, []);

  const handleSaveGlobalConfig = async () => {
    if (!canEdit) return;

    try {
      setSaving(true);
      const res = await fetch('/api/tax/configuration', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isVatRegistered,
          pricesInclusive,
          defaultRate,
          taxNumber,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save tax configuration');
      }

      toast({
        title: 'Tax Configuration Saved',
        description: 'VAT registration and pricing display preferences have been updated.',
      });
    } catch (err: any) {
      toast({
        title: 'Save Failed',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRate = async () => {
    if (!newRateName.trim()) {
      toast({ title: 'Name required', description: 'Enter tax rate slab name', variant: 'destructive' });
      return;
    }

    try {
      const res = await fetch('/api/tax/configurations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newRateName.trim(),
          rate: newRatePercent,
          type: newRateType,
          isActive: true,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create tax rate');
      }

      const created = await res.json();
      setRates(prev => [...prev, created]);
      setIsAddRateOpen(false);
      setNewRateName('');
      setNewRatePercent(13);

      toast({
        title: 'Tax Rate Created',
        description: `Rate "${created.name}" (${created.rate}%) has been added.`,
      });
    } catch (err: any) {
      toast({ title: 'Creation Failed', description: err.message, variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
          <Receipt className="h-5 w-5 text-primary" />
          <span>Tax & VAT Configuration</span>
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Configure statutory VAT/PAN registration, tax-inclusive pricing, and vertical merchandise tax slabs.
        </p>
      </div>

      {!canEdit && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            <strong>View-Only Mode ({role.toUpperCase()}):</strong> Tax slabs and VAT registration settings require Administrator permission to modify.
          </span>
        </div>
      )}

      {/* CARD 1: GLOBAL REGISTRATION & PRICING PREFERENCES */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-3 border-b bg-muted/20">
          <CardTitle className="text-base">Statutory VAT & Pricing Mode</CardTitle>
          <CardDescription className="text-xs">
            Controls whether sales transactions calculate VAT and how prices are displayed across the POS and Catalog.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* VAT Registered Toggle */}
            <div className="p-3.5 rounded-lg border flex items-center justify-between bg-background">
              <div className="space-y-0.5">
                <Label className="text-sm font-semibold">VAT Registered Business</Label>
                <p className="text-xs text-muted-foreground">
                  {isVatRegistered ? "Store issues tax invoices with VAT breakdown" : "Exempt / Small Retailer (Non-VAT)"}
                </p>
              </div>
              <Switch 
                checked={isVatRegistered} 
                disabled={!canEdit}
                onCheckedChange={setIsVatRegistered} 
              />
            </div>

            {/* Prices Inclusive / Exclusive Toggle */}
            <div className="p-3.5 rounded-lg border flex items-center justify-between bg-background">
              <div className="space-y-0.5">
                <Label className="text-sm font-semibold">Tax-Inclusive Retail Pricing</Label>
                <p className="text-xs text-muted-foreground">
                  {pricesInclusive ? "Display price already includes VAT" : "VAT is added on top at POS checkout"}
                </p>
              </div>
              <Switch 
                checked={pricesInclusive} 
                disabled={!canEdit}
                onCheckedChange={setPricesInclusive} 
              />
            </div>

            {/* Default VAT Rate */}
            <div className="space-y-1.5">
              <Label htmlFor="defaultRate" className="text-xs font-semibold">Default Standard VAT Rate (%)</Label>
              <div className="relative">
                <Input 
                  id="defaultRate"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  disabled={!canEdit || !isVatRegistered}
                  value={defaultRate}
                  onChange={(e) => setDefaultRate(parseFloat(e.target.value) || 0)}
                  className="pr-8"
                />
                <Percent className="h-4 w-4 absolute right-2.5 top-2.5 text-muted-foreground" />
              </div>
              <p className="text-[11px] text-muted-foreground">Standard rate applied to items without custom tax slabs</p>
            </div>

            {/* Tax / PAN Number */}
            <div className="space-y-1.5">
              <Label htmlFor="taxNumber" className="text-xs font-semibold">Tax / PAN Identification Number</Label>
              <Input 
                id="taxNumber"
                disabled={!canEdit}
                value={taxNumber}
                onChange={(e) => setTaxNumber(e.target.value)}
                placeholder="e.g. 102938475"
              />
              <p className="text-[11px] text-muted-foreground">Synced with company official legal profile</p>
            </div>
          </div>

          {canEdit && (
            <div className="flex justify-end pt-2">
              <Button size="sm" onClick={handleSaveGlobalConfig} disabled={saving} className="bg-primary text-primary-foreground">
                <Check className="h-4 w-4 mr-2" />
                {saving ? "Saving..." : "Save Tax Configuration"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* CARD 2: TAX RATE SLABS */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-3 border-b bg-muted/20 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">Tax Rate Slabs</CardTitle>
            <CardDescription className="text-xs">
              Configured rate percentages available for merchandise categories.
            </CardDescription>
          </div>
          <Dialog open={isAddRateOpen} onOpenChange={setIsAddRateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" disabled={!canEdit}>
                <Plus className="h-4 w-4 mr-2" />
                Add Rate Slab
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Tax Rate Slab</DialogTitle>
                <DialogDescription>Define a custom tax percentage.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-3">
                <div className="space-y-1.5">
                  <Label>Slab Name *</Label>
                  <Input 
                    placeholder="e.g. Standard VAT (13%), Reduced (5%), Luxury (28%)" 
                    value={newRateName} 
                    onChange={e => setNewRateName(e.target.value)} 
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Tax Percentage (%) *</Label>
                    <Input 
                      type="number" 
                      min="0" 
                      step="0.01" 
                      value={newRatePercent} 
                      onChange={e => setNewRatePercent(parseFloat(e.target.value) || 0)} 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Tax Type</Label>
                    <Input 
                      value={newRateType} 
                      onChange={e => setNewRateType(e.target.value)} 
                      placeholder="VAT / GST / Sales Tax" 
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddRateOpen(false)}>Cancel</Button>
                <Button onClick={handleCreateRate}>Create Slab</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Slab Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Rate (%)</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground text-xs">
                    No custom tax slabs defined yet. Default standard rate applies.
                  </TableCell>
                </TableRow>
              ) : (
                rates.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-semibold text-xs">{r.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">{r.type}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold text-xs">
                      {Number(r.rate).toFixed(1)}%
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-emerald-500/10 text-emerald-700 text-[10px]">
                        Active
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
