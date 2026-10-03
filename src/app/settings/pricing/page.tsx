"use client";

import React, { useState, useEffect } from 'react';
import { 
  Tag, 
  Percent, 
  Plus, 
  Edit, 
  Trash2, 
  Check, 
  AlertCircle, 
  Calendar, 
  ArrowRight,
  Calculator,
  ShieldAlert,
  Sparkles,
  Layers,
  Search
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { PricingTier, Promotion, EffectivePriceBreakdown } from '@/lib/pricing-types';
import { Customer, Medicine } from '@/lib/types';

export default function PricingSettingsPage() {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('settings', 'edit');
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState('tiers');
  const [loading, setLoading] = useState(true);
  const [tiers, setTiers] = useState<PricingTier[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [items, setItems] = useState<Medicine[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  // Tier Dialog state
  const [isTierDialogOpen, setIsTierDialogOpen] = useState(false);
  const [editingTier, setEditingTier] = useState<PricingTier | null>(null);
  const [tierForm, setTierForm] = useState({
    name: '',
    code: '',
    description: '',
    discountPercentage: 0,
    isDefault: false
  });

  // Promotion Dialog state
  const [isPromoDialogOpen, setIsPromoDialogOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<Promotion | null>(null);
  const [promoForm, setPromoForm] = useState({
    name: '',
    code: '',
    scope: 'GLOBAL' as 'GLOBAL' | 'CATEGORY' | 'ITEM',
    itemId: '',
    categoryId: '',
    discountType: 'PERCENTAGE' as 'PERCENTAGE' | 'FIXED_AMOUNT',
    discountValue: 10,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    isActive: true
  });

  // Calculator state
  const [calcCustomer, setCalcCustomer] = useState<string>('none');
  const [calcTier, setCalcTier] = useState<string>('');
  const [calcItem, setCalcItem] = useState<string>('');
  const [calcDate, setCalcDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [calcResult, setCalcResult] = useState<EffectivePriceBreakdown | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [tierRes, promoRes, itemRes, custRes] = await Promise.all([
        fetch('/api/pricing/tiers'),
        fetch('/api/pricing/promotions'),
        fetch('/api/medicines'),
        fetch('/api/customers')
      ]);

      if (tierRes.ok) {
        const d = await tierRes.json();
        setTiers(d.data || []);
      }
      if (promoRes.ok) {
        const d = await promoRes.json();
        setPromotions(d.data || []);
      }
      if (itemRes.ok) {
        const d = await itemRes.json();
        setItems(d || []);
      }
      if (custRes.ok) {
        const d = await custRes.json();
        setCustomers(d || []);
      }
    } catch (e) {
      console.error(e);
      toast({
        title: 'Error',
        description: 'Failed to load pricing data',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Sync calcTier when calcCustomer changes
  useEffect(() => {
    if (calcCustomer && calcCustomer !== 'none') {
      const cust = customers.find(c => c.id === calcCustomer);
      if (cust && cust.pricingTierId) {
        setCalcTier(cust.pricingTierId);
      } else {
        const defaultTier = tiers.find(t => t.isDefault);
        if (defaultTier) setCalcTier(defaultTier.id);
      }
    }
  }, [calcCustomer, customers, tiers]);

  // Handle Save Tier
  const handleSaveTier = async () => {
    if (!tierForm.name || !tierForm.code) {
      toast({ title: 'Validation Error', description: 'Tier name and code are required', variant: 'destructive' });
      return;
    }

    try {
      const payload = {
        name: tierForm.name,
        code: tierForm.code.toUpperCase(),
        description: tierForm.description,
        discountPercentage: Number(tierForm.discountPercentage),
        discountType: 'PERCENTAGE',
        isDefault: tierForm.isDefault
      };

      const url = editingTier 
        ? `/api/pricing/tiers?id=${editingTier.id}` 
        : '/api/pricing/tiers';
      const method = editingTier ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save tier');
      }

      toast({
        title: 'Success',
        description: `Pricing tier ${editingTier ? 'updated' : 'created'} successfully`
      });

      setIsTierDialogOpen(false);
      setEditingTier(null);
      loadAll();
    } catch (e: any) {
      toast({ title: 'Error', description: e.message, variant: 'destructive' });
    }
  };

  // Handle Delete Tier
  const handleDeleteTier = async (tier: PricingTier) => {
    if (tier.isDefault) {
      toast({ title: 'Forbidden', description: 'Cannot delete the default pricing tier', variant: 'destructive' });
      return;
    }
    if (!confirm(`Are you sure you want to delete tier "${tier.name}"?`)) return;

    try {
      const res = await fetch(`/api/pricing/tiers?id=${tier.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to delete tier');
      }
      toast({ title: 'Deleted', description: `Tier ${tier.name} removed.` });
      loadAll();
    } catch (e: any) {
      toast({ title: 'Error', description: e.message, variant: 'destructive' });
    }
  };

  // Handle Save Promo
  const handleSavePromo = async () => {
    if (!promoForm.name) {
      toast({ title: 'Validation Error', description: 'Promotion name is required', variant: 'destructive' });
      return;
    }

    try {
      const payload = {
        name: promoForm.name,
        code: promoForm.code ? promoForm.code.toUpperCase() : null,
        scope: promoForm.scope,
        itemId: promoForm.scope === 'ITEM' ? promoForm.itemId : null,
        categoryId: promoForm.scope === 'CATEGORY' ? promoForm.categoryId : null,
        discountType: promoForm.discountType,
        discountValue: Number(promoForm.discountValue),
        startDate: promoForm.startDate,
        endDate: promoForm.endDate,
        isActive: promoForm.isActive
      };

      const url = editingPromo 
        ? `/api/pricing/promotions?id=${editingPromo.id}` 
        : '/api/pricing/promotions';
      const method = editingPromo ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save promotion');
      }

      toast({
        title: 'Success',
        description: `Promotion ${editingPromo ? 'updated' : 'created'} successfully`
      });

      setIsPromoDialogOpen(false);
      setEditingPromo(null);
      loadAll();
    } catch (e: any) {
      toast({ title: 'Error', description: e.message, variant: 'destructive' });
    }
  };

  // Handle Delete Promo
  const handleDeletePromo = async (promo: Promotion) => {
    if (!confirm(`Are you sure you want to delete promotion "${promo.name}"?`)) return;

    try {
      const res = await fetch(`/api/pricing/promotions?id=${promo.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to delete promotion');
      }
      toast({ title: 'Deleted', description: `Promotion ${promo.name} removed.` });
      loadAll();
    } catch (e: any) {
      toast({ title: 'Error', description: e.message, variant: 'destructive' });
    }
  };

  // Run Calculator Simulation
  const handleCalculate = async () => {
    if (!calcItem) {
      toast({ title: 'Select Item', description: 'Please select an item to calculate price for', variant: 'destructive' });
      return;
    }

    try {
      setCalcLoading(true);
      const res = await fetch('/api/pricing/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: calcItem,
          customerId: calcCustomer !== 'none' ? calcCustomer : undefined,
          tierId: calcTier || undefined,
          transactionDate: calcDate
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Calculation failed');
      }

      const d = await res.json();
      setCalcResult(d.breakdown);
    } catch (e: any) {
      toast({ title: 'Calculation Failed', description: e.message, variant: 'destructive' });
    } finally {
      setCalcLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Tag className="h-6 w-6 text-primary" />
            <h2 className="text-2xl font-bold tracking-tight">Pricing & Discount Tiers</h2>
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
              Precedence Enforced
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Manage customer tier markdowns (Retail, Wholesale, Dealer), date-bound campaigns, and simulate exact pricing hierarchy.
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-3 max-w-md">
          <TabsTrigger value="tiers" className="flex items-center gap-1.5">
            <Tag className="h-4 w-4" />
            <span>Pricing Tiers</span>
          </TabsTrigger>
          <TabsTrigger value="promotions" className="flex items-center gap-1.5">
            <Percent className="h-4 w-4" />
            <span>Promotions</span>
          </TabsTrigger>
          <TabsTrigger value="calculator" className="flex items-center gap-1.5">
            <Calculator className="h-4 w-4" />
            <span>Simulator</span>
          </TabsTrigger>
        </TabsList>

        {/* ================= TAB 1: PRICING TIERS ================= */}
        <TabsContent value="tiers" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base font-bold">Configured Pricing Tiers</CardTitle>
                <CardDescription className="text-xs">
                  Customer-assigned tiers that automatically markdown or markup the item base selling price.
                </CardDescription>
              </div>
              {canEdit && (
                <Button 
                  size="sm" 
                  onClick={() => {
                    setEditingTier(null);
                    setTierForm({
                      name: '',
                      code: '',
                      description: '',
                      discountPercentage: 0,
                      isDefault: false
                    });
                    setIsTierDialogOpen(true);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Tier</span>
                </Button>
              )}
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tier Code</TableHead>
                    <TableHead>Tier Name</TableHead>
                    <TableHead>Discount / Adjustment</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tiers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                        {loading ? 'Loading pricing tiers...' : 'No pricing tiers configured.'}
                      </TableCell>
                    </TableRow>
                  ) : (
                    tiers.map((tier) => (
                      <TableRow key={tier.id}>
                        <TableCell className="font-mono font-bold text-xs">{tier.code}</TableCell>
                        <TableCell className="font-semibold">{tier.name}</TableCell>
                        <TableCell>
                          {tier.discountPercentage > 0 ? (
                            <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-700">
                              {tier.discountPercentage}% Discount
                            </Badge>
                          ) : tier.discountPercentage < 0 ? (
                            <Badge variant="secondary" className="bg-amber-500/10 text-amber-700">
                              {Math.abs(tier.discountPercentage)}% Markup
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">Base Price (0%)</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{tier.description || '—'}</TableCell>
                        <TableCell>
                          {tier.isDefault ? (
                            <Badge className="bg-primary/20 text-primary hover:bg-primary/30 border-none text-xs">
                              Default Tier
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs text-muted-foreground">
                              Custom
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {canEdit && (
                              <>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => {
                                    setEditingTier(tier);
                                    setTierForm({
                                      name: tier.name,
                                      code: tier.code,
                                      description: tier.description || '',
                                      discountPercentage: tier.discountPercentage,
                                      isDefault: tier.isDefault
                                    });
                                    setIsTierDialogOpen(true);
                                  }}
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </Button>
                                {!tier.isDefault && (
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="text-destructive hover:bg-destructive/10"
                                    onClick={() => handleDeleteTier(tier)}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================= TAB 2: PROMOTIONS ================= */}
        <TabsContent value="promotions" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base font-bold">Promotions & Campaigns</CardTitle>
                <CardDescription className="text-xs">
                  Active promotions always take precedence over customer tiers and item overrides.
                </CardDescription>
              </div>
              {canEdit && (
                <Button 
                  size="sm" 
                  onClick={() => {
                    setEditingPromo(null);
                    setPromoForm({
                      name: '',
                      code: '',
                      scope: 'GLOBAL',
                      itemId: '',
                      categoryId: '',
                      discountType: 'PERCENTAGE',
                      discountValue: 10,
                      startDate: new Date().toISOString().split('T')[0],
                      endDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
                      isActive: true
                    });
                    setIsPromoDialogOpen(true);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Promotion</span>
                </Button>
              )}
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Campaign Name</TableHead>
                    <TableHead>Promo Code</TableHead>
                    <TableHead>Scope</TableHead>
                    <TableHead>Discount</TableHead>
                    <TableHead>Validity Window</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {promotions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                        {loading ? 'Loading promotions...' : 'No promotions created yet.'}
                      </TableCell>
                    </TableRow>
                  ) : (
                    promotions.map((promo) => {
                      const today = new Date().toISOString().split('T')[0];
                      const isExpired = promo.endDate && promo.endDate < today;
                      const isScheduled = promo.startDate && promo.startDate > today;
                      const isCurrent = promo.isActive && !isExpired && !isScheduled;

                      return (
                        <TableRow key={promo.id}>
                          <TableCell className="font-semibold">{promo.name}</TableCell>
                          <TableCell className="font-mono text-xs">{promo.code || '—'}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">
                              {promo.scope}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-bold text-xs">
                            {promo.discountType === 'PERCENTAGE' 
                              ? `${promo.discountValue}% OFF` 
                              : `Rs ${promo.discountValue} OFF`}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {promo.startDate || 'Anytime'} to {promo.endDate || 'Ongoing'}
                          </TableCell>
                          <TableCell>
                            {isCurrent ? (
                              <Badge className="bg-emerald-500/20 text-emerald-700 hover:bg-emerald-500/30 border-none text-xs">
                                Active Now
                              </Badge>
                            ) : isScheduled ? (
                              <Badge variant="secondary" className="text-xs">Scheduled</Badge>
                            ) : isExpired ? (
                              <Badge variant="destructive" className="text-xs">Expired</Badge>
                            ) : (
                              <Badge variant="outline" className="text-xs text-muted-foreground">Disabled</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              {canEdit && (
                                <>
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    onClick={() => {
                                      setEditingPromo(promo);
                                      setPromoForm({
                                        name: promo.name,
                                        code: promo.code || '',
                                        scope: promo.scope,
                                        itemId: promo.itemId || '',
                                        categoryId: promo.categoryId || '',
                                        discountType: promo.discountType,
                                        discountValue: promo.discountValue,
                                        startDate: promo.startDate ? promo.startDate.split('T')[0] : '',
                                        endDate: promo.endDate ? promo.endDate.split('T')[0] : '',
                                        isActive: promo.isActive
                                      });
                                      setIsPromoDialogOpen(true);
                                    }}
                                  >
                                    <Edit className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="text-destructive hover:bg-destructive/10"
                                    onClick={() => handleDeletePromo(promo)}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================= TAB 3: PRECEDENCE SIMULATOR ================= */}
        <TabsContent value="calculator" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Form Controls */}
            <Card className="lg:col-span-6">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Calculator className="h-4 w-4 text-primary" />
                  <span>Interactive Price Engine Simulator</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  Select customer, item, and date to inspect which pricing layer wins based on the strict hierarchy.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold">1. Select Customer (Assigns Default Tier)</Label>
                  <Select value={calcCustomer} onValueChange={setCalcCustomer}>
                    <SelectTrigger>
                      <SelectValue placeholder="Walk-in / No Customer (Default)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Walk-in / Direct Sale (No Customer)</SelectItem>
                      {customers.map(c => {
                        const tier = tiers.find(t => t.id === c.pricingTierId);
                        return (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name} {tier ? `— [${tier.name}]` : ''}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold">2. Pricing Tier Applied</Label>
                  <Select value={calcTier} onValueChange={setCalcTier}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose Tier..." />
                    </SelectTrigger>
                    <SelectContent>
                      {tiers.map(t => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name} ({t.discountPercentage > 0 ? `${t.discountPercentage}% off` : `${t.discountPercentage}%`}) {t.isDefault ? '(Default)' : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold">3. Select Product / Item</Label>
                  <Select value={calcItem} onValueChange={setCalcItem}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an item..." />
                    </SelectTrigger>
                    <SelectContent>
                      {items.map(it => (
                        <SelectItem key={it.id} value={it.id}>
                          {it.name} — Base Rs {it.price} ({it.category})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold">4. Transaction Date</Label>
                  <Input 
                    type="date" 
                    value={calcDate} 
                    onChange={e => setCalcDate(e.target.value)} 
                  />
                </div>
              </CardContent>
              <CardFooter className="pt-2 border-t">
                <Button 
                  onClick={handleCalculate} 
                  disabled={calcLoading || !calcItem}
                  className="w-full flex items-center justify-center gap-2"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{calcLoading ? 'Evaluating Hierarchy...' : 'Simulate Effective Price'}</span>
                </Button>
              </CardFooter>
            </Card>

            {/* Right Column: Precedence Breakdown */}
            <Card className="lg:col-span-6 bg-muted/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Layers className="h-4 w-4 text-emerald-600" />
                  <span>Precedence Hierarchy Breakdown</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  Verified priority order: Active Promotion &gt; Item Tier Override &gt; Tier Discount &gt; Base Price.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {calcResult ? (
                  <div className="space-y-4">
                    {/* Final Price Box */}
                    <div className="p-4 rounded-xl bg-background border shadow-sm flex items-center justify-between">
                      <div>
                        <div className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
                          Final Effective Price
                        </div>
                        <div className="text-3xl font-black text-primary mt-1">
                          Rs {calcResult.effectivePrice.toFixed(2)}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          Base Price: <span className="line-through">Rs {calcResult.basePrice.toFixed(2)}</span>
                          {calcResult.savings > 0 && (
                            <span className="text-emerald-600 font-semibold ml-1.5">
                              (Save Rs {calcResult.savings.toFixed(2)} — {((calcResult.savings / calcResult.basePrice) * 100).toFixed(1)}% off)
                            </span>
                          )}
                        </div>
                      </div>
                      <Badge className="px-3 py-1 text-xs font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-700 border-none">
                        Layer: {calcResult.appliedRule}
                      </Badge>
                    </div>

                    {/* Precedence Checklist */}
                    <div className="space-y-2 border rounded-lg p-3 bg-background/50">
                      <div className="text-xs font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                        Hierarchy Evaluation Stages
                      </div>

                      {/* Stage 1: Active Promotion */}
                      <div className={`flex items-start gap-2.5 p-2 rounded text-xs ${
                        calcResult.appliedRule === 'PROMOTION' 
                          ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-900 font-semibold' 
                          : 'text-muted-foreground'
                      }`}>
                        <div className={`mt-0.5 h-4 w-4 rounded-full flex items-center justify-center text-[10px] ${
                          calcResult.appliedRule === 'PROMOTION' ? 'bg-emerald-600 text-white' : 'bg-muted text-muted-foreground'
                        }`}>
                          1
                        </div>
                        <div className="flex-1">
                          <div className="font-bold">Active Promotion Check</div>
                          <div>
                            {calcResult.appliedRule === 'PROMOTION'
                              ? `Applied: ${calcResult.ruleDescription}`
                              : 'No matching date-bound active promotion for this item/category.'}
                          </div>
                        </div>
                      </div>

                      {/* Stage 2: Item Tier Price Override */}
                      <div className={`flex items-start gap-2.5 p-2 rounded text-xs ${
                        calcResult.appliedRule === 'ITEM_TIER_OVERRIDE' 
                          ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-900 font-semibold' 
                          : 'text-muted-foreground'
                      }`}>
                        <div className={`mt-0.5 h-4 w-4 rounded-full flex items-center justify-center text-[10px] ${
                          calcResult.appliedRule === 'ITEM_TIER_OVERRIDE' ? 'bg-emerald-600 text-white' : 'bg-muted text-muted-foreground'
                        }`}>
                          2
                        </div>
                        <div className="flex-1">
                          <div className="font-bold">Item-Specific Tier Price Override</div>
                          <div>
                            {calcResult.appliedRule === 'ITEM_TIER_OVERRIDE'
                              ? `Applied: ${calcResult.ruleDescription}`
                              : 'No specific price override found for this item in this tier.'}
                          </div>
                        </div>
                      </div>

                      {/* Stage 3: Tier Markdown/Markup */}
                      <div className={`flex items-start gap-2.5 p-2 rounded text-xs ${
                        calcResult.appliedRule === 'TIER_DISCOUNT' 
                          ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-900 font-semibold' 
                          : 'text-muted-foreground'
                      }`}>
                        <div className={`mt-0.5 h-4 w-4 rounded-full flex items-center justify-center text-[10px] ${
                          calcResult.appliedRule === 'TIER_DISCOUNT' ? 'bg-emerald-600 text-white' : 'bg-muted text-muted-foreground'
                        }`}>
                          3
                        </div>
                        <div className="flex-1">
                          <div className="font-bold">Customer Pricing Tier Percentage</div>
                          <div>
                            {calcResult.appliedRule === 'TIER_DISCOUNT'
                              ? `Applied: ${calcResult.ruleDescription}`
                              : 'Tier adjustment bypassed by higher-priority promo/override or tier has 0% adjustment.'}
                          </div>
                        </div>
                      </div>

                      {/* Stage 4: Base Price */}
                      <div className={`flex items-start gap-2.5 p-2 rounded text-xs ${
                        calcResult.appliedRule === 'BASE_PRICE' 
                          ? 'bg-blue-500/10 border border-blue-500/30 text-blue-900 font-semibold' 
                          : 'text-muted-foreground'
                      }`}>
                        <div className={`mt-0.5 h-4 w-4 rounded-full flex items-center justify-center text-[10px] ${
                          calcResult.appliedRule === 'BASE_PRICE' ? 'bg-blue-600 text-white' : 'bg-muted text-muted-foreground'
                        }`}>
                          4
                        </div>
                        <div className="flex-1">
                          <div className="font-bold">Standard Catalog Base Selling Price</div>
                          <div>
                            {calcResult.appliedRule === 'BASE_PRICE'
                              ? `Applied: ${calcResult.ruleDescription}`
                              : 'Subsumed by higher pricing tier rules above.'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                    <Calculator className="h-10 w-10 text-muted-foreground/40 mb-3" />
                    <p className="text-sm font-medium">Select parameters and click &quot;Simulate Effective Price&quot;</p>
                    <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                      The breakdown will show you step-by-step how each pricing rule is evaluated.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* ================= TIER MODAL ================= */}
      <Dialog open={isTierDialogOpen} onOpenChange={setIsTierDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTier ? 'Edit Pricing Tier' : 'Add New Pricing Tier'}</DialogTitle>
            <DialogDescription>
              Define customer pricing tier code, name, and percentage adjustment.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="tier-name">Tier Name *</Label>
                <Input 
                  id="tier-name" 
                  placeholder="e.g. Wholesale" 
                  value={tierForm.name} 
                  onChange={e => setTierForm({...tierForm, name: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tier-code">Code *</Label>
                <Input 
                  id="tier-code" 
                  placeholder="e.g. WHOLESALE" 
                  value={tierForm.code} 
                  onChange={e => setTierForm({...tierForm, code: e.target.value})} 
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tier-discount">Discount Percentage (%)</Label>
              <div className="flex items-center gap-2">
                <Input 
                  id="tier-discount" 
                  type="number" 
                  step="0.1" 
                  placeholder="e.g. 10 for 10% off, -5 for 5% markup" 
                  value={tierForm.discountPercentage} 
                  onChange={e => setTierForm({...tierForm, discountPercentage: parseFloat(e.target.value) || 0})} 
                />
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {tierForm.discountPercentage > 0 ? 'markdown' : tierForm.discountPercentage < 0 ? 'markup' : 'base'}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Positive number = discount (% off base price). Negative number = markup.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tier-desc">Description</Label>
              <Textarea 
                id="tier-desc" 
                placeholder="Optional description of who qualifies for this tier..." 
                value={tierForm.description} 
                onChange={e => setTierForm({...tierForm, description: e.target.value})} 
              />
            </div>

            <div className="flex items-center justify-between border rounded-lg p-3">
              <div>
                <Label className="text-sm font-semibold">Default Tier</Label>
                <p className="text-xs text-muted-foreground">Assign automatically to new walk-in / regular customers.</p>
              </div>
              <Switch 
                checked={tierForm.isDefault} 
                onCheckedChange={checked => setTierForm({...tierForm, isDefault: checked})} 
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsTierDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveTier}>Save Tier</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= PROMOTION MODAL ================= */}
      <Dialog open={isPromoDialogOpen} onOpenChange={setIsPromoDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingPromo ? 'Edit Promotion' : 'Create New Promotion'}</DialogTitle>
            <DialogDescription>
              Configure promotional campaign dates and discount value.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="promo-name">Campaign Name *</Label>
                <Input 
                  id="promo-name" 
                  placeholder="e.g. Monsoon Health Sale" 
                  value={promoForm.name} 
                  onChange={e => setPromoForm({...promoForm, name: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="promo-code">Promo Code</Label>
                <Input 
                  id="promo-code" 
                  placeholder="e.g. MONSOON20" 
                  value={promoForm.code} 
                  onChange={e => setPromoForm({...promoForm, code: e.target.value})} 
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Scope</Label>
                <Select 
                  value={promoForm.scope} 
                  onValueChange={(val: any) => setPromoForm({...promoForm, scope: val})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GLOBAL">Global (Storewide)</SelectItem>
                    <SelectItem value="CATEGORY">Category Scoped</SelectItem>
                    <SelectItem value="ITEM">Single Item Scoped</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {promoForm.scope === 'ITEM' && (
                <div className="space-y-2">
                  <Label>Select Item</Label>
                  <Select 
                    value={promoForm.itemId} 
                    onValueChange={val => setPromoForm({...promoForm, itemId: val})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pick item..." />
                    </SelectTrigger>
                    <SelectContent>
                      {items.map(it => (
                        <SelectItem key={it.id} value={it.id}>{it.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Discount Type</Label>
                <Select 
                  value={promoForm.discountType} 
                  onValueChange={(val: any) => setPromoForm({...promoForm, discountType: val})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                    <SelectItem value="FIXED_AMOUNT">Fixed Amount (Rs)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Discount Value</Label>
                <Input 
                  type="number" 
                  value={promoForm.discountValue} 
                  onChange={e => setPromoForm({...promoForm, discountValue: parseFloat(e.target.value) || 0})} 
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input 
                  type="date" 
                  value={promoForm.startDate} 
                  onChange={e => setPromoForm({...promoForm, startDate: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input 
                  type="date" 
                  value={promoForm.endDate} 
                  onChange={e => setPromoForm({...promoForm, endDate: e.target.value})} 
                />
              </div>
            </div>

            <div className="flex items-center justify-between border rounded-lg p-3">
              <div>
                <Label className="text-sm font-semibold">Active Status</Label>
                <p className="text-xs text-muted-foreground">Toggle promotion enablement on or off.</p>
              </div>
              <Switch 
                checked={promoForm.isActive} 
                onCheckedChange={checked => setPromoForm({...promoForm, isActive: checked})} 
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPromoDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSavePromo}>Save Promotion</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
