"use client";

import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  CheckCircle2, 
  Sparkles, 
  ShieldCheck, 
  AlertTriangle, 
  AlertOctagon,
  Trash2,
  Layers, 
  Pill, 
  Leaf, 
  Coffee, 
  ShoppingCart, 
  Wrench, 
  Laptop, 
  Package, 
  Tag, 
  Scale, 
  ArrowRight,
  Plus,
  RefreshCw,
  Lock,
  Check
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';

interface BusinessTypeInfo {
  id: string;
  name: string;
  displayName: string;
  description: string;
  icon: string;
  categories: Array<{
    categoryName: string;
    trackBatchExpiry: boolean;
    trackSerialNumber: boolean;
    hasVariants: boolean;
    defaultMarginPercent: number;
  }>;
  attributes: Array<{
    name: string;
    code: string;
    dataType: string;
    options?: string[];
  }>;
  units: Array<{
    unitName: string;
    unitType: string;
    description?: string;
  }>;
}

interface UnitItem {
  id: string;
  unitName: string;
  unitType?: string;
  description?: string;
  isActive: boolean;
}

export default function SetupWizardPage() {
  const { role, hasPermission } = useAuth();
  const { toast } = useToast();
  const canManagePlatform = role === 'super_admin' || hasPermission('platform_config', 'edit');

  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(false);
  const [activeTypeId, setActiveTypeId] = useState<string>('pharmacy');
  const [isConfigured, setIsConfigured] = useState<boolean>(true);
  const [companyName, setCompanyName] = useState<string>('ePharmacy');
  const [availableTemplates, setAvailableTemplates] = useState<Record<string, BusinessTypeInfo>>({});
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [selectedVerticalToSwitch, setSelectedVerticalToSwitch] = useState<BusinessTypeInfo | null>(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  // Factory Reset Dialog State
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmationInput, setResetConfirmationInput] = useState('');
  const [resetting, setResetting] = useState(false);

  // New Unit Form State
  const [newUnitName, setNewUnitName] = useState('');
  const [newUnitType, setNewUnitType] = useState('count');
  const [newUnitDesc, setNewUnitDesc] = useState('');
  const [addUnitLoading, setAddUnitLoading] = useState(false);

  const fetchPlatformData = async () => {
    try {
      setLoading(true);
      const [typeRes, unitRes, compRes] = await Promise.all([
        fetch('/api/platform/business-types'),
        fetch('/api/units'),
        fetch('/api/company'),
      ]);

      if (typeRes.ok) {
        const typeData = await typeRes.json();
        if (typeData.success) {
          setActiveTypeId(typeData.data.activeTypeId || 'pharmacy');
          setIsConfigured(typeData.data.isConfigured !== false);
          setAvailableTemplates(typeData.data.availableTemplates || {});
        }
      }

      if (unitRes.ok) {
        const unitData = await unitRes.json();
        if (unitData.success) {
          setUnits(unitData.data || []);
        }
      }

      if (compRes.ok) {
        const compData = await compRes.json();
        if (compData?.name) {
          setCompanyName(compData.name);
        }
      }
    } catch (err) {
      console.error('Failed to load platform data:', err);
      toast({ title: 'Error', description: 'Failed to load business vertical templates', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlatformData();
  }, []);

  const handleSwitchVertical = async () => {
    if (!selectedVerticalToSwitch) return;
    try {
      setSwitching(true);
      const res = await fetch('/api/platform/business-types', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-dev-role': role,
        },
        body: JSON.stringify({ typeId: selectedVerticalToSwitch.id }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to switch business type');
      }

      toast({ 
        title: 'Vertical Deployed', 
        description: data.message || `Vertical switched to ${selectedVerticalToSwitch.displayName}` 
      });
      setActiveTypeId(selectedVerticalToSwitch.id);
      setIsConfigured(true);
      setConfirmModalOpen(false);
      await fetchPlatformData();
    } catch (err: any) {
      console.error(err);
      toast({ 
        title: 'Deployment Error', 
        description: err.message || 'Error updating deployment vertical', 
        variant: 'destructive' 
      });
    } finally {
      setSwitching(false);
    }
  };

  const normalizedResetInput = resetConfirmationInput.trim().toLowerCase();
  const canSubmitReset =
    normalizedResetInput === (companyName || 'ePharmacy').trim().toLowerCase() ||
    normalizedResetInput === 'reset to factory defaults' ||
    normalizedResetInput === 'delete all catalog data';

  const handleFactoryReset = async () => {
    if (!canSubmitReset) return;
    try {
      setResetting(true);
      const res = await fetch('/api/admin/reset-data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-dev-role': role,
        },
        body: JSON.stringify({
          action: 'purge_catalog',
          confirmationPhrase: resetConfirmationInput.trim(),
          resetBusinessConfig: true,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to execute factory reset');
      }

      toast({
        title: 'Factory Reset Complete',
        description: 'All catalog items, transactions, and business configurations have been wiped. Deployment is now blank. Please choose a vertical below.',
      });
      setResetModalOpen(false);
      setResetConfirmationInput('');
      await fetchPlatformData();
    } catch (err: any) {
      console.error('Factory reset failed:', err);
      toast({
        title: 'Reset Failed',
        description: err.message || 'Error executing factory reset',
        variant: 'destructive',
      });
    } finally {
      setResetting(false);
    }
  };

  const handleCreateUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUnitName.trim()) return;

    try {
      setAddUnitLoading(true);
      const res = await fetch('/api/units', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unitName: newUnitName.trim(),
          unitType: newUnitType,
          description: newUnitDesc.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create unit');
      }

      toast({ title: 'Unit Created', description: `Unit "${newUnitName}" created successfully` });
      setNewUnitName('');
      setNewUnitDesc('');
      await fetchPlatformData();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to create unit', variant: 'destructive' });
    } finally {
      setAddUnitLoading(false);
    }
  };

  const getVerticalIcon = (iconName: string) => {
    switch (iconName) {
      case 'Pill': return <Pill className="h-6 w-6 text-emerald-500" />;
      case 'Leaf': return <Leaf className="h-6 w-6 text-green-600" />;
      case 'Coffee': return <Coffee className="h-6 w-6 text-amber-600" />;
      case 'ShoppingCart': return <ShoppingCart className="h-6 w-6 text-blue-500" />;
      case 'Wrench': return <Wrench className="h-6 w-6 text-orange-500" />;
      case 'Laptop': return <Laptop className="h-6 w-6 text-indigo-500" />;
      default: return <Building2 className="h-6 w-6 text-primary" />;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Deployment & Vertical Setup</h1>
            <Badge variant="outline" className="border-primary/40 text-primary bg-primary/5 text-xs font-semibold">
              <ShieldCheck className="h-3.5 w-3.5 mr-1" />
              Super Admin Level
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Configure the core business domain, category blueprints, dynamic EAV attributes, and master unit system.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {role === 'super_admin' && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => {
                setResetConfirmationInput('');
                setResetModalOpen(true);
              }}
              className="text-destructive hover:bg-destructive/10 border-destructive/30 hover:border-destructive text-xs font-semibold"
            >
              <AlertOctagon className="h-4 w-4 mr-1.5" />
              Reset to Factory Defaults
            </Button>
          )}

          <Button 
            variant="outline" 
            size="sm" 
            onClick={fetchPlatformData} 
            disabled={loading}
            className="self-start md:self-auto"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh Templates
          </Button>
        </div>
      </div>

      {/* Role Alert Banner if not super admin */}
      {!canManagePlatform && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
          <Lock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold">Super Admin Privileges Required for Blueprint Edits</h3>
            <p className="text-xs opacity-90 mt-1">
              You are signed in as <strong>{role}</strong>. System Admins and Storekeepers can operate within the configured catalog, but only Super Admins can alter business verticals, categories, custom fields, and unit masters.
            </p>
          </div>
        </div>
      )}

      {/* Active Deployment Summary Banner */}
      {!isConfigured ? (
        <div className="rounded-xl border-2 border-amber-500/40 bg-amber-500/10 p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6 animate-in fade-in duration-300">
          <div className="flex items-center gap-4">
            <div className="p-4 rounded-xl bg-amber-500/20 border border-amber-500/30">
              <Sparkles className="h-8 w-8 text-amber-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">Fresh Deployment</span>
                <Badge variant="destructive" className="text-[10px] px-2 py-0.5 font-bold">BLANK SLATE</Badge>
              </div>
              <h2 className="text-xl font-bold mt-1 text-amber-950 dark:text-amber-100">
                Action Required: Choose a Business Vertical
              </h2>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5 max-w-xl">
                This deployment has no active vertical configured. Select one of the 6 industry blueprints below to seed categories, dynamic fields, and standard units for your store.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border bg-gradient-to-br from-primary/10 via-card to-card p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
              {availableTemplates[activeTypeId] ? getVerticalIcon(availableTemplates[activeTypeId].icon) : <Building2 className="h-8 w-8 text-primary" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-primary uppercase tracking-wider">Current Active Deployment</span>
                <Badge className="bg-primary text-primary-foreground text-[10px] px-2 py-0.5 font-bold">LIVE</Badge>
              </div>
              <h2 className="text-xl font-bold mt-1">
                {availableTemplates[activeTypeId]?.displayName || activeTypeId.toUpperCase()}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5 max-w-xl">
                {availableTemplates[activeTypeId]?.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto justify-end border-t md:border-t-0 pt-3 md:pt-0">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-semibold">{availableTemplates[activeTypeId]?.categories?.length || 0} Categories</div>
              <div className="text-[11px] text-muted-foreground">{availableTemplates[activeTypeId]?.attributes?.length || 0} Dynamic Attributes</div>
            </div>
          </div>
        </div>
      )}

      {/* Main Tabs */}
      <Tabs defaultValue="verticals" className="w-full space-y-6">
        <TabsList className="grid grid-cols-2 max-w-md">
          <TabsTrigger value="verticals" className="flex items-center gap-2">
            <Layers className="h-4 w-4" />
            <span>Business Verticals ({Object.keys(availableTemplates).length})</span>
          </TabsTrigger>
          <TabsTrigger value="units" className="flex items-center gap-2">
            <Scale className="h-4 w-4" />
            <span>Unit Master ({units.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: BUSINESS VERTICALS */}
        <TabsContent value="verticals" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {Object.values(availableTemplates).map((tpl) => {
              const isActive = isConfigured && tpl.id === activeTypeId;

              return (
                <Card 
                  key={tpl.id} 
                  className={`flex flex-col justify-between transition-all duration-200 border-2 ${
                    isActive 
                      ? 'border-primary shadow-md bg-card ring-2 ring-primary/20' 
                      : 'border-border/60 hover:border-border shadow-sm'
                  }`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="p-3 rounded-lg bg-muted/60">
                        {getVerticalIcon(tpl.icon)}
                      </div>
                      {isActive ? (
                        <Badge className="bg-primary hover:bg-primary text-primary-foreground font-semibold text-xs flex items-center gap-1">
                          <Check className="h-3 w-3" />
                          ACTIVE
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs text-muted-foreground">
                          Ready to Deploy
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-lg font-bold pt-2">{tpl.displayName}</CardTitle>
                    <CardDescription className="text-xs min-h-[36px]">
                      {tpl.description}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4 text-xs pt-0">
                    {/* Categories Preview */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground uppercase">
                        <span>Seeded Categories</span>
                        <span>{tpl.categories.length}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {tpl.categories.map((c) => (
                          <Badge 
                            key={c.categoryName} 
                            variant="secondary" 
                            className="text-[11px] font-normal py-0.5 px-2 bg-muted flex items-center gap-1"
                          >
                            <span>{c.categoryName}</span>
                            {c.trackBatchExpiry && (
                              <span className="text-[9px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-1 rounded font-bold">EXP</span>
                            )}
                            {c.trackSerialNumber && (
                              <span className="text-[9px] bg-blue-500/20 text-blue-700 dark:text-blue-300 px-1 rounded font-bold">SN</span>
                            )}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Custom Attributes Preview */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground uppercase">
                        <span>Custom EAV Fields</span>
                        <span>{tpl.attributes.length}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {tpl.attributes.map((a) => (
                          <Badge key={a.code} variant="outline" className="text-[11px] font-mono py-0 text-muted-foreground">
                            {a.name}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Seed Units */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-muted-foreground uppercase">
                        Units of Measure
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {tpl.units.map(u => u.unitName).join(', ')}
                      </div>
                    </div>
                  </CardContent>

                  <CardFooter className="pt-3 border-t">
                    {isActive ? (
                      <Button variant="secondary" size="sm" className="w-full text-xs font-semibold cursor-default" disabled>
                        <CheckCircle2 className="h-4 w-4 mr-2 text-primary" />
                        Currently Active Blueprint
                      </Button>
                    ) : (
                      <Button 
                        variant="default" 
                        size="sm" 
                        className="w-full text-xs font-semibold"
                        disabled={!canManagePlatform}
                        onClick={() => {
                          setSelectedVerticalToSwitch(tpl);
                          setConfirmModalOpen(true);
                        }}
                      >
                        <Sparkles className="h-3.5 w-3.5 mr-2" />
                        Deploy This Vertical
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* TAB 2: UNIT MASTER */}
        <TabsContent value="units" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Create Unit Form */}
            <Card className="border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Plus className="h-4 w-4 text-primary" />
                  Add New Master Unit
                </CardTitle>
                <CardDescription className="text-xs">
                  Create custom packaging or count units available across item catalog & purchase orders.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateUnit} className="space-y-4 text-xs">
                  <div className="space-y-1.5">
                    <Label htmlFor="unitName">Unit Name / Symbol *</Label>
                    <Input 
                      id="unitName" 
                      placeholder="e.g. carton, pouch, roll, gallon" 
                      value={newUnitName}
                      onChange={(e) => setNewUnitName(e.target.value)}
                      disabled={!canManagePlatform || addUnitLoading}
                      required 
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="unitType">Unit Dimension / Type</Label>
                    <select
                      id="unitType"
                      value={newUnitType}
                      onChange={(e) => setNewUnitType(e.target.value)}
                      disabled={!canManagePlatform || addUnitLoading}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      <option value="count">Count / Quantity (piece, unit, pair)</option>
                      <option value="package">Packaging (box, strip, carton, sack)</option>
                      <option value="weight">Weight (kg, gm, lb)</option>
                      <option value="volume">Volume (liter, ml, gallon)</option>
                      <option value="length">Length / Area (meter, feet, roll)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="unitDesc">Description / Notes</Label>
                    <Input 
                      id="unitDesc" 
                      placeholder="e.g. Standard wholesale bundle" 
                      value={newUnitDesc}
                      onChange={(e) => setNewUnitDesc(e.target.value)}
                      disabled={!canManagePlatform || addUnitLoading}
                    />
                  </div>

                  <Button 
                    type="submit" 
                    size="sm" 
                    className="w-full text-xs font-semibold" 
                    disabled={!canManagePlatform || addUnitLoading || !newUnitName.trim()}
                  >
                    {addUnitLoading ? 'Creating...' : 'Create Master Unit'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Units List */}
            <Card className="lg:col-span-2 border shadow-sm">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold">Registered Units of Measure</CardTitle>
                  <CardDescription className="text-xs">
                    Standardized units populated in item master setup, purchase order entry, and conversion rules.
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="text-xs font-mono">
                  {units.length} Units
                </Badge>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y max-h-[500px] overflow-y-auto">
                  {units.map((u) => (
                    <div key={u.id} className="p-3.5 flex items-center justify-between hover:bg-muted/30 transition-colors">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm capitalize">{u.unitName}</span>
                          <Badge variant="outline" className="text-[10px] uppercase font-mono px-1.5 py-0">
                            {u.unitType || 'count'}
                          </Badge>
                          {u.isActive ? (
                            <Badge variant="secondary" className="text-[10px] text-emerald-700 bg-emerald-500/10 dark:text-emerald-300">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] text-muted-foreground">
                              Inactive
                            </Badge>
                          )}
                        </div>
                        {u.description && (
                          <p className="text-xs text-muted-foreground">{u.description}</p>
                        )}
                      </div>
                    </div>
                  ))}
                  {units.length === 0 && (
                    <div className="p-8 text-center text-xs text-muted-foreground">
                      No units registered yet. Deploy a vertical or add units manually.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Confirmation Dialog for Switching Vertical */}
      <Dialog open={confirmModalOpen} onOpenChange={setConfirmModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="p-3 rounded-full bg-primary/10 text-primary w-fit mb-2">
              <AlertTriangle className="h-6 w-6 text-amber-500" />
            </div>
            <DialogTitle>Deploy {selectedVerticalToSwitch?.displayName}?</DialogTitle>
            <DialogDescription className="text-xs pt-1 space-y-2">
              <p>
                You are about to switch the deployment business vertical to <strong>{selectedVerticalToSwitch?.displayName}</strong>.
              </p>
              <p className="bg-muted p-2 rounded text-[11px] text-muted-foreground">
                <strong>What happens:</strong> New categories ({selectedVerticalToSwitch?.categories.map(c => c.categoryName).join(', ')}), custom EAV attributes, and units will be seeded. All existing item master rows, batches, and transactions remain safe and intact.
              </p>
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setConfirmModalOpen(false)} disabled={switching}>
              Cancel
            </Button>
            <Button 
              variant="default" 
              size="sm" 
              onClick={handleSwitchVertical} 
              disabled={switching}
              className="font-semibold"
            >
              {switching ? 'Deploying Vertical...' : 'Confirm & Deploy'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Factory Reset Confirmation Dialog (Super Admin only) */}
      <Dialog open={resetModalOpen} onOpenChange={setResetModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="p-3 rounded-full bg-destructive/10 text-destructive w-fit mb-2">
              <AlertOctagon className="h-6 w-6 text-destructive" />
            </div>
            <DialogTitle className="text-destructive font-bold text-lg">Reset to Factory Defaults</DialogTitle>
            <DialogDescription className="text-xs pt-1 space-y-3">
              <p className="font-semibold text-foreground">
                DANGER: This action is permanent and completely irreversible.
              </p>
              <p>
                You are about to wipe all deployment data and return the system to an unconfigured blank slate ready for a fresh vertical deployment.
              </p>

              {/* Breakdown Table */}
              <div className="grid grid-cols-2 gap-3 text-[11px] p-3 rounded-lg border bg-muted/40">
                <div className="space-y-1">
                  <span className="font-bold text-destructive uppercase tracking-wider flex items-center gap-1">
                    <Trash2 className="h-3 w-3" /> Will Be Deleted:
                  </span>
                  <ul className="list-disc list-inside space-y-0.5 text-muted-foreground">
                    <li>All items in catalog</li>
                    <li>Inventory batches & serials</li>
                    <li>Sales & purchase orders</li>
                    <li>Quotations & GRNs</li>
                    <li>Requisitions & journal entries</li>
                    <li>Customer & supplier balances</li>
                    <li>Categories & dynamic fields</li>
                    <li>Numbering sequences (restart at 1)</li>
                  </ul>
                </div>
                <div className="space-y-1">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                    <Check className="h-3 w-3" /> Will Be Preserved:
                  </span>
                  <ul className="list-disc list-inside space-y-0.5 text-muted-foreground">
                    <li>Company Info ({companyName})</li>
                    <li>Chart of accounts</li>
                    <li>Base unit master definitions</li>
                    <li>Vertical blueprints</li>
                    <li>User accounts & roles</li>
                    <li>Audit trail logs</li>
                  </ul>
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <Label htmlFor="resetConfirmation" className="text-xs font-semibold">
                  Type <span className="font-mono text-destructive underline">{companyName}</span> or <span className="font-mono text-destructive underline">reset to factory defaults</span> to confirm:
                </Label>
                <Input 
                  id="resetConfirmation" 
                  placeholder={companyName} 
                  value={resetConfirmationInput}
                  onChange={(e) => setResetConfirmationInput(e.target.value)}
                  disabled={resetting}
                  className="text-xs font-mono"
                  autoComplete="off"
                />
              </div>
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setResetModalOpen(false)} 
              disabled={resetting}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              size="sm" 
              onClick={handleFactoryReset} 
              disabled={resetting || !canSubmitReset}
              className="font-semibold gap-1.5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {resetting ? 'Resetting Deployment...' : 'Wipe & Reset to Factory Defaults'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
