"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Landmark, RefreshCw, Printer, CheckCircle2, AlertCircle, Scale } from "lucide-react";
import { format } from "date-fns";

interface BalanceSheetRow {
  code: string;
  name: string;
  amount: number;
}

export default function BalanceSheetPage() {
  const [data, setData] = useState<{
    assets: { accounts: BalanceSheetRow[]; total: number };
    liabilities: { accounts: BalanceSheetRow[]; total: number };
    equity: { accounts: BalanceSheetRow[]; total: number };
    totalLiabilitiesAndEquity: number;
    isBalanced: boolean;
    difference: number;
  }>({
    assets: { accounts: [], total: 0 },
    liabilities: { accounts: [], total: 0 },
    equity: { accounts: [], total: 0 },
    totalLiabilitiesAndEquity: 0,
    isBalanced: true,
    difference: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchBalanceSheet = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/accounting/balance-sheet");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error("Failed to load balance sheet", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBalanceSheet();
  }, []);

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Landmark className="h-8 w-8 text-primary" />
            Balance Sheet
          </h2>
          <p className="text-muted-foreground">
            Statement of Financial Position: Assets = Liabilities + Owner&apos;s Equity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchBalanceSheet} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-2" />
            Print Statement
          </Button>
        </div>
      </div>

      {/* Equation Balance Status */}
      <Card className={data.isBalanced ? "border-emerald-500/30 bg-emerald-500/5" : "border-rose-500/30 bg-rose-500/5"}>
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {data.isBalanced ? (
              <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            ) : (
              <AlertCircle className="h-6 w-6 text-rose-600" />
            )}
            <div>
              <h4 className="font-semibold text-sm">
                {data.isBalanced ? "Fundamental Accounting Equation Satisfied" : "Balance Sheet Discrepancy"}
              </h4>
              <p className="text-xs text-muted-foreground">
                Total Assets (NPR {Number(data.assets.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}){" "}
                {data.isBalanced ? "equals" : "does not equal"} Liabilities &amp; Equity (NPR{" "}
                {Number(data.totalLiabilitiesAndEquity || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })})
              </p>
            </div>
          </div>
          <Badge variant={data.isBalanced ? "default" : "destructive"} className="text-xs font-mono">
            {data.isBalanced ? "BALANCED" : "OUT OF BALANCE"}
          </Badge>
        </CardContent>
      </Card>

      {/* Side-by-side or stacked view */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Assets */}
        <Card>
          <CardHeader className="pb-3 bg-blue-500/5 border-b">
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="text-blue-700 dark:text-blue-400">Assets</CardTitle>
                <CardDescription>Resources owned by the pharmacy</CardDescription>
              </div>
              <span className="font-mono font-bold text-lg text-blue-600">
                NPR {Number(data.assets.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="space-y-1 divide-y text-sm">
              {data.assets.accounts.length === 0 ? (
                <div className="py-4 text-center text-muted-foreground text-xs">No asset balances found.</div>
              ) : (
                data.assets.accounts.map((acc) => (
                  <div key={acc.code} className="flex justify-between py-2 px-1 hover:bg-muted/30">
                    <div>
                      <span className="font-mono text-primary mr-2">[{acc.code}]</span>
                      <span className="font-medium">{acc.name}</span>
                    </div>
                    <span className="font-mono font-semibold">
                      NPR {Number(acc.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="border-t pt-3 flex justify-between font-bold text-base bg-muted/20 p-2 rounded">
              <span>Total Assets:</span>
              <span className="font-mono text-blue-600">
                NPR {Number(data.assets.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Liabilities & Equity */}
        <div className="space-y-6">
          {/* Liabilities */}
          <Card>
            <CardHeader className="pb-3 bg-amber-500/5 border-b">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-amber-700 dark:text-amber-400">Liabilities</CardTitle>
                  <CardDescription>Claims and debts owed to third parties</CardDescription>
                </div>
                <span className="font-mono font-bold text-lg text-amber-600">
                  NPR {Number(data.liabilities.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="space-y-1 divide-y text-sm">
                {data.liabilities.accounts.length === 0 ? (
                  <div className="py-4 text-center text-muted-foreground text-xs">No liability balances found.</div>
                ) : (
                  data.liabilities.accounts.map((acc) => (
                    <div key={acc.code} className="flex justify-between py-2 px-1 hover:bg-muted/30">
                      <div>
                        <span className="font-mono text-primary mr-2">[{acc.code}]</span>
                        <span className="font-medium">{acc.name}</span>
                      </div>
                      <span className="font-mono font-semibold">
                        NPR {Number(acc.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="border-t pt-2 flex justify-between font-bold text-sm bg-muted/20 p-2 rounded">
                <span>Total Liabilities:</span>
                <span className="font-mono text-amber-600">
                  NPR {Number(data.liabilities.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Equity */}
          <Card>
            <CardHeader className="pb-3 bg-purple-500/5 border-b">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-purple-700 dark:text-purple-400">Owner&apos;s Equity</CardTitle>
                  <CardDescription>Capital and retained earnings</CardDescription>
                </div>
                <span className="font-mono font-bold text-lg text-purple-600">
                  NPR {Number(data.equity.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="space-y-1 divide-y text-sm">
                {data.equity.accounts.map((acc) => (
                  <div key={acc.code} className="flex justify-between py-2 px-1 hover:bg-muted/30">
                    <div>
                      <span className="font-mono text-primary mr-2">[{acc.code}]</span>
                      <span className="font-medium">{acc.name}</span>
                    </div>
                    <span className="font-mono font-semibold">
                      NPR {Number(acc.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-2 flex justify-between font-bold text-sm bg-muted/20 p-2 rounded">
                <span>Total Equity:</span>
                <span className="font-mono text-purple-600">
                  NPR {Number(data.equity.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Combined Liabilities & Equity Total */}
          <Card className="bg-muted/30">
            <CardContent className="p-4 flex justify-between items-center font-bold text-base">
              <span>Total Liabilities &amp; Equity:</span>
              <span className="font-mono text-emerald-600 text-lg">
                NPR {Number(data.totalLiabilitiesAndEquity || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
