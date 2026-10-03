"use client";

import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  AlertTriangle, 
  CalendarClock, 
  Save, 
  CheckCircle2, 
  Info, 
  ShieldAlert,
  Boxes,
  Layers,
  ArrowDownNarrowWide
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { AlertSettings } from '@/lib/alert-types';

export default function AlertsSettingsPage() {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('settings', 'edit');
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasExpiryCategories, setHasExpiryCategories] = useState(true);
  const [settings, setSettings] = useState<AlertSettings>({
    id: 'default',
    globalLowStockThreshold: 10,
    expiryAlertLeadDays: 30,
  });

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/alerts');
      if (res.ok) {
        const data = await res.json();
        if (data.settings) {
          setSettings(data.settings);
        }
        setHasExpiryCategories(Boolean(data.hasExpiryTrackedCategories));
      } else {
        throw new Error('Failed to fetch alert settings');
      }
    } catch (e: any) {
      toast({
        title: 'Error',
        description: e.message || 'Failed to load alert settings',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async () => {
    if (!canEdit) {
      toast({
        title: 'Forbidden',
        description: 'You lack permission to edit settings.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSaving(true);
      const res = await fetch('/api/alerts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          globalLowStockThreshold: settings.globalLowStockThreshold,
          expiryAlertLeadDays: settings.expiryAlertLeadDays,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save alert settings');
      }

      const d = await res.json();
      setSettings(d.settings);

      toast({
        title: 'Settings Saved',
        description: 'Global threshold defaults and alert rules updated successfully.',
      });
    } catch (e: any) {
      toast({
        title: 'Save Failed',
        description: e.message || 'Could not update alert settings',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Bell className="h-6 w-6 text-primary" />
            <h2 className="text-2xl font-bold tracking-tight">Alerts &amp; Thresholds</h2>
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
              Automated Warnings
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Configure system-wide inventory shortage triggers and medication shelf-life alert windows.
          </p>
        </div>
        {canEdit && (
          <Button 
            onClick={handleSave} 
            disabled={saving || loading}
            className="flex items-center gap-2"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left / Main Configuration Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Low-Stock Threshold */}
          <Card className="border shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-md bg-amber-500/10 text-amber-600">
                  <ArrowDownNarrowWide className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold">Global Low-Stock Threshold</CardTitle>
                  <CardDescription className="text-xs">
                    Universal minimum stock level applied when individual items don&apos;t specify their own.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="global-threshold" className="text-sm font-semibold">
                  Default Low-Stock Quantity (Units)
                </Label>
                <div className="flex items-center gap-3">
                  <Input
                    id="global-threshold"
                    type="number"
                    min="0"
                    step="1"
                    className="max-w-[200px] font-mono text-base font-bold"
                    value={settings.globalLowStockThreshold}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        globalLowStockThreshold: Math.max(0, parseInt(e.target.value) || 0),
                      })
                    }
                    disabled={!canEdit || loading}
                  />
                  <span className="text-sm text-muted-foreground">Units in Stock</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  When available on-hand stock drops below this number, the item triggers a reorder warning.
                </p>
              </div>

              {/* Quick Presets */}
              {canEdit && (
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs text-muted-foreground font-medium">Quick Presets:</span>
                  {[5, 10, 20, 50].map((val) => (
                    <Button
                      key={val}
                      type="button"
                      variant="outline"
                      size="sm"
                      className={`h-7 px-2.5 text-xs ${
                        settings.globalLowStockThreshold === val
                          ? 'border-primary bg-primary/10 text-primary font-bold'
                          : ''
                      }`}
                      onClick={() => setSettings({ ...settings, globalLowStockThreshold: val })}
                    >
                      {val} Units
                    </Button>
                  ))}
                </div>
              )}

              {/* Informational Callout */}
              <div className="rounded-lg border bg-muted/40 p-3.5 flex items-start gap-3 text-xs text-muted-foreground">
                <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div className="space-y-1 leading-relaxed">
                  <span className="font-semibold text-foreground">Hierarchy / Fallback Mechanism:</span>
                  <p>
                    Items with an explicit <strong>Minimum Stock Level</strong> configured in the Product Master will always honor their individual threshold. Items where min-stock is unconfigured or zero automatically fall back to this global value across inventory analysis, reorder lists, and POS alerts.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Expiry Alert Lead Window (Category-Gated) */}
          {hasExpiryCategories ? (
            <Card className="border shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-md bg-rose-500/10 text-rose-600">
                    <CalendarClock className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold">Expiry Alert Lead Window</CardTitle>
                    <CardDescription className="text-xs">
                      Number of days before batch expiration to flag products as &quot;Expiring Soon&quot;.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="expiry-days" className="text-sm font-semibold">
                    Alert Lead Time (Days Before Expiry)
                  </Label>
                  <div className="flex items-center gap-3">
                    <Input
                      id="expiry-days"
                      type="number"
                      min="1"
                      step="1"
                      className="max-w-[200px] font-mono text-base font-bold"
                      value={settings.expiryAlertLeadDays}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          expiryAlertLeadDays: Math.max(1, parseInt(e.target.value) || 1),
                        })
                      }
                      disabled={!canEdit || loading}
                    />
                    <span className="text-sm text-muted-foreground">Days Prior to Expiry Date</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Batches expiring within this window will appear on the Expiry Management dashboard and trigger pharmacist alerts.
                  </p>
                </div>

                {/* Quick Presets */}
                {canEdit && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-xs text-muted-foreground font-medium">Common Windows:</span>
                    {[15, 30, 60, 90, 180].map((days) => (
                      <Button
                        key={days}
                        type="button"
                        variant="outline"
                        size="sm"
                        className={`h-7 px-2.5 text-xs ${
                          settings.expiryAlertLeadDays === days
                            ? 'border-primary bg-primary/10 text-primary font-bold'
                            : ''
                        }`}
                        onClick={() => setSettings({ ...settings, expiryAlertLeadDays: days })}
                      >
                        {days} Days
                      </Button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* Right / Information & Policy Column */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="border bg-gradient-to-b from-muted/20 to-muted/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-primary" />
                <span>Audit &amp; Enforcement</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-muted-foreground leading-relaxed">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>All modifications to alert thresholds are permanently logged to the system audit trail.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Dynamic report integration ensures reports calculate shortages dynamically without hardcoded constants.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {hasExpiryCategories
                    ? 'Expiry tracking active for pharmacy / batch-enabled categories.'
                    : 'Expiry tracking control hidden: no categories currently track batch expiry.'}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
