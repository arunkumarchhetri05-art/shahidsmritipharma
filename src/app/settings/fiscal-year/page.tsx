"use client";

import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Lock, 
  Unlock, 
  Plus, 
  ArrowRight, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  RotateCcw, 
  RefreshCw, 
  Loader2, 
  FileSpreadsheet, 
  History, 
  Building2, 
  Clock, 
  HelpCircle,
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import type { FiscalYear } from '@/lib/db/fiscal-years';

export default function FiscalYearSettingsPage() {
  const { hasPermission, role } = useAuth();
  const { toast } = useToast();

  const isAdmin = role === 'admin';
  const canEdit = hasPermission('settings', 'edit') || isAdmin;

  const [fiscalYears, setFiscalYears] = useState<FiscalYear[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isCloseOpen, setIsCloseOpen] = useState(false);
  const [isReopenOpen, setIsReopenOpen] = useState(false);
  const [isCarryForwardOpen, setIsCarryForwardOpen] = useState(false);

  // Target item for actions
  const [selectedFY, setSelectedFY] = useState<FiscalYear | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formIsCurrent, setFormIsCurrent] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [targetFYId, setTargetFYId] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchFiscalYears = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/fiscal-years');
      if (!res.ok) throw new Error('Failed to fetch fiscal years');
      const data = await res.json();
      if (data.success) {
        setFiscalYears(data.data);
      }
    } catch (err: any) {
      toast({
        title: 'Error loading fiscal years',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiscalYears();
  }, []);

  const currentFY = fiscalYears.find((fy) => fy.isCurrent);

  const handleCreateFY = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formStartDate || !formEndDate) {
      toast({
        title: 'Validation Error',
        description: 'Name, Start Date, and End Date are all required',
        variant: 'destructive',
      });
      return;
    }

    try {
      setActionLoading(true);
      const res = await fetch('/api/fiscal-years', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formName,
          startDate: formStartDate,
          endDate: formEndDate,
          isCurrent: formIsCurrent,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create fiscal year');
      }

      toast({
        title: 'Fiscal Year Created',
        description: `Fiscal year "${formName}" created successfully.`,
      });
      setIsAddOpen(false);
      setFormName('');
      setFormStartDate('');
      setFormEndDate('');
      setFormIsCurrent(false);
      await fetchFiscalYears();
    } catch (err: any) {
      toast({
        title: 'Creation Failed',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSetCurrent = async (fy: FiscalYear) => {
    try {
      setActionLoading(true);
      const res = await fetch('/api/fiscal-years', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: fy.id, isCurrent: true }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to set active year');

      toast({
        title: 'Active Fiscal Year Updated',
        description: `"${fy.name}" is now set as the active accounting period.`,
      });
      await fetchFiscalYears();
    } catch (err: any) {
      toast({
        title: 'Update Failed',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleClosePeriod = async () => {
    if (!selectedFY) return;
    try {
      setActionLoading(true);
      const res = await fetch(`/api/fiscal-years/${selectedFY.id}/close`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to close fiscal period');
      }

      toast({
        title: 'Period Closed & Locked',
        description: `Fiscal period "${selectedFY.name}" has been sealed. Backdated transactions into this period are now prohibited.`,
      });
      setIsCloseOpen(false);
      setSelectedFY(null);
      await fetchFiscalYears();
    } catch (err: any) {
      toast({
        title: 'Close Period Failed',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReopenPeriod = async () => {
    if (!selectedFY) return;
    if (!reopenReason || reopenReason.trim().length < 5) {
      toast({
        title: 'Reason Required',
        description: 'Please provide a detailed reason (at least 5 characters) for reopening a sealed period.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setActionLoading(true);
      const res = await fetch(`/api/fiscal-years/${selectedFY.id}/reopen`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reopenReason }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to reopen fiscal period');
      }

      toast({
        title: 'Period Reopened',
        description: `Fiscal period "${selectedFY.name}" is now unlocked. This action was logged to the system audit trail.`,
      });
      setIsReopenOpen(false);
      setReopenReason('');
      setSelectedFY(null);
      await fetchFiscalYears();
    } catch (err: any) {
      toast({
        title: 'Reopen Failed',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCarryForward = async () => {
    if (!selectedFY || !targetFYId) return;
    try {
      setActionLoading(true);
      const res = await fetch(`/api/fiscal-years/${selectedFY.id}/carry-forward`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toFiscalYearId: targetFYId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to carry forward opening balances');
      }

      toast({
        title: 'Opening Balances Carried Forward',
        description: `Successfully carried forward ${data.data.entriesCount} account balances into ${data.data.toFiscalYear}. Created opening balance journal voucher.`,
      });
      setIsCarryForwardOpen(false);
      setTargetFYId('');
      setSelectedFY(null);
      await fetchFiscalYears();
    } catch (err: any) {
      toast({
        title: 'Carry-Forward Failed',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Role Alert Banner if read only */}
      {!canEdit && (
        <div className="flex items-center gap-3 p-4 rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-900 dark:text-amber-200">
          <ShieldAlert className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <div className="text-sm">
            <span className="font-semibold">Read-Only Mode:</span> Your role (
            <span className="font-mono font-bold uppercase">{role}</span>) does not have
            permission to lock or configure fiscal periods. Administrator privileges are required.
          </div>
        </div>
      )}

      {/* Top Banner: Active Fiscal Year */}
      {currentFY && (
        <Card className="border-primary/30 bg-gradient-to-br from-primary/5 via-background to-muted/20 shadow-sm">
          <CardContent className="p-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                  <Calendar className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-extrabold tracking-tight">{currentFY.name}</h2>
                    <Badge variant="default" className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs">
                      Active Accounting Period
                    </Badge>
                    {currentFY.isClosed ? (
                      <Badge variant="destructive" className="flex items-center gap-1 text-xs">
                        <Lock className="h-3 w-3" /> Locked
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-emerald-700 bg-emerald-50 border-emerald-300 flex items-center gap-1 text-xs">
                        <Unlock className="h-3 w-3" /> Open for Entries
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                    <span>Period: <strong>{currentFY.startDate}</strong> to <strong>{currentFY.endDate}</strong></span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start md:self-center">
                {isAdmin && !currentFY.isClosed && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 border-amber-500/40 text-amber-700 hover:bg-amber-50 dark:text-amber-300"
                    onClick={() => {
                      setSelectedFY(currentFY);
                      setIsCloseOpen(true);
                    }}
                  >
                    <Lock className="h-4 w-4" />
                    Close & Lock Period
                  </Button>
                )}
                {isAdmin && currentFY.isClosed && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-blue-600 border-blue-500/40 hover:bg-blue-50"
                    onClick={() => {
                      setSelectedFY(currentFY);
                      setIsReopenOpen(true);
                    }}
                  >
                    <Unlock className="h-4 w-4" />
                    Reopen Period
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">Configured Fiscal Calendars</h2>
          <p className="text-xs text-muted-foreground">
            Manage annual financial periods, lock closed books against backdating, and carry forward closing balances.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchFiscalYears}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {canEdit && (
            <Button
              size="sm"
              onClick={() => setIsAddOpen(true)}
              className="gap-1.5 bg-primary text-primary-foreground shadow-sm"
            >
              <Plus className="h-4 w-4" />
              New Fiscal Year
            </Button>
          )}
        </div>
      </div>

      {/* Fiscal Years List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin mb-3 text-primary" />
          <p className="text-sm font-medium">Loading fiscal periods...</p>
        </div>
      ) : fiscalYears.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Calendar className="h-10 w-10 text-muted-foreground mb-3" />
            <h3 className="font-semibold text-base">No Fiscal Years Configured</h3>
            <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
              Add your organization's first fiscal accounting year to establish period boundaries.
            </p>
            {canEdit && (
              <Button size="sm" onClick={() => setIsAddOpen(true)} className="gap-1.5">
                <Plus className="h-4 w-4" />
                Add Fiscal Year
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {fiscalYears.map((fy) => (
            <Card 
              key={fy.id} 
              className={`transition-all duration-150 hover:shadow-sm ${
                fy.isCurrent ? 'border-primary/40 bg-card' : 'bg-card/70'
              }`}
            >
              <CardContent className="p-4 sm:p-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Info */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-base">{fy.name}</span>
                      {fy.isCurrent && (
                        <Badge variant="default" className="text-[11px] bg-emerald-600">
                          Current
                        </Badge>
                      )}
                      {fy.isClosed ? (
                        <Badge variant="destructive" className="flex items-center gap-1 text-[11px]">
                          <Lock className="h-3 w-3" /> Closed & Locked
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-emerald-700 bg-emerald-50 border-emerald-300 flex items-center gap-1 text-[11px]">
                          <Unlock className="h-3 w-3" /> Open
                        </Badge>
                      )}
                      {fy.carriedForwardAt && (
                        <Badge variant="secondary" className="font-mono text-[10px] text-blue-700 bg-blue-50 border-blue-200">
                          Balances Carried Forward
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground font-mono">
                      <span>Start: <strong>{fy.startDate}</strong></span>
                      <span>•</span>
                      <span>End: <strong>{fy.endDate}</strong></span>
                      {fy.closedAt && (
                        <>
                          <span>•</span>
                          <span className="text-amber-700 dark:text-amber-300">
                            Closed on {new Date(fy.closedAt).toLocaleDateString()}
                          </span>
                        </>
                      )}
                      {fy.reopenedAt && (
                        <>
                          <span>•</span>
                          <span className="text-blue-700 dark:text-blue-300">
                            Reopened on {new Date(fy.reopenedAt).toLocaleDateString()} ({fy.reopenReason})
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {!fy.isCurrent && canEdit && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={() => handleSetCurrent(fy)}
                        disabled={actionLoading}
                      >
                        Set as Active
                      </Button>
                    )}

                    {/* Lock / Reopen Actions (Admin only) */}
                    {isAdmin && !fy.isClosed && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs text-amber-700 border-amber-300 hover:bg-amber-50 gap-1"
                        onClick={() => {
                          setSelectedFY(fy);
                          setIsCloseOpen(true);
                        }}
                        disabled={actionLoading}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Lock Period
                      </Button>
                    )}

                    {isAdmin && fy.isClosed && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs text-blue-700 border-blue-300 hover:bg-blue-50 gap-1"
                        onClick={() => {
                          setSelectedFY(fy);
                          setIsReopenOpen(true);
                        }}
                        disabled={actionLoading}
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        Reopen
                      </Button>
                    )}

                    {/* Carry Forward Balances */}
                    {isAdmin && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs text-primary border-primary/30 hover:bg-primary/5 gap-1"
                        onClick={() => {
                          setSelectedFY(fy);
                          setIsCarryForwardOpen(true);
                        }}
                        disabled={actionLoading}
                      >
                        <TrendingUp className="h-3.5 w-3.5" />
                        Carry Forward
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Informational Guidance */}
      <div className="rounded-xl border bg-muted/30 p-4 text-xs text-muted-foreground space-y-1.5">
        <div className="font-semibold text-foreground flex items-center gap-1.5">
          <HelpCircle className="h-4 w-4 text-primary" />
          Period Locking & Backdating Policy
        </div>
        <p>
          • <strong>Period Lock:</strong> When an accounting period is sealed, the backend rejects any backdated sales invoices, purchase orders, or journal entries whose transaction date falls within the closed period.
        </p>
        <p>
          • <strong>Audit-Logged Reopen:</strong> Only Administrators can unlock a closed period, and every reopen action requires a mandatory business justification that is permanently written to the system audit trail.
        </p>
        <p>
          • <strong>Opening Balance Carry-Forward:</strong> Automatically calculates closing Asset, Liability, and Equity balances and generates an Opening Balance journal voucher on Day 1 of the new fiscal period.
        </p>
      </div>

      {/* Add New Fiscal Year Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              Add Fiscal Year
            </DialogTitle>
            <DialogDescription>
              Define the calendar boundaries for the organization's accounting period.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateFY} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="fyName" className="text-xs font-semibold">
                Fiscal Year Title *
              </Label>
              <Input
                id="fyName"
                placeholder="e.g. FY 2081/82 or FY 2025/2026"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="fyStart" className="text-xs font-semibold">
                  Start Date *
                </Label>
                <Input
                  id="fyStart"
                  type="date"
                  value={formStartDate}
                  onChange={(e) => setFormStartDate(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="fyEnd" className="text-xs font-semibold">
                  End Date *
                </Label>
                <Input
                  id="fyEnd"
                  type="date"
                  value={formEndDate}
                  onChange={(e) => setFormEndDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="isCurrent"
                checked={formIsCurrent}
                onChange={(e) => setFormIsCurrent(e.target.checked)}
                className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
              />
              <Label htmlFor="isCurrent" className="text-xs font-medium cursor-pointer">
                Set as Active Accounting Year
              </Label>
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddOpen(false)}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={actionLoading} className="gap-2">
                {actionLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Fiscal Year
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Close Period Alert Dialog */}
      <AlertDialog open={isCloseOpen} onOpenChange={setIsCloseOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-amber-700">
              <Lock className="h-5 w-5" />
              Close & Lock Fiscal Period?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 pt-2">
              <p>
                You are about to seal fiscal period <strong>"{selectedFY?.name}"</strong> ({selectedFY?.startDate} to {selectedFY?.endDate}).
              </p>
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-900 dark:text-amber-200 text-xs font-medium">
                <strong>Enforcement Safeguard:</strong> Once locked, all backdated transactions (sales invoices, purchase orders, inventory receipts, and journal vouchers) dated within this period will be strictly blocked by the system.
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleClosePeriod}
              disabled={actionLoading}
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              {actionLoading ? 'Locking Period...' : 'Confirm Period Lock'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reopen Period Dialog (Admin with Audit Reason) */}
      <Dialog open={isReopenOpen} onOpenChange={setIsReopenOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-blue-700">
              <Unlock className="h-5 w-5" />
              Reopen Sealed Fiscal Period
            </DialogTitle>
            <DialogDescription>
              Reopening <strong>"{selectedFY?.name}"</strong> permits transaction entries in this period again.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs text-blue-900 dark:text-blue-200">
              <strong>Mandatory Audit Trail Requirement:</strong> Every period reopening is permanently recorded with your admin user ID, timestamp, and justification reason.
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reopenReason" className="text-xs font-semibold">
                Reason for Reopening *
              </Label>
              <Textarea
                id="reopenReason"
                placeholder="e.g. Authorized year-end statutory audit adjustment as per auditor instructions..."
                rows={3}
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Minimum 5 characters describing the business or auditing need.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsReopenOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleReopenPeriod}
              disabled={actionLoading || reopenReason.trim().length < 5}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
            >
              {actionLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              Reopen & Record Audit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Carry Forward Opening Balances Dialog */}
      <Dialog open={isCarryForwardOpen} onOpenChange={setIsCarryForwardOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary">
              <TrendingUp className="h-5 w-5" />
              Opening Balance Carry-Forward
            </DialogTitle>
            <DialogDescription>
              Transfer closing balance sheet accounts from <strong>"{selectedFY?.name}"</strong> into a target fiscal year.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="p-3 rounded-lg bg-muted border text-xs space-y-1">
              <div><strong>Source Period:</strong> {selectedFY?.name} (Ends: {selectedFY?.endDate})</div>
              <div className="text-muted-foreground">
                Assets, Liabilities, and Equity balances will be aggregated up to the source end date and posted as an Opening Balance journal voucher in the target year.
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-semibold">Target Fiscal Year *</Label>
              <Select value={targetFYId} onValueChange={setTargetFYId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select target fiscal year..." />
                </SelectTrigger>
                <SelectContent>
                  {fiscalYears
                    .filter((fy) => fy.id !== selectedFY?.id)
                    .map((fy) => (
                      <SelectItem key={fy.id} value={fy.id}>
                        {fy.name} ({fy.startDate} to {fy.endDate}) {fy.isCurrent ? '• Active' : ''}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCarryForwardOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCarryForward}
              disabled={actionLoading || !targetFYId}
              className="gap-1.5"
            >
              {actionLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              Execute Carry-Forward
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
