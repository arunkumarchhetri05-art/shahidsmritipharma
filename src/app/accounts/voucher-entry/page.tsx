"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Plus, Trash2, CheckCircle2, AlertCircle, Save, BookOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";

interface Account {
  code: string;
  name: string;
  category: string;
}

interface EntryLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  description: string;
}

export default function VoucherEntryPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [voucherType, setVoucherType] = useState<string>("JOURNAL");
  const [voucherNumber, setVoucherNumber] = useState<string>(`JV-${Date.now().toString().slice(-6)}`);
  const [date, setDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [narration, setNarration] = useState<string>("");
  const [lines, setLines] = useState<EntryLine[]>([
    { accountCode: "", accountName: "", debit: 0, credit: 0, description: "" },
    { accountCode: "", accountName: "", debit: 0, credit: 0, description: "" },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    async function loadAccounts() {
      try {
        const res = await fetch("/api/accounting/chart-of-accounts");
        if (res.ok) {
          const data = await res.json();
          setAccounts(data);
        }
      } catch (e) {
        console.error("Failed to load accounts", e);
      }
    }
    loadAccounts();
  }, []);

  const handleAccountSelect = (index: number, code: string) => {
    const acc = accounts.find((a) => a.code === code);
    const updated = [...lines];
    updated[index] = {
      ...updated[index],
      accountCode: code,
      accountName: acc ? acc.name : "",
    };
    setLines(updated);
  };

  const handleLineChange = (index: number, field: "debit" | "credit" | "description", val: any) => {
    const updated = [...lines];
    if (field === "debit") {
      updated[index].debit = Number(val) || 0;
      if (Number(val) > 0) updated[index].credit = 0;
    } else if (field === "credit") {
      updated[index].credit = Number(val) || 0;
      if (Number(val) > 0) updated[index].debit = 0;
    } else {
      updated[index].description = val;
    }
    setLines(updated);
  };

  const addLine = () => {
    setLines([...lines, { accountCode: "", accountName: "", debit: 0, credit: 0, description: "" }]);
  };

  const removeLine = (index: number) => {
    if (lines.length <= 2) {
      toast({ title: "Notice", description: "A voucher requires at least two lines" });
      return;
    }
    setLines(lines.filter((_, i) => i !== index));
  };

  const totalDebit = lines.reduce((sum, l) => sum + (l.debit || 0), 0);
  const totalCredit = lines.reduce((sum, l) => sum + (l.credit || 0), 0);
  const difference = Math.abs(totalDebit - totalCredit);
  const isBalanced = totalDebit > 0 && difference < 0.01;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isBalanced) {
      toast({
        title: "Unbalanced Voucher",
        description: `Debits (${totalDebit.toFixed(2)}) must equal Credits (${totalCredit.toFixed(2)})!`,
        variant: "destructive",
      });
      return;
    }

    const validEntries = lines.filter((l) => l.accountCode && (l.debit > 0 || l.credit > 0));
    if (validEntries.length < 2) {
      toast({
        title: "Incomplete Voucher",
        description: "Please specify accounts and amounts for both debit and credit entries.",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/accounting/vouchers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voucherNumber,
          voucherType,
          date,
          narration,
          totalAmount: totalDebit,
          entries: validEntries,
        }),
      });

      if (res.ok) {
        toast({
          title: "Voucher Saved",
          description: `Voucher ${voucherNumber} has been successfully recorded to General Ledger.`,
        });
        router.push("/accounts/vouchers");
      } else {
        const err = await res.json();
        toast({
          title: "Error",
          description: err.error || "Failed to post voucher",
          variant: "destructive",
        });
      }
    } catch (err) {
      toast({ title: "Error", description: "Network error occurred", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <BookOpen className="h-8 w-8 text-primary" />
            Voucher Entry
          </h2>
          <p className="text-muted-foreground">
            Create double-entry manual journal, payment, receipt, or contra vouchers.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header Details */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Voucher Information</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Voucher Type</Label>
              <Select value={voucherType} onValueChange={setVoucherType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="JOURNAL">Journal Voucher (JV)</SelectItem>
                  <SelectItem value="PAYMENT">Payment Voucher (PV)</SelectItem>
                  <SelectItem value="RECEIPT">Receipt Voucher (RV)</SelectItem>
                  <SelectItem value="CONTRA">Contra Voucher (CV)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Voucher Number</Label>
              <Input
                value={voucherNumber}
                onChange={(e) => setVoucherNumber(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Narration / Reference</Label>
              <Input
                placeholder="Remarks or reason for entry"
                value={narration}
                onChange={(e) => setNarration(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Entry Grid */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle>Debit & Credit Transactions</CardTitle>
              <CardDescription>Enter corresponding accounts with debit and credit amounts</CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addLine}>
              <Plus className="h-4 w-4 mr-2" />
              Add Line
            </Button>
          </CardHeader>
          <CardContent>
            <div className="border rounded-md overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground uppercase text-xs">
                  <tr>
                    <th className="px-4 py-3 w-[40%]">Account Head</th>
                    <th className="px-4 py-3 w-[20%] text-right">Debit (NPR)</th>
                    <th className="px-4 py-3 w-[20%] text-right">Credit (NPR)</th>
                    <th className="px-4 py-3 w-[15%]">Line Note</th>
                    <th className="px-4 py-3 w-[5%] text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {lines.map((line, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2">
                        <Select
                          value={line.accountCode}
                          onValueChange={(val) => handleAccountSelect(idx, val)}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select general ledger account..." />
                          </SelectTrigger>
                          <SelectContent>
                            {accounts.map((acc) => (
                              <SelectItem key={acc.code} value={acc.code}>
                                <span className="font-mono text-primary mr-2">[{acc.code}]</span>
                                {acc.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-4 py-2">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          className="text-right"
                          value={line.debit || ""}
                          onChange={(e) => handleLineChange(idx, "debit", e.target.value)}
                        />
                      </td>
                      <td className="px-4 py-2">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          className="text-right"
                          value={line.credit || ""}
                          onChange={(e) => handleLineChange(idx, "credit", e.target.value)}
                        />
                      </td>
                      <td className="px-4 py-2">
                        <Input
                          placeholder="Optional"
                          value={line.description}
                          onChange={(e) => handleLineChange(idx, "description", e.target.value)}
                        />
                      </td>
                      <td className="px-4 py-2 text-center">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeLine(idx)}
                          className="text-rose-500 hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-muted/30 font-semibold border-t">
                  <tr>
                    <td className="px-4 py-3 text-right">Totals:</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-base text-blue-600">
                      NPR {totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-base text-emerald-600">
                      NPR {totalCredit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td colSpan={2} className="px-4 py-3">
                      {isBalanced ? (
                        <span className="flex items-center gap-1.5 text-xs text-emerald-600 font-bold">
                          <CheckCircle2 className="h-4 w-4" />
                          Balanced Entry
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-xs text-rose-600 font-bold">
                          <AlertCircle className="h-4 w-4" />
                          Difference: NPR {difference.toFixed(2)}
                        </span>
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => router.push("/accounts/vouchers")}>
                Cancel
              </Button>
              <Button type="submit" disabled={!isBalanced || submitting}>
                <Save className="h-4 w-4 mr-2" />
                {submitting ? "Posting Voucher..." : "Post Voucher"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
