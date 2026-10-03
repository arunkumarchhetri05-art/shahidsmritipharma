'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { AccountReceivable, AccountPayable } from '@/lib/types';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

type AccountType = 'receivable' | 'payable';
type SortKey = 'id' | 'partyId' | 'docId' | 'amount' | 'dueDate' | 'status';
type SortDir = 'asc' | 'desc' | null;

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey | null; sortDir: SortDir }) {
  if (sortKey !== col) return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300 group-hover:text-slate-500 transition-colors" />;
  if (sortDir === 'asc')  return <ArrowUp   className="inline ml-1 h-3 w-3 text-blue-500" />;
  if (sortDir === 'desc') return <ArrowDown  className="inline ml-1 h-3 w-3 text-blue-500" />;
  return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300" />;
}

interface AccountsListProps {
  type: AccountType;
}

export function AccountsList({ type }: AccountsListProps) {
  const [accounts, setAccounts] = useState<(AccountReceivable | AccountPayable)[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey | null>('id');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountReceivable | AccountPayable | null>(null);

  const handleSort = (key: SortKey) => {
    setSortKey(prev => {
      if (prev !== key) { setSortDir('asc'); return key; }
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc');
      return prev;
    });
  };
  const [newAccount, setNewAccount] = useState({
    customerId: '',
    supplierId: '',
    invoiceId: '',
    purchaseOrderId: '',
    amount: 0,
    dueDate: '',
    status: 'PENDING' as 'PENDING' | 'PAID' | 'OVERDUE'
  });
  const { toast } = useToast();

  const isReceivable = type === 'receivable';
  const title = isReceivable ? 'Accounts Receivable' : 'Accounts Payable';

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/accounts?type=${type}`);
      if (response.ok) {
        const data = await response.json();
        setAccounts(data);
      } else {
        throw new Error(`Failed to fetch ${title}`);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to fetch ${title}`,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, [type]);

  const handleAddAccount = async () => {
    try {
      const accountData = {
        ...newAccount,
        type
      };

      const response = await fetch('/api/accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(accountData)
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: `${title} added successfully`
        });
        setIsAddDialogOpen(false);
        setNewAccount({
          customerId: '',
          supplierId: '',
          invoiceId: '',
          purchaseOrderId: '',
          amount: 0,
          dueDate: '',
          status: 'PENDING'
        });
        fetchAccounts();
      } else {
        throw new Error(`Failed to add ${title}`);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to add ${title}`,
        variant: 'destructive'
      });
    }
  };

  const handleUpdateAccount = async () => {
    if (!editingAccount) return;

    try {
      const accountData = {
        ...editingAccount,
        type
      };

      const response = await fetch('/api/accounts', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(accountData)
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: `${title} updated successfully`
        });
        setIsEditDialogOpen(false);
        setEditingAccount(null);
        fetchAccounts();
      } else {
        throw new Error(`Failed to update ${title}`);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to update ${title}`,
        variant: 'destructive'
      });
    }
  };

  const handleDeleteAccount = async (id: string) => {
    try {
      const response = await fetch(`/api/accounts?id=${id}&type=${type}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: `${title} deleted successfully`
        });
        fetchAccounts();
      } else {
        throw new Error(`Failed to delete ${title}`);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to delete ${title}`,
        variant: 'destructive'
      });
    }
  };

  const openEditDialog = (account: AccountReceivable | AccountPayable) => {
    setEditingAccount(account);
    setIsEditDialogOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-yellow-100 text-yellow-800';
      case 'PAID': return 'bg-green-100 text-green-800';
      case 'OVERDUE': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const isOverdue = (dueDate?: string, status?: string) => {
    if (!dueDate || status === 'PAID') return false;
    return new Date(dueDate) < new Date() && status !== 'PAID';
  };

  if (loading) {
    return <div>Loading {title}...</div>;
  }

  const sortedAccounts = [...accounts].sort((a, b) => {
    if (!sortKey || !sortDir) return 0;
    const dir = sortDir === 'asc' ? 1 : -1;
    switch (sortKey) {
      case 'id':
        return dir * String(a.id).localeCompare(String(b.id), undefined, { numeric: true });
      case 'partyId': {
        const aParty = isReceivable ? ((a as AccountReceivable).customerId || '') : ((a as AccountPayable).supplierId || '');
        const bParty = isReceivable ? ((b as AccountReceivable).customerId || '') : ((b as AccountPayable).supplierId || '');
        return dir * aParty.localeCompare(bParty);
      }
      case 'docId': {
        const aDoc = isReceivable ? ((a as AccountReceivable).invoiceId || '') : ((a as AccountPayable).purchaseOrderId || '');
        const bDoc = isReceivable ? ((b as AccountReceivable).invoiceId || '') : ((b as AccountPayable).purchaseOrderId || '');
        return dir * aDoc.localeCompare(bDoc);
      }
      case 'amount':
        return dir * ((Number(a.amount) || 0) - (Number(b.amount) || 0));
      case 'dueDate':
        return dir * (new Date(a.dueDate || 0).getTime() - new Date(b.dueDate || 0).getTime());
      case 'status':
        return dir * (a.status || '').localeCompare(b.status || '');
      default:
        return 0;
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          <span>{title}</span>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="default">Add {isReceivable ? 'Receivable' : 'Payable'}</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add {isReceivable ? 'Account Receivable' : 'Account Payable'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {isReceivable ? (
                  <>
                    <div>
                      <Label htmlFor="customer-id">Customer ID</Label>
                      <Input
                        id="customer-id"
                        value={newAccount.customerId}
                        onChange={(e) => setNewAccount({...newAccount, customerId: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="invoice-id">Invoice ID</Label>
                      <Input
                        id="invoice-id"
                        value={newAccount.invoiceId}
                        onChange={(e) => setNewAccount({...newAccount, invoiceId: e.target.value})}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <Label htmlFor="supplier-id">Supplier ID</Label>
                      <Input
                        id="supplier-id"
                        value={newAccount.supplierId}
                        onChange={(e) => setNewAccount({...newAccount, supplierId: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="purchase-order-id">Purchase Order ID</Label>
                      <Input
                        id="purchase-order-id"
                        value={newAccount.purchaseOrderId}
                        onChange={(e) => setNewAccount({...newAccount, purchaseOrderId: e.target.value})}
                      />
                    </div>
                  </>
                )}
                <div>
                  <Label htmlFor="amount">Amount</Label>
                  <Input
                    id="amount"
                    type="number"
                    value={newAccount.amount}
                    onChange={(e) => setNewAccount({...newAccount, amount: parseFloat(e.target.value) || 0})}
                  />
                </div>
                <div>
                  <Label htmlFor="due-date">Due Date</Label>
                  <Input
                    id="due-date"
                    type="date"
                    value={newAccount.dueDate}
                    onChange={(e) => setNewAccount({...newAccount, dueDate: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="status">Status</Label>
                  <select
                    id="status"
                    className="w-full p-2 border rounded"
                    value={newAccount.status}
                    onChange={(e) => setNewAccount({...newAccount, status: e.target.value as any})}
                  >
                    <option value="PENDING">Pending</option>
                    <option value="PAID">Paid</option>
                    <option value="OVERDUE">Overdue</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
                  <Button onClick={handleAddAccount}>Add</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <button
                  type="button"
                  onClick={() => handleSort('id')}
                  className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                >
                  ID
                  <SortIcon col="id" sortKey={sortKey} sortDir={sortDir} />
                </button>
              </TableHead>
              {isReceivable ? (
                <>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => handleSort('partyId')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                    >
                      Customer ID
                      <SortIcon col="partyId" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => handleSort('docId')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                    >
                      Invoice ID
                      <SortIcon col="docId" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </TableHead>
                </>
              ) : (
                <>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => handleSort('partyId')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                    >
                      Supplier ID
                      <SortIcon col="partyId" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => handleSort('docId')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                    >
                      Purchase Order ID
                      <SortIcon col="docId" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </TableHead>
                </>
              )}
              <TableHead className="text-right">
                <button
                  type="button"
                  onClick={() => handleSort('amount')}
                  className="group flex items-center justify-end gap-1 ml-auto hover:text-foreground transition-colors font-semibold"
                >
                  Amount (Rs.)
                  <SortIcon col="amount" sortKey={sortKey} sortDir={sortDir} />
                </button>
              </TableHead>
              <TableHead>
                <button
                  type="button"
                  onClick={() => handleSort('dueDate')}
                  className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                >
                  Due Date
                  <SortIcon col="dueDate" sortKey={sortKey} sortDir={sortDir} />
                </button>
              </TableHead>
              <TableHead>
                <button
                  type="button"
                  onClick={() => handleSort('status')}
                  className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                >
                  Status
                  <SortIcon col="status" sortKey={sortKey} sortDir={sortDir} />
                </button>
              </TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedAccounts.map((account) => (
              <TableRow key={account.id}>
                <TableCell>{account.id}</TableCell>
                {isReceivable ? (
                  <>
                    <TableCell>{(account as AccountReceivable).customerId}</TableCell>
                    <TableCell>{(account as AccountReceivable).invoiceId || 'N/A'}</TableCell>
                  </>
                ) : (
                  <>
                    <TableCell>{(account as AccountPayable).supplierId}</TableCell>
                    <TableCell>{(account as AccountPayable).purchaseOrderId || 'N/A'}</TableCell>
                  </>
                )}
                <TableCell className="text-right font-mono">{(account.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                <TableCell>{account.dueDate ? new Date(account.dueDate).toLocaleDateString() : 'N/A'}</TableCell>
                <TableCell>
                  <Badge className={getStatusColor(account.status)}>
                    {account.status}
                  </Badge>
                  {isOverdue(account.dueDate, account.status) && (
                    <Badge variant="destructive" className="ml-2">Overdue</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEditDialog(account)}>Edit</Button>
                    <Button variant="outline" size="sm" onClick={() => handleDeleteAccount(account.id)}>Delete</Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit {isReceivable ? 'Account Receivable' : 'Account Payable'}</DialogTitle>
          </DialogHeader>
          {editingAccount && (
            <div className="space-y-4">
              {isReceivable ? (
                <>
                  <div>
                    <Label htmlFor="edit-customer-id">Customer ID</Label>
                    <Input
                      id="edit-customer-id"
                      value={(editingAccount as AccountReceivable).customerId}
                      onChange={(e) => setEditingAccount({...editingAccount, customerId: e.target.value} as AccountReceivable)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-invoice-id">Invoice ID</Label>
                    <Input
                      id="edit-invoice-id"
                      value={(editingAccount as AccountReceivable).invoiceId || ''}
                      onChange={(e) => setEditingAccount({...editingAccount, invoiceId: e.target.value} as AccountReceivable)}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <Label htmlFor="edit-supplier-id">Supplier ID</Label>
                    <Input
                      id="edit-supplier-id"
                      value={(editingAccount as AccountPayable).supplierId}
                      onChange={(e) => setEditingAccount({...editingAccount, supplierId: e.target.value} as AccountPayable)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-purchase-order-id">Purchase Order ID</Label>
                    <Input
                      id="edit-purchase-order-id"
                      value={(editingAccount as AccountPayable).purchaseOrderId || ''}
                      onChange={(e) => setEditingAccount({...editingAccount, purchaseOrderId: e.target.value} as AccountPayable)}
                    />
                  </div>
                </>
              )}
              <div>
                <Label htmlFor="edit-amount">Amount</Label>
                <Input
                  id="edit-amount"
                  type="number"
                  value={editingAccount.amount}
                  onChange={(e) => setEditingAccount({...editingAccount, amount: parseFloat(e.target.value) || 0})}
                />
              </div>
              <div>
                <Label htmlFor="edit-due-date">Due Date</Label>
                <Input
                  id="edit-due-date"
                  type="date"
                  value={editingAccount.dueDate || ''}
                  onChange={(e) => setEditingAccount({...editingAccount, dueDate: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="edit-status">Status</Label>
                <select
                  id="edit-status"
                  className="w-full p-2 border rounded"
                  value={editingAccount.status}
                  onChange={(e) => setEditingAccount({...editingAccount, status: e.target.value as any})}
                >
                  <option value="PENDING">Pending</option>
                  <option value="PAID">Paid</option>
                  <option value="OVERDUE">Overdue</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>Cancel</Button>
                <Button onClick={handleUpdateAccount}>Update</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}