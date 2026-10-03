"use client";

import React, { useState, useEffect } from 'react';
import { 
  Hash, 
  RotateCcw, 
  Building2, 
  Check, 
  ShieldCheck, 
  ShieldAlert, 
  Edit3, 
  Info, 
  Save, 
  FileText, 
  ShoppingCart, 
  Truck, 
  PackageCheck, 
  ListChecks,
  AlertCircle,
  Eye,
  Sliders
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import type { DocumentNumberingConfig, DocumentType } from '@/lib/document-numbering-types';
import { formatDocumentNumber } from '@/lib/document-numbering-types';

const DOC_TYPE_META: Record<DocumentType, { label: string; icon: React.ReactNode; description: string }> = {
  INVOICE: {
    label: 'Sales Invoice',
    icon: <ShoppingCart className="h-5 w-5 text-blue-600" />,
    description: 'Point-of-Sale checkout bills and commercial sales invoices.'
  },
  QUOTATION: {
    label: 'Sales Quotation',
    icon: <FileText className="h-5 w-5 text-indigo-600" />,
    description: 'Customer price estimates and formal sales quotations.'
  },
  PURCHASE_ORDER: {
    label: 'Purchase Order (PO)',
    icon: <Truck className="h-5 w-5 text-emerald-600" />,
    description: 'Procurement orders issued to pharmaceutical suppliers.'
  },
  GRN: {
    label: 'Goods Received Note (GRN)',
    icon: <PackageCheck className="h-5 w-5 text-amber-600" />,
    description: 'Warehouse inbound intake and shipment verification receipts.'
  },
  PURCHASE_REQUISITION: {
    label: 'Purchase Requisition',
    icon: <ListChecks className="h-5 w-5 text-purple-600" />,
    description: 'Internal department purchase requests awaiting procurement approval.'
  },
  PURCHASE_RETURN: {
    label: 'Purchase Return (Debit Note)',
    icon: <RotateCcw className="h-5 w-5 text-rose-600" />,
    description: 'Outbound return bills issued to suppliers for goods returned or debited.'
  },
  SALES_RETURN: {
    label: 'Sales Return (Credit Note)',
    icon: <RotateCcw className="h-5 w-5 text-orange-600" />,
    description: 'Customer return receipts and cash refund / credit note vouchers.'
  }
};

export default function DocumentNumberingPage() {
  const { toast } = useToast();
  const { hasPermission, role } = useAuth();
  const canEdit = hasPermission('settings', 'edit') || role === 'admin';

  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([
    { id: 'main', name: 'Main Branch / Head Office' }
  ]);
  const [selectedBranch, setSelectedBranch] = useState<string>('main');
  const [configs, setConfigs] = useState<DocumentNumberingConfig[]>([]);

  // Editing state
  const [editingConfig, setEditingConfig] = useState<DocumentNumberingConfig | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [formPrefix, setFormPrefix] = useState('');
  const [formStartingNumber, setFormStartingNumber] = useState<number>(1);
  const [formPaddingDigits, setFormPaddingDigits] = useState<number>(4);
  const [formResetOnFY, setFormResetOnFY] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);

  // Load locations and numbering configs
  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        // Fetch branches
        const locRes = await fetch('/api/locations').catch(() => null);
        if (locRes?.ok) {
          const locs = await locRes.json();
          if (Array.isArray(locs) && locs.length > 0) {
            setBranches([
              { id: 'main', name: 'Main Branch / Head Office' },
              ...locs.map((l: any) => ({ id: String(l.id), name: l.name }))
            ]);
          }
        }
        await loadConfigs(selectedBranch);
      } catch (err) {
        console.error('Failed to initialize document numbering:', err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const loadConfigs = async (branchId: string) => {
    try {
      const res = await fetch(`/api/document-numbering?branchId=${branchId}`);
      if (res.ok) {
        const d = await res.json();
        setConfigs(d.data || []);
      }
    } catch (err) {
      console.error('Error loading configs:', err);
    }
  };

  const handleBranchChange = async (branchId: string) => {
    setSelectedBranch(branchId);
    setLoading(true);
    await loadConfigs(branchId);
    setLoading(false);
  };

  const openEditModal = (config: DocumentNumberingConfig) => {
    setEditingConfig(config);
    setFormPrefix(config.prefix);
    setFormStartingNumber(config.startingNumber);
    setFormPaddingDigits(config.paddingDigits);
    setFormResetOnFY(config.resetOnFiscalYear);
    setIsEditDialogOpen(true);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingConfig) return;

    try {
      setSaving(true);
      const res = await fetch('/api/document-numbering', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingConfig.id,
          prefix: formPrefix.trim().toUpperCase(),
          startingNumber: Number(formStartingNumber),
          paddingDigits: Number(formPaddingDigits),
          resetOnFiscalYear: formResetOnFY
        })
      });

      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to update numbering configuration');

      toast({
        title: 'Numbering Updated',
        description: `Settings for ${DOC_TYPE_META[editingConfig.documentType]?.label || editingConfig.documentType} have been saved.`
      });

      setIsEditDialogOpen(false);
      await loadConfigs(selectedBranch);
    } catch (err: any) {
      toast({
        title: 'Save Failed',
        description: err.message,
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleManualSequenceReset = async (config: DocumentNumberingConfig) => {
    try {
      const res = await fetch('/api/document-numbering', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: config.id,
          currentNumber: 0 // Resets counter so next generated number starts at startingNumber
        })
      });

      if (!res.ok) throw new Error('Failed to reset counter');

      toast({
        title: 'Counter Reset',
        description: `${DOC_TYPE_META[config.documentType]?.label} counter has been reset to start at #${config.startingNumber}. Existing documents remain unchanged.`
      });

      await loadConfigs(selectedBranch);
    } catch (err: any) {
      toast({
        title: 'Reset Failed',
        description: err.message,
        variant: 'destructive'
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-muted/40 p-5 rounded-xl border">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Hash className="h-5 w-5 text-primary" />
            Document Numbering & Sequence Control
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Configure standardized document prefixes, sequence starting numbers, and fiscal year auto-reset behavior.
          </p>
        </div>

        {/* Branch Selector */}
        <div className="flex items-center gap-3 min-w-[260px]">
          <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
          <div className="flex-1">
            <Label className="text-xs text-muted-foreground block mb-1">Active Branch</Label>
            <Select value={selectedBranch} onValueChange={handleBranchChange}>
              <SelectTrigger className="h-9 bg-background">
                <SelectValue placeholder="Select branch" />
              </SelectTrigger>
              <SelectContent>
                {branches.map(b => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Safety Notice Banner */}
      <div className="flex items-start gap-3 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg text-blue-900 dark:text-blue-200 text-sm">
        <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Counter-Level Reset Guarantee:</span> When &quot;Reset on new fiscal year&quot; is enabled, sequence counters reset back to the starting number upon fiscal year change. Existing invoices, POs, and records are **never modified or deleted**.
        </div>
      </div>

      {/* Configuration Grid */}
      <div className="grid grid-cols-1 gap-4">
        {configs.map(cfg => {
          const meta = DOC_TYPE_META[cfg.documentType] || {
            label: cfg.documentType,
            icon: <Hash className="h-5 w-5 text-muted-foreground" />,
            description: ''
          };

          const nextSeq = cfg.currentNumber < cfg.startingNumber 
            ? cfg.startingNumber 
            : cfg.currentNumber + 1;

          const previewStr = formatDocumentNumber(cfg.prefix, nextSeq, cfg.paddingDigits);

          return (
            <Card key={cfg.id} className="border transition-all hover:border-primary/40 shadow-xs">
              <CardContent className="p-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  {/* Left: Document Info */}
                  <div className="flex items-start gap-3.5 max-w-md">
                    <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center shrink-0 mt-0.5">
                      {meta.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-base">{meta.label}</h3>
                        <Badge variant="outline" className="text-xs font-mono">
                          {cfg.documentType}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {meta.description}
                      </p>
                    </div>
                  </div>

                  {/* Middle: Sequence Parameters & Next Code Preview */}
                  <div className="flex flex-wrap items-center gap-4 sm:gap-6 bg-muted/20 p-3 rounded-lg border border-border/50">
                    <div>
                      <span className="text-[11px] text-muted-foreground block uppercase font-mono">Prefix</span>
                      <span className="font-mono font-bold text-sm text-primary">{cfg.prefix}</span>
                    </div>

                    <div className="h-7 w-px bg-border/60" />

                    <div>
                      <span className="text-[11px] text-muted-foreground block uppercase font-mono">Start #</span>
                      <span className="font-mono font-medium text-sm">{cfg.startingNumber}</span>
                    </div>

                    <div className="h-7 w-px bg-border/60" />

                    <div>
                      <span className="text-[11px] text-muted-foreground block uppercase font-mono">Padding</span>
                      <span className="font-mono font-medium text-sm">{cfg.paddingDigits} Digits</span>
                    </div>

                    <div className="h-7 w-px bg-border/60" />

                    <div>
                      <span className="text-[11px] text-muted-foreground block uppercase font-mono">FY Reset</span>
                      {cfg.resetOnFiscalYear ? (
                        <Badge variant="secondary" className="text-[11px] bg-emerald-500/10 text-emerald-700 border-emerald-500/20 font-medium">
                          Reset on FY
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[11px] text-muted-foreground font-medium">
                          Continuous
                        </Badge>
                      )}
                    </div>

                    <div className="h-7 w-px bg-border/60" />

                    {/* Live Preview of Next Code */}
                    <div className="pl-1">
                      <span className="text-[11px] text-muted-foreground block uppercase font-mono">Next Sequence Code</span>
                      <Badge className="font-mono text-xs px-2.5 py-0.5 bg-primary/15 text-primary border-primary/30">
                        {previewStr}
                      </Badge>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-2 self-end lg:self-center">
                    {canEdit && (
                      <>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => openEditModal(cfg)}
                          className="h-8 gap-1.5 text-xs"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Configure</span>
                        </Button>

                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 gap-1 text-xs text-muted-foreground hover:text-amber-700 hover:bg-amber-50"
                              title="Reset counter back to starting number"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Reset</span>
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Reset {meta.label} Counter?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will reset the sequence counter for <strong>{meta.label}</strong> on <strong>{branches.find(b => b.id === selectedBranch)?.name}</strong> back to start at <strong>#{cfg.startingNumber}</strong>.
                                <br /><br />
                                <strong>Important:</strong> No existing sales, POs, or transaction data will be deleted or altered.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction 
                                onClick={() => handleManualSequenceReset(cfg)}
                                className="bg-amber-600 hover:bg-amber-700"
                              >
                                Confirm Counter Reset
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Edit Configuration Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <form onSubmit={handleSaveConfig}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sliders className="h-5 w-5 text-primary" />
                Configure Document Numbering
              </DialogTitle>
              <DialogDescription>
                Customize prefix and sequence rules for {editingConfig ? DOC_TYPE_META[editingConfig.documentType]?.label : ''}.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Prefix */}
              <div className="space-y-1.5">
                <Label htmlFor="prefix">Prefix String</Label>
                <Input
                  id="prefix"
                  value={formPrefix}
                  onChange={(e) => setFormPrefix(e.target.value.toUpperCase())}
                  placeholder="e.g. INV, PO, QT"
                  className="font-mono uppercase"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  The alphanumeric prefix preceding the sequential counter (e.g. <code>INV</code> yields <code>INV-00001</code>).
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Starting Number */}
                <div className="space-y-1.5">
                  <Label htmlFor="startNum">Starting Number</Label>
                  <Input
                    id="startNum"
                    type="number"
                    min="1"
                    value={formStartingNumber}
                    onChange={(e) => setFormStartingNumber(parseInt(e.target.value) || 1)}
                    required
                  />
                </div>

                {/* Padding Length */}
                <div className="space-y-1.5">
                  <Label htmlFor="padding">Padding Digits</Label>
                  <Input
                    id="padding"
                    type="number"
                    min="1"
                    max="10"
                    value={formPaddingDigits}
                    onChange={(e) => setFormPaddingDigits(parseInt(e.target.value) || 4)}
                    required
                  />
                </div>
              </div>

              {/* Reset on Fiscal Year Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-lg border bg-muted/20">
                <div className="space-y-0.5">
                  <Label htmlFor="resetFY" className="font-semibold cursor-pointer">
                    Reset on New Fiscal Year
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    When enabled, sequence resets to starting number when a new fiscal year is activated.
                  </p>
                </div>
                <Switch
                  id="resetFY"
                  checked={formResetOnFY}
                  onCheckedChange={setFormResetOnFY}
                />
              </div>

              {/* Dynamic Live Preview Box */}
              <div className="p-3.5 rounded-lg bg-primary/5 border border-primary/20 flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Eye className="h-4 w-4 text-primary" />
                  Live Sequence Preview:
                </span>
                <span className="font-mono text-sm font-bold text-primary">
                  {formatDocumentNumber(formPrefix || 'DOC', formStartingNumber, formPaddingDigits)}
                </span>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Configuration'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
