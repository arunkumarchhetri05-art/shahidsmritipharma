"use client";

import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  Trash2, 
  RefreshCw, 
  CheckCircle2, 
  FileText, 
  Database, 
  Lock, 
  Archive,
  ArrowRight,
  Layers,
  Info
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog';
import { useAuth } from '@/hooks/use-auth';
import { useAppData } from '@/hooks/use-app-data';
import { useToast } from '@/hooks/use-toast';
import type { DryRunReport, ResetResult } from '@/lib/db/reset-data';

export default function ProductionResetPage() {
  const { role, hasPermission } = useAuth();
  const { companyInfo, refreshData } = useAppData();
  const { toast } = useToast();

  const canExecuteReset = role === 'admin' || role === 'super_admin' || hasPermission('production_reset', 'execute');

  const [mode, setMode] = useState<'operational_flush' | 'clean_slate'>('operational_flush');
  const [resetBusinessConfig, setResetBusinessConfig] = useState(false);
  const [dryRunLoading, setDryRunLoading] = useState(false);
  const [dryRunReport, setDryRunReport] = useState<DryRunReport | null>(null);

  // Execution Modal State
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [inputStoreName, setInputStoreName] = useState('');
  const [executing, setExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<ResetResult | null>(null);

  // Deployment Template Export State
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');
  const [templateExportMode, setTemplateExportMode] = useState<'current_live' | 'generic_empty'>('current_live');
  const [exportingTemplate, setExportingTemplate] = useState(false);
  const [savedTemplates, setSavedTemplates] = useState<any[]>([]);

  const fetchSavedTemplates = async () => {
    try {
      const res = await fetch('/api/admin/deployment-templates');
      const data = await res.json();
      if (data.success && data.data) {
        setSavedTemplates(data.data);
      }
    } catch (e) {
      console.error('Failed to load templates', e);
    }
  };

  useEffect(() => {
    fetchSavedTemplates();
  }, []);

  const handleExportTemplate = async () => {
    if (!templateName.trim()) {
      toast({ title: 'Template Name Required', description: 'Please enter a name for the template snapshot.', variant: 'destructive' });
      return;
    }
    try {
      setExportingTemplate(true);
      const res = await fetch('/api/admin/deployment-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateName: templateName.trim(),
          description: templateDesc.trim(),
          mode: templateExportMode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to export template');
      }
      toast({
        title: 'SQL Template Exported',
        description: `Template "${data.data.manifest.templateName}.sql" saved to /backups/templates/ (${data.data.manifest.totalTables} tables schema + baseline).`,
      });
      setTemplateModalOpen(false);
      setTemplateName('');
      setTemplateDesc('');
      await fetchSavedTemplates();
    } catch (err: any) {
      toast({ title: 'Export Failed', description: err.message, variant: 'destructive' });
    } finally {
      setExportingTemplate(false);
    }
  };

  const activeStoreName = companyInfo?.name || 'Shahid Smiriti Ayurvedic Pharmacy';

  // Automatically fetch dry-run inspection on mount and mode change
  const runDryRunInspection = async (targetMode = mode, targetResetConfig = resetBusinessConfig) => {
    try {
      setDryRunLoading(true);
      const res = await fetch(`/api/admin/reset-data?dryRun=true&mode=${targetMode}&resetBusinessConfig=${targetResetConfig}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dryRun: true, mode: targetMode, resetBusinessConfig: targetResetConfig }),
      });
      const data = await res.json();
      if (data.success && data.report) {
        setDryRunReport(data.report);
      } else {
        toast({
          title: 'Dry-Run Failed',
          description: data.error || 'Could not fetch dry-run report',
          variant: 'destructive',
        });
      }
    } catch (err: any) {
      console.error('Dry-run error:', err);
      toast({
        title: 'Network Error',
        description: 'Failed to inspect database state',
        variant: 'destructive',
      });
    } finally {
      setDryRunLoading(false);
    }
  };

  useEffect(() => {
    runDryRunInspection(mode, resetBusinessConfig);
  }, [mode, resetBusinessConfig]);

  const handleOpenConfirmModal = () => {
    if (!canExecuteReset) {
      toast({
        title: 'Access Denied',
        description: 'Only Administrator or Super Administrator can execute production reset.',
        variant: 'destructive',
      });
      return;
    }
    setInputStoreName('');
    setConfirmModalOpen(true);
  };

  const handleExecuteReset = async () => {
    if (inputStoreName.trim().toLowerCase() !== activeStoreName.trim().toLowerCase()) {
      toast({
        title: 'Store Name Mismatch',
        description: `You must type "${activeStoreName}" exactly to confirm.`,
        variant: 'destructive',
      });
      return;
    }

    try {
      setExecuting(true);
      const res = await fetch('/api/admin/reset-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          confirmationPhrase: inputStoreName.trim(),
          resetBusinessConfig,
          dryRun: false,
        }),
      });

      const data = await res.json();
      if (data.success && data.result) {
        setExecutionResult(data.result);
        setConfirmModalOpen(false);
        if (refreshData) {
          await refreshData();
        }
        // Re-run dry run to show new 0 counts
        runDryRunInspection(mode, resetBusinessConfig);
        toast({
          title: 'Production Reset Successful',
          description: data.message,
        });
      } else {
        throw new Error(data.error || 'Reset execution failed');
      }
    } catch (err: any) {
      console.error('Reset execution error:', err);
      toast({
        title: 'Reset Aborted & Rolled Back',
        description: err.message || 'Execution error occurred',
        variant: 'destructive',
      });
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200">
              <Archive className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Production Reset & Deployment Tool
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Flush dummy demo transactions, restart bill sequence numbers at 1, and make system ready for client production.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canExecuteReset ? (
            <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-300 flex items-center gap-1.5 py-1 px-3">
              <ShieldCheck className="h-4 w-4" />
              <span>Admin Authorized ({role.toUpperCase()})</span>
            </Badge>
          ) : (
            <Badge variant="destructive" className="flex items-center gap-1.5 py-1 px-3">
              <Lock className="h-4 w-4" />
              <span>Restricted: Admin Only</span>
            </Badge>
          )}
        </div>
      </div>

      {/* Mode Selection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Mode A: Operational Flush */}
        <Card 
          onClick={() => setMode('operational_flush')}
          className={`cursor-pointer transition-all border-2 ${
            mode === 'operational_flush'
              ? 'border-emerald-600 bg-emerald-50/20 shadow-md'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
              <Badge variant={mode === 'operational_flush' ? 'default' : 'secondary'} className={mode === 'operational_flush' ? 'bg-emerald-600' : ''}>
                Mode A (Recommended)
              </Badge>
              <CheckCircle2 className={`h-5 w-5 ${mode === 'operational_flush' ? 'text-emerald-600' : 'text-slate-300'}`} />
            </div>
            <CardTitle className="text-base font-bold pt-2 text-slate-800">
              Flush Operational Transactions
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Clears all sales, purchases, vouchers, and ledger journals. Resets all bill numbers to restart at 1.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs space-y-2 text-slate-600">
            <div className="flex items-center gap-2 text-emerald-700 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Preserves Master Item Catalog (stock reset to 0)
            </div>
            <div className="flex items-center gap-2 text-emerald-700 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Preserves Customer & Supplier Directories (balance = 0)
            </div>
            <div className="flex items-center gap-2 text-emerald-700 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Restarts INV, SR, PO, PR, GRN, and Vouchers to 1
            </div>
          </CardContent>
        </Card>

        {/* Mode B: Clean Slate Reset */}
        <Card 
          onClick={() => setMode('clean_slate')}
          className={`cursor-pointer transition-all border-2 ${
            mode === 'clean_slate'
              ? 'border-rose-600 bg-rose-50/20 shadow-md'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
              <Badge variant={mode === 'clean_slate' ? 'destructive' : 'secondary'}>
                Mode B (Deep Purge)
              </Badge>
              <CheckCircle2 className={`h-5 w-5 ${mode === 'clean_slate' ? 'text-rose-600' : 'text-slate-300'}`} />
            </div>
            <CardTitle className="text-base font-bold pt-2 text-slate-800">
              Complete Clean Slate Deployment
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Destructively removes operational data AND demo catalog items, demo customers, and demo suppliers for new clients.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs space-y-2 text-slate-600">
            <div className="flex items-center gap-2 text-rose-700 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
              Purges Demo Item Catalog & Conversions
            </div>
            <div className="flex items-center gap-2 text-rose-700 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
              Purges Demo Customers & Demo Suppliers
            </div>
            <div className="flex items-center gap-2 text-emerald-700 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Strictly Preserves Chart of Accounts & Company Setup
            </div>
          </CardContent>
        </Card>
      </div>

      {mode === 'clean_slate' && (
        <Card className="border border-rose-200 bg-rose-50/30">
          <CardContent className="p-4 flex items-center gap-3">
            <Checkbox 
              id="reset-config-toggle"
              checked={resetBusinessConfig}
              onCheckedChange={(val) => setResetBusinessConfig(!!val)}
            />
            <Label htmlFor="reset-config-toggle" className="text-xs cursor-pointer text-slate-700">
              Also purge custom category settings and item attribute definitions to allow complete vertical re-seeding.
            </Label>
          </CardContent>
        </Card>
      )}

      {/* Execution Results Summary (if executed) */}
      {executionResult && (
        <Card className="border-emerald-300 bg-emerald-50/40 shadow-sm">
          <CardHeader className="py-3 px-4 border-b border-emerald-200 bg-emerald-100/40">
            <div className="flex items-center gap-2 text-emerald-800">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <CardTitle className="text-sm font-bold uppercase tracking-wider">
                Reset Successfully Completed
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-4 text-xs space-y-3">
            <div className="p-3 bg-white rounded border border-emerald-200 space-y-1">
              <p className="font-semibold text-slate-800">
                Pre-Reset Backup Saved To:
              </p>
              <code className="text-[11px] font-mono bg-slate-100 px-2 py-1 rounded block text-slate-700 break-all">
                {executionResult.backupDirectory}
              </code>
              <p className="text-[10px] text-muted-foreground mt-1">
                Generated {executionResult.backupFilesGenerated.length} JSON & CSV backup files before any table was modified.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
              <div className="p-2.5 bg-white rounded border text-center">
                <span className="text-[11px] text-muted-foreground">Total Rows Deleted</span>
                <p className="text-lg font-bold font-mono text-rose-600">{executionResult.totalRowsDeleted}</p>
              </div>
              <div className="p-2.5 bg-white rounded border text-center">
                <span className="text-[11px] text-muted-foreground">Sequences Restarted</span>
                <p className="text-lg font-bold font-mono text-emerald-600">{executionResult.restartedSequences.length}</p>
              </div>
              <div className="p-2.5 bg-white rounded border text-center">
                <span className="text-[11px] text-muted-foreground">Audit Trail Logged</span>
                <p className="text-lg font-bold font-mono text-emerald-600">Yes</p>
              </div>
              <div className="p-2.5 bg-white rounded border text-center">
                <span className="text-[11px] text-muted-foreground">Next Invoice #</span>
                <p className="text-lg font-bold font-mono text-blue-600">INV-00001</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dry Run Impact Inspection Report */}
      <Card className="shadow-sm border-slate-200">
        <CardHeader className="py-3 px-4 bg-slate-50 border-b border-slate-200 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800">
              Impact Inspection Report (Dry-Run Preview)
            </CardTitle>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => runDryRunInspection(mode, resetBusinessConfig)}
            disabled={dryRunLoading}
            className="h-8 text-xs flex items-center gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${dryRunLoading ? 'animate-spin' : ''}`} />
            Refresh Dry-Run
          </Button>
        </CardHeader>

        <CardContent className="p-4 space-y-5">
          {dryRunLoading ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-slate-400" />
              Scanning database tables, counting records, and computing sequence restart eligibility...
            </div>
          ) : dryRunReport ? (
            <>
              {/* Summary Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg border">
                  <span className="text-[11px] font-semibold text-muted-foreground">Target Active Store Name</span>
                  <p className="text-sm font-bold text-slate-800 mt-0.5">{dryRunReport.storeName}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border">
                  <span className="text-[11px] font-semibold text-muted-foreground">Total Rows To Delete</span>
                  <p className="text-sm font-bold text-rose-600 mt-0.5">{dryRunReport.totalRowsToBeDeleted} Records</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border">
                  <span className="text-[11px] font-semibold text-muted-foreground">Pre-Reset Backup Target</span>
                  <p className="text-[11px] font-mono text-slate-600 mt-0.5 truncate" title={dryRunReport.backupDirectoryTarget}>
                    {dryRunReport.backupDirectoryTarget.split('/backups/')[1] ? `backups/${dryRunReport.backupDirectoryTarget.split('/backups/')[1]}` : dryRunReport.backupDirectoryTarget}
                  </p>
                </div>
              </div>

              {/* Foreign Key Ordered Deletions */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-slate-500" />
                    FK Ordered Deletions (Child Line Items &rarr; Parent Headers)
                  </h4>
                  <span className="text-[11px] text-muted-foreground">
                    {dryRunReport.fkOrderedDeletions.length} Tables in Scope
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-56 overflow-y-auto p-1 border rounded-lg bg-slate-50/50">
                  {dryRunReport.fkOrderedDeletions.map((item, idx) => (
                    <div 
                      key={item.tableName}
                      className="p-2 rounded bg-white border border-slate-200 flex items-center justify-between text-xs"
                    >
                      <div className="truncate mr-2">
                        <span className="text-[10px] text-slate-400 font-mono mr-1.5">{idx + 1}.</span>
                        <span className="font-mono text-slate-700 font-medium">{item.tableName}</span>
                      </div>
                      <Badge 
                        variant={item.rowCount > 0 ? "destructive" : "secondary"} 
                        className="text-[10px] px-1.5 py-0 font-mono"
                      >
                        {item.rowCount}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              {/* Master Updates (Operational Flush) */}
              {dryRunReport.masterUpdates.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Master Catalog & Directory Updates (Stock & Balance Reset)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {dryRunReport.masterUpdates.map((item) => (
                      <div key={item.tableName} className="p-2.5 bg-emerald-50/50 border border-emerald-200 rounded text-xs flex justify-between items-center">
                        <span className="font-mono font-medium text-emerald-900">{item.tableName}</span>
                        <span className="text-[11px] text-emerald-700">{item.rowCount} records &rarr; reset to 0</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Computed Sequence Restarts */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Programmatically Computed Sequence Restarts
                  </h4>
                  <span className="text-[10px] text-muted-foreground">
                    Restarts ONLY sequences belonging to emptied tables
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {dryRunReport.computedSequenceRestarts.map((seq) => (
                    <Badge key={seq} variant="outline" className="text-[11px] font-mono bg-blue-50 text-blue-700 border-blue-200">
                      {seq} &rarr; 1
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Counters to Reset */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Document Numbering Sequences (Next Document Number)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {dryRunReport.countersToReset.map((cnt) => (
                    <div key={cnt.documentType} className="p-2 rounded bg-slate-50 border text-xs">
                      <span className="text-[10px] text-muted-foreground block">{cnt.documentType}</span>
                      <span className="font-mono font-bold text-slate-800">{cnt.nextNumber}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Preserved Tables Safeguard */}
              <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/40 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Preserved Platform Integrity Safeguard
                </div>
                <p className="text-slate-600 text-[11px]">
                  The following {dryRunReport.preservedTables.length} tables are strictly protected and will <strong>NEVER</strong> be truncated:
                </p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {dryRunReport.preservedTables.map((t) => (
                    <span key={t} className="px-1.5 py-0.5 rounded bg-white border border-emerald-300 font-mono text-[10px] text-emerald-800">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </CardContent>

        <CardFooter className="py-3 px-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Info className="h-4 w-4 text-slate-400 shrink-0" />
            <span>Dry-run verified. Ready to execute production deployment flush.</span>
          </div>

          <Button
            variant="destructive"
            size="sm"
            onClick={handleOpenConfirmModal}
            disabled={!canExecuteReset || dryRunLoading}
            className="w-full sm:w-auto font-semibold shadow-sm flex items-center gap-1.5"
          >
            <Trash2 className="h-4 w-4" />
            {mode === 'clean_slate' ? 'Execute Clean Slate Reset' : 'Execute Operational Flush'}
          </Button>
        </CardFooter>
      </Card>

      {/* Deployment Templates (Export Only) Section */}
      <Card className="border border-slate-200 shadow-sm bg-white">
        <CardHeader className="pb-3 border-b border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Archive className="h-5 w-5 text-indigo-600" />
                <CardTitle className="text-base font-semibold text-slate-900">
                  Deployment Templates (Export Only)
                </CardTitle>
                <Badge variant="outline" className="text-xs bg-indigo-50 text-indigo-700 border-indigo-200">
                  Export Snapshot
                </Badge>
              </div>
              <CardDescription className="text-xs text-slate-500">
                Snapshot reusable database baselines to disk under <code className="font-mono text-indigo-600 bg-indigo-50 px-1 py-0.5 rounded">/backups/templates/</code> for future client onboarding.
              </CardDescription>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setTemplateName('ProductionDeployEmptyDB');
                  setTemplateDesc('Generic blank canvas template for any client vertical (49 tables schema + neutral units + standard COA).');
                  setTemplateExportMode('generic_empty');
                  setTemplateModalOpen(true);
                }}
                className="text-xs border-slate-300 hover:bg-slate-50 flex items-center gap-1.5"
              >
                <Database className="h-3.5 w-3.5 text-slate-600" />
                Export Generic Empty (.sql)
              </Button>

              <Button
                size="sm"
                onClick={() => {
                  setTemplateName('ElectricShopDeploymentTemplate');
                  setTemplateDesc('Pre-configured Electric Shop baseline with 49 tables schema + 8 categories + 7 active units.');
                  setTemplateExportMode('current_live');
                  setTemplateModalOpen(true);
                }}
                className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5"
              >
                <Archive className="h-3.5 w-3.5" />
                Export Electric Shop (.sql)
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 space-y-3">
          <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-md text-xs text-indigo-900 flex items-start gap-2.5">
            <Info className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium">Strict Export-Only Safety Guard:</p>
              <p className="text-indigo-800/90 leading-relaxed">
                This utility performs read-only disk snapshots. It writes JSON dumps and manifest files to your local repository.
                <strong> Restoration features are intentionally deferred to Phase 5</strong> with dedicated confirmation barriers to prevent accidental database overwrites.
              </p>
            </div>
          </div>

          {savedTemplates.length > 0 ? (
            <div className="rounded-md border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <tr>
                    <th className="p-2.5">Template Name</th>
                    <th className="p-2.5">Vertical</th>
                    <th className="p-2.5">Mode</th>
                    <th className="p-2.5">Deliverables</th>
                    <th className="p-2.5">Tables / Rows</th>
                    <th className="p-2.5">Created At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {savedTemplates.map((tpl, i) => (
                    <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-2.5 font-medium text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <Database className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                          <span>{tpl.templateName}</span>
                        </div>
                        {tpl.description && <div className="text-[11px] text-slate-500 font-normal">{tpl.description}</div>}
                      </td>
                      <td className="p-2.5">
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {tpl.vertical}
                        </Badge>
                      </td>
                      <td className="p-2.5 text-slate-600">
                        {tpl.mode === 'generic_empty' ? 'Generic Baseline' : 'Live Snapshot'}
                      </td>
                      <td className="p-2.5">
                        <div className="flex items-center gap-1">
                          <Badge variant="outline" className="text-[10px] font-mono text-indigo-700 bg-indigo-50 border-indigo-200">
                            .sql
                          </Badge>
                          <Badge variant="outline" className="text-[10px] font-mono text-slate-600 bg-slate-50 border-slate-200">
                            JSON
                          </Badge>
                        </div>
                      </td>
                      <td className="p-2.5 font-mono text-slate-700">
                        {tpl.totalTables} tables ({tpl.totalRows} rows)
                      </td>
                      <td className="p-2.5 text-slate-500 font-mono">
                        {new Date(tpl.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-6 text-xs text-slate-500 border border-dashed rounded-md">
              No saved deployment templates found on disk. Use the export buttons above to create template snapshots.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Save Deployment Template Dialog */}
      <Dialog open={templateModalOpen} onOpenChange={setTemplateModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-indigo-600 mb-1">
              <Archive className="h-5 w-5" />
              <DialogTitle>Export Deployment Template (.sql)</DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-600">
              {templateExportMode === 'generic_empty'
                ? 'Generates a self-contained PostgreSQL bootstrap script (.sql) with 49 tables schema, neutral units, and standard COA for any new client.'
                : 'Generates a self-contained PostgreSQL bootstrap script (.sql) with 49 tables schema, 8 Electric Shop categories, and 7 active units.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2 text-xs">
            <div className="space-y-1.5">
              <Label htmlFor="tpl-name-input">Template Name</Label>
              <Input
                id="tpl-name-input"
                placeholder="e.g. ElectricShopDeploymentTemplate"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tpl-desc-input">Description</Label>
              <Input
                id="tpl-desc-input"
                placeholder="Brief description for future client deployments"
                value={templateDesc}
                onChange={(e) => setTemplateDesc(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="p-2.5 bg-slate-50 rounded border border-slate-200 text-slate-600 text-[11px] space-y-1">
              <div className="font-semibold text-slate-800">Export Deliverables:</div>
              <div>Primary: <span className="font-mono text-indigo-600 font-semibold">/backups/templates/{templateName || 'name'}.sql</span></div>
              <div>Fixtures: <span className="font-mono text-slate-500">/backups/templates/{templateName || 'name'}-&lt;timestamp&gt;/</span></div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={exportingTemplate}
              onClick={() => setTemplateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={exportingTemplate || !templateName.trim()}
              onClick={handleExportTemplate}
              className="bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5"
            >
              {exportingTemplate ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Generating .SQL Template...
                </>
              ) : (
                <>
                  <Database className="h-3.5 w-3.5" />
                  Export .SQL Template
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog requiring exact Store Name */}
      <Dialog open={confirmModalOpen} onOpenChange={setConfirmModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-rose-600 mb-1">
              <AlertTriangle className="h-5 w-5" />
              <DialogTitle>Confirm Production Reset</DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-600">
              {mode === 'clean_slate'
                ? 'This will completely wipe all operational data AND demo item inventory catalog. An automated backup will be saved to disk first.'
                : 'This will delete all sales, purchase orders, requisitions, GRNs, vouchers, and reset invoice numbers to INV-00001. Master catalog items will be preserved.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="p-3 bg-amber-50 border border-amber-200 rounded text-amber-800 space-y-1">
              <p className="font-semibold">Mandatory Safety Confirmation:</p>
              <p>
                To confirm, type the exact store name below:
              </p>
              <div className="font-mono font-bold text-slate-900 bg-white px-2 py-1 rounded border border-amber-300 select-all">
                {activeStoreName}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="store-name-input">Type Store Name</Label>
              <Input
                id="store-name-input"
                placeholder={activeStoreName}
                value={inputStoreName}
                onChange={(e) => setInputStoreName(e.target.value)}
                autoComplete="off"
                className="font-mono text-xs"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={executing}
              onClick={() => setConfirmModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={executing || inputStoreName.trim().toLowerCase() !== activeStoreName.trim().toLowerCase()}
              onClick={handleExecuteReset}
              className="flex items-center gap-1.5"
            >
              {executing ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Backing up & Resetting...
                </>
              ) : (
                <>
                  <Trash2 className="h-3.5 w-3.5" />
                  Confirm & Reset Now
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
