"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAppData } from "@/hooks/use-app-data";
import { RotateCcw, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";

interface ResetDataDialogProps {
  variant?: "button" | "card";
  className?: string;
}

export function ResetDataDialog({ variant = "button", className }: ResetDataDialogProps) {
  const [open, setOpen] = useState(false);
  const [resetMode, setResetMode] = useState<"flush" | "purge_catalog">("flush");
  const [confirmText, setConfirmText] = useState("");
  const [secretToken, setSecretToken] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { refreshData, companyInfo } = useAppData();

  const businessName = companyInfo?.name?.trim() || "ePharmacy";

  const handleReset = async () => {
    if (resetMode === "flush" && confirmText.trim().toUpperCase() !== "RESET") {
      toast({
        title: "Confirmation required",
        description: 'Please type "RESET" in uppercase to proceed with operational flush.',
        variant: "destructive",
      });
      return;
    }

    if (resetMode === "purge_catalog" && confirmText.trim().toLowerCase() !== businessName.toLowerCase()) {
      toast({
        title: "Business Name Mismatch",
        description: `Please type "${businessName}" exactly to confirm master catalog purge.`,
        variant: "destructive",
      });
      return;
    }

    if (!secretToken.trim()) {
      toast({
        title: "Secret Token required",
        description: "Please provide the ADMIN_RESET_TOKEN.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("/api/admin/reset-data", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-reset-token": secretToken.trim(),
        },
        body: JSON.stringify({
          action: resetMode,
          confirmationPhrase: resetMode === "purge_catalog" ? confirmText.trim() : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to reset database records");
      }

      toast({
        title: resetMode === "purge_catalog" ? "Catalog Purged Successfully!" : "Data Reset Complete!",
        description: resetMode === "purge_catalog" 
          ? "All catalog items, demo partners, and transactions wiped clean. System is ready for fresh catalog import."
          : "All transactions and stock records cleared. Bill and sequence numbers reset to 1.",
      });

      setOpen(false);
      setConfirmText("");
      setSecretToken("");

      // Refresh app data context
      await refreshData();

      // Small delay then reload page to cleanly reload all dashboard widgets
      setTimeout(() => {
        window.location.reload();
      }, 700);
    } catch (err) {
      console.error("Reset error:", err);
      toast({
        title: "Reset Failed",
        description: err instanceof Error ? err.message : "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const isConfirmed = resetMode === "flush" 
    ? confirmText.trim().toUpperCase() === "RESET"
    : confirmText.trim().toLowerCase() === businessName.toLowerCase();

  return (
    <Dialog open={open} onOpenChange={(o) => {
      setOpen(o);
      if (!o) {
        setConfirmText("");
        setResetMode("flush");
      }
    }}>
      <DialogTrigger asChild>
        {variant === "button" ? (
          <Button
            variant="outline"
            size="sm"
            className={`border-destructive/30 text-destructive hover:bg-destructive/10 hover:border-destructive/60 font-medium ${className || ""}`}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset Data
          </Button>
        ) : (
          <div className="cursor-pointer">
            <div className="flex flex-col items-center justify-center p-4 border rounded-xl hover:bg-destructive/5 hover:border-destructive/40 transition-colors">
              <RotateCcw className="h-6 w-6 text-destructive mb-2" />
              <span className="text-sm font-semibold text-destructive">Reset Data</span>
              <span className="text-xs text-muted-foreground mt-1">Flush transactions or purge demo catalog</span>
            </div>
          </div>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-6 w-6" />
            <DialogTitle className="text-xl font-bold">Database Reset & Cleanup</DialogTitle>
          </div>
          <DialogDescription className="text-sm pt-1">
            Choose whether to flush operational testing transactions or purge all demo items.
          </DialogDescription>
        </DialogHeader>

        {/* Reset Mode Selector */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-muted/60 rounded-lg text-xs font-semibold">
          <button
            type="button"
            onClick={() => { setResetMode("flush"); setConfirmText(""); }}
            className={`py-2 px-3 rounded-md transition-all ${
              resetMode === "flush"
                ? "bg-background shadow-sm text-foreground font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Operational Flush (Safe)
          </button>
          <button
            type="button"
            onClick={() => { setResetMode("purge_catalog"); setConfirmText(""); }}
            className={`py-2 px-3 rounded-md transition-all ${
              resetMode === "purge_catalog"
                ? "bg-destructive text-destructive-foreground font-bold shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Master Catalog Purge
          </button>
        </div>

        <div className="space-y-4 py-2 text-sm">
          {resetMode === "flush" ? (
            <>
              <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 space-y-1.5">
                <p className="font-semibold text-destructive flex items-center gap-1.5 text-xs">
                  <AlertTriangle className="h-4 w-4" />
                  Will be Cleared & Reset:
                </p>
                <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
                  <li>Sales, invoices, quotations, and returns</li>
                  <li>Purchase orders, requisitions, and GRNs</li>
                  <li>Batch inventory, stock movements, and ledger vouchers</li>
                  <li>Item stock counts reset to 0</li>
                  <li className="font-medium text-destructive">
                    Sequence counters reset: Next Bill # = 1, Next PO # = 1
                  </li>
                </ul>
              </div>

              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 space-y-1.5">
                <p className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 text-xs">
                  <CheckCircle2 className="h-4 w-4" />
                  Safely PRESERVED:
                </p>
                <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
                  <li>Master item catalog (items, names, categories, units)</li>
                  <li>Company setup & profile (Name, PAN, address)</li>
                  <li>Chart of Accounts structure</li>
                  <li>Suppliers & Customers master contact list</li>
                </ul>
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 space-y-2">
              <p className="font-bold text-destructive flex items-center gap-1.5 text-xs uppercase tracking-wide">
                <AlertTriangle className="h-4 w-4" />
                DESTRUCTIVE: Full Catalog & Demo Data Purge
              </p>
              <p className="text-xs text-muted-foreground">
                This will completely wipe <strong>all catalog items (medicines), UOM conversions, demo suppliers, demo customers</strong>, and all transactions. Use this before importing a brand-new retail catalog from scratch.
              </p>
              <div className="text-xs font-semibold text-destructive bg-destructive/10 p-2 rounded border border-destructive/20">
                To confirm, you must type your business name: <span className="font-bold underline">{businessName}</span>
              </div>
            </div>
          )}

          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-semibold text-foreground">
              Admin Secret Token (<span className="font-mono text-destructive">ADMIN_RESET_TOKEN</span>):
            </label>
            <Input
              type="password"
              value={secretToken}
              onChange={(e) => setSecretToken(e.target.value)}
              placeholder="Enter ADMIN_RESET_TOKEN"
              disabled={loading}
              className="font-mono"
            />
          </div>

          <div className="space-y-1.5">
            {resetMode === "flush" ? (
              <>
                <label className="text-xs font-semibold text-foreground">
                  Type <span className="font-mono text-destructive font-bold">RESET</span> to confirm:
                </label>
                <Input
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder='Type "RESET"'
                  disabled={loading}
                  className="font-mono uppercase tracking-wider"
                  autoFocus
                />
              </>
            ) : (
              <>
                <label className="text-xs font-semibold text-foreground">
                  Type business name <span className="font-mono text-destructive font-bold">"{businessName}"</span> to confirm:
                </label>
                <Input
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder={`Type "${businessName}"`}
                  disabled={loading}
                  className="font-mono"
                  autoFocus
                />
              </>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setOpen(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleReset}
            disabled={!isConfirmed || !secretToken.trim() || loading}
            className="gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : resetMode === "purge_catalog" ? (
              <>
                <RotateCcw className="h-4 w-4" />
                Purge Catalog & Transactions
              </>
            ) : (
              <>
                <RotateCcw className="h-4 w-4" />
                Flush Transactions (Keep Catalog)
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
