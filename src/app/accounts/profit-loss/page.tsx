"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, RefreshCw, Printer, DollarSign } from "lucide-react";
import { format } from "date-fns";

interface PLRow {
  code: string;
  name: string;
  amount: number;
}

export default function ProfitAndLossPage() {
  const [data, setData] = useState<{
    revenue: { accounts: PLRow[]; total: number };
    cogs: { accounts: PLRow[]; total: number };
    grossProfit: number;
    expenses: { accounts: PLRow[]; total: number };
    netProfit: number;
  }>({
    revenue: { accounts: [], total: 0 },
    cogs: { accounts: [], total: 0 },
    grossProfit: 0,
    expenses: { accounts: [], total: 0 },
    netProfit: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchPL = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/accounting/profit-loss");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error("Failed to load P&L statement", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPL();
  }, []);

  const isProfitable = (data.netProfit || 0) >= 0;

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <TrendingUp className="h-8 w-8 text-primary" />
            Profit & Loss Statement
          </h2>
          <p className="text-muted-foreground">
            Financial performance statement detailing operating revenue, cost of sales, gross profit, and net income.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchPL} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-2" />
            Print Statement
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Operating Revenue</p>
            <h3 className="text-2xl font-bold font-mono text-emerald-600 mt-1">
              NPR {Number(data.revenue.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </h3>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Cost of Goods Sold</p>
            <h3 className="text-2xl font-bold font-mono text-rose-600 mt-1">
              NPR {Number(data.cogs.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </h3>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Gross Profit</p>
            <h3 className={`text-2xl font-bold font-mono mt-1 ${data.grossProfit >= 0 ? "text-primary" : "text-rose-600"}`}>
              NPR {Number(data.grossProfit || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </h3>
          </CardContent>
        </Card>

        <Card className={isProfitable ? "border-emerald-500/30 bg-emerald-500/5" : "border-rose-500/30 bg-rose-500/5"}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                {isProfitable ? "Net Profit" : "Net Loss"}
              </p>
              {isProfitable ? (
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-rose-600" />
              )}
            </div>
            <h3 className={`text-2xl font-bold font-mono mt-1 ${isProfitable ? "text-emerald-600" : "text-rose-600"}`}>
              NPR {Math.abs(Number(data.netProfit || 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </h3>
          </CardContent>
        </Card>
      </div>

      {/* Statement Breakdown */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div>
            <CardTitle>Income Statement</CardTitle>
            <CardDescription>Reporting period up to {format(new Date(), "dd MMMM yyyy")}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Revenue Section */}
          <div className="space-y-2">
            <h4 className="font-bold text-sm text-foreground uppercase tracking-wider pb-1 border-b">
              1. Operating Revenue
            </h4>
            <div className="divide-y text-sm">
              {data.revenue.accounts.map((acc) => (
                <div key={acc.code} className="flex justify-between py-2 px-2 hover:bg-muted/30">
                  <span>
                    <span className="font-mono text-primary mr-2">[{acc.code}]</span>
                    {acc.name}
                  </span>
                  <span className="font-mono font-medium">
                    NPR {Number(acc.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
              <div className="flex justify-between py-2 px-2 font-bold bg-muted/20">
                <span>Total Operating Revenue:</span>
                <span className="font-mono text-emerald-600">
                  NPR {Number(data.revenue.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* COGS Section */}
          <div className="space-y-2">
            <h4 className="font-bold text-sm text-foreground uppercase tracking-wider pb-1 border-b">
              2. Cost of Goods Sold (COGS)
            </h4>
            <div className="divide-y text-sm">
              {data.cogs.accounts.map((acc) => (
                <div key={acc.code} className="flex justify-between py-2 px-2 hover:bg-muted/30">
                  <span>
                    <span className="font-mono text-primary mr-2">[{acc.code}]</span>
                    {acc.name}
                  </span>
                  <span className="font-mono font-medium">
                    NPR {Number(acc.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
              <div className="flex justify-between py-2 px-2 font-bold bg-muted/20">
                <span>Total Cost of Sales:</span>
                <span className="font-mono text-rose-600">
                  NPR {Number(data.cogs.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Gross Profit Callout */}
          <div className="flex justify-between p-3 rounded-lg bg-primary/10 border border-primary/20 font-bold text-base">
            <span>Gross Operating Profit:</span>
            <span className="font-mono text-primary">
              NPR {Number(data.grossProfit || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          {/* Operating Expenses Section */}
          <div className="space-y-2">
            <h4 className="font-bold text-sm text-foreground uppercase tracking-wider pb-1 border-b">
              3. Operating & Administrative Expenses
            </h4>
            <div className="divide-y text-sm">
              {data.expenses.accounts.length === 0 ? (
                <div className="py-2 px-2 text-xs text-muted-foreground italic">
                  No indirect operating expenses recorded.
                </div>
              ) : (
                data.expenses.accounts.map((acc) => (
                  <div key={acc.code} className="flex justify-between py-2 px-2 hover:bg-muted/30">
                    <span>
                      <span className="font-mono text-primary mr-2">[{acc.code}]</span>
                      {acc.name}
                    </span>
                    <span className="font-mono font-medium">
                      NPR {Number(acc.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                ))
              )}
              <div className="flex justify-between py-2 px-2 font-bold bg-muted/20">
                <span>Total Operating Expenses:</span>
                <span className="font-mono">
                  NPR {Number(data.expenses.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Net Profit Summary */}
          <div className={`flex justify-between p-4 rounded-lg font-bold text-lg border ${isProfitable ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-800 dark:text-emerald-300" : "bg-rose-500/15 border-rose-500/30 text-rose-800 dark:text-rose-300"}`}>
            <span>{isProfitable ? "Net Operating Profit:" : "Net Operating Loss:"}</span>
            <span className="font-mono">
              NPR {Math.abs(Number(data.netProfit || 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
