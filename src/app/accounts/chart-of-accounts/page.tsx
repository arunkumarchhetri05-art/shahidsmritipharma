"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Plus, Search, Layers, RefreshCw, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Account {
  code: string;
  name: string;
  category: "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE";
  subCategory?: string;
  normalBalance: "DEBIT" | "CREDIT";
  description?: string;
  isActive: boolean;
}

export default function ChartOfAccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("ALL");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    code: "",
    name: "",
    category: "ASSET" as Account["category"],
    subCategory: "",
    normalBalance: "DEBIT" as "DEBIT" | "CREDIT",
    description: "",
  });

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/accounting/chart-of-accounts");
      if (res.ok) {
        const data = await res.json();
        setAccounts(data);
      }
    } catch (err) {
      console.error("Failed to load chart of accounts", err);
      toast({
        title: "Error",
        description: "Failed to load Chart of Accounts",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code || !formData.name) {
      toast({ title: "Validation Error", description: "Code and Name are required", variant: "destructive" });
      return;
    }

    try {
      const res = await fetch("/api/accounting/chart-of-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        toast({ title: "Success", description: "Account added to Chart of Accounts" });
        setIsAddOpen(false);
        setFormData({
          code: "",
          name: "",
          category: "ASSET",
          subCategory: "",
          normalBalance: "DEBIT",
          description: "",
        });
        fetchAccounts();
      } else {
        toast({ title: "Error", description: "Failed to create account", variant: "destructive" });
      }
    } catch (err) {
      toast({ title: "Error", description: "Network error", variant: "destructive" });
    }
  };

  const filteredAccounts = accounts.filter((acc) => {
    const matchesSearch =
      acc.name.toLowerCase().includes(search.toLowerCase()) ||
      acc.code.includes(search) ||
      (acc.description && acc.description.toLowerCase().includes(search.toLowerCase()));
    const matchesCat = filterCategory === "ALL" || acc.category === filterCategory;
    return matchesSearch && matchesCat;
  });

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case "ASSET":
        return "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-200";
      case "LIABILITY":
        return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-200";
      case "EQUITY":
        return "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-200";
      case "REVENUE":
        return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200";
      case "EXPENSE":
        return "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-200";
      default:
        return "bg-slate-500/15 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Layers className="h-8 w-8 text-primary" />
            Chart of Accounts
          </h2>
          <p className="text-muted-foreground">
            Master list of general ledger accounts supporting standard double-entry accounting.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchAccounts} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Account
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Add General Ledger Account</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateAccount} className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="acc-code">Account Code *</Label>
                    <Input
                      id="acc-code"
                      placeholder="e.g. 1050"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="acc-cat">Category *</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(val: any) => {
                        const normal = val === "ASSET" || val === "EXPENSE" ? "DEBIT" : "CREDIT";
                        setFormData({ ...formData, category: val, normalBalance: normal });
                      }}
                    >
                      <SelectTrigger id="acc-cat">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ASSET">ASSET</SelectItem>
                        <SelectItem value="LIABILITY">LIABILITY</SelectItem>
                        <SelectItem value="EQUITY">EQUITY</SelectItem>
                        <SelectItem value="REVENUE">REVENUE</SelectItem>
                        <SelectItem value="EXPENSE">EXPENSE</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="acc-name">Account Name *</Label>
                  <Input
                    id="acc-name"
                    placeholder="e.g. Petty Cash"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="acc-sub">Sub-Category</Label>
                    <Input
                      id="acc-sub"
                      placeholder="e.g. Current Asset"
                      value={formData.subCategory}
                      onChange={(e) => setFormData({ ...formData, subCategory: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="acc-bal">Normal Balance</Label>
                    <Select
                      value={formData.normalBalance}
                      onValueChange={(val: any) => setFormData({ ...formData, normalBalance: val })}
                    >
                      <SelectTrigger id="acc-bal">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DEBIT">DEBIT</SelectItem>
                        <SelectItem value="CREDIT">CREDIT</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="acc-desc">Description</Label>
                  <Input
                    id="acc-desc"
                    placeholder="Optional details"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Save Account</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by code, account name, or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto">
              <Label className="text-xs text-muted-foreground whitespace-nowrap">Filter Category:</Label>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Categories</SelectItem>
                  <SelectItem value="ASSET">Assets</SelectItem>
                  <SelectItem value="LIABILITY">Liabilities</SelectItem>
                  <SelectItem value="EQUITY">Equity</SelectItem>
                  <SelectItem value="REVENUE">Revenue</SelectItem>
                  <SelectItem value="EXPENSE">Expense</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Account Table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Standard Ledger Accounts</CardTitle>
              <CardDescription>Showing {filteredAccounts.length} general ledger accounts</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-md overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-muted-foreground uppercase text-xs">
                <tr>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Account Title</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Sub-Category</th>
                  <th className="px-4 py-3 font-semibold">Normal Balance</th>
                  <th className="px-4 py-3 font-semibold">Description</th>
                  <th className="px-4 py-3 font-semibold text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                      Loading Chart of Accounts...
                    </td>
                  </tr>
                ) : filteredAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                      No accounts found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredAccounts.map((acc) => (
                    <tr key={acc.code} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-primary">{acc.code}</td>
                      <td className="px-4 py-3 font-medium text-foreground">{acc.name}</td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className={getCategoryBadgeClass(acc.category)}>
                          {acc.category}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{acc.subCategory || "-"}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-semibold text-xs px-2 py-0.5 rounded ${
                            acc.normalBalance === "DEBIT"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                          }`}
                        >
                          {acc.normalBalance}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs max-w-xs truncate">
                        {acc.description || "-"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Active
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
