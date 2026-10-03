'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Customer } from '@/lib/types';
import { PricingTier } from '@/lib/pricing-types';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

type SortKey = 'name' | 'contact' | 'address' | 'email' | 'pricingTier' | 'creditLimit' | 'currentBalance';
type SortDir = 'asc' | 'desc' | null;

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey | null; sortDir: SortDir }) {
  if (sortKey !== col) return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300 group-hover:text-slate-500 transition-colors" />;
  if (sortDir === 'asc')  return <ArrowUp   className="inline ml-1 h-3 w-3 text-blue-500" />;
  if (sortDir === 'desc') return <ArrowDown  className="inline ml-1 h-3 w-3 text-blue-500" />;
  return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300" />;
}

export function CustomerList() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [tiers, setTiers] = useState<PricingTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey | null>('name');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    contact: '',
    address: '',
    email: '',
    creditLimit: 0,
    pricingTierId: ''
  });
  const { toast } = useToast();

  const handleSort = (key: SortKey) => {
    setSortKey(prev => {
      if (prev !== key) { setSortDir('asc'); return key; }
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc');
      return prev;
    });
  };

  const fetchTiers = async () => {
    try {
      const res = await fetch('/api/pricing/tiers');
      if (res.ok) {
        const json = await res.json();
        const tierList = Array.isArray(json) ? json : (Array.isArray(json?.data) ? json.data : []);
        setTiers(tierList);
      }
    } catch (e) {
      console.error('Failed to fetch pricing tiers', e);
    }
  };

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/customers');
      if (response.ok) {
        const data = await response.json();
        setCustomers(Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []));
      } else {
        throw new Error('Failed to fetch customers');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch customers',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
    fetchTiers();
  }, []);

  const handleAddCustomer = async () => {
    try {
      const response = await fetch('/api/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newCustomer)
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Customer added successfully'
        });
        setIsAddDialogOpen(false);
        setNewCustomer({
          name: '',
          contact: '',
          address: '',
          email: '',
          creditLimit: 0,
          pricingTierId: ''
        });
        fetchCustomers();
      } else {
        throw new Error('Failed to add customer');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add customer',
        variant: 'destructive'
      });
    }
  };

  const handleUpdateCustomer = async () => {
    if (!editingCustomer) return;

    try {
      const response = await fetch('/api/customers', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(editingCustomer)
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Customer updated successfully'
        });
        setIsEditDialogOpen(false);
        setEditingCustomer(null);
        fetchCustomers();
      } else {
        throw new Error('Failed to update customer');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update customer',
        variant: 'destructive'
      });
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    try {
      const response = await fetch(`/api/customers?id=${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Customer deleted successfully'
        });
        fetchCustomers();
      } else {
        throw new Error('Failed to delete customer');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete customer',
        variant: 'destructive'
      });
    }
  };

  const openEditDialog = (customer: Customer) => {
    setEditingCustomer(customer);
    setIsEditDialogOpen(true);
  };

  if (loading) {
    return <div>Loading customers...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          <span>Customer Management</span>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="default">Add Customer</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Customer</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="customer-name" className="text-right">
                    Name
                  </Label>
                  <Input
                    id="customer-name"
                    value={newCustomer.name}
                    onChange={(e) => setNewCustomer({...newCustomer, name: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="customer-contact" className="text-right">
                    Contact
                  </Label>
                  <Input
                    id="customer-contact"
                    value={newCustomer.contact}
                    onChange={(e) => setNewCustomer({...newCustomer, contact: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="customer-address" className="text-right">
                    Address
                  </Label>
                  <Input
                    id="customer-address"
                    value={newCustomer.address}
                    onChange={(e) => setNewCustomer({...newCustomer, address: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="customer-email" className="text-right">
                    Email
                  </Label>
                  <Input
                    id="customer-email"
                    type="email"
                    value={newCustomer.email}
                    onChange={(e) => setNewCustomer({...newCustomer, email: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="customer-tier" className="text-right">
                    Pricing Tier
                  </Label>
                  <div className="col-span-3">
                    <Select
                      value={newCustomer.pricingTierId || 'none'}
                      onValueChange={(val) => setNewCustomer({...newCustomer, pricingTierId: val === 'none' ? '' : val})}
                    >
                      <SelectTrigger id="customer-tier">
                        <SelectValue placeholder="Standard / Default" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Standard / Default</SelectItem>
                        {(tiers || []).map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name} ({t.discountPercentage > 0 ? `${t.discountPercentage}% off` : t.discountPercentage < 0 ? `${Math.abs(t.discountPercentage)}% markup` : 'Base'})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="customer-credit-limit" className="text-right">
                    Credit Limit
                  </Label>
                  <Input
                    id="customer-credit-limit"
                    type="number"
                    value={newCustomer.creditLimit}
                    onChange={(e) => setNewCustomer({...newCustomer, creditLimit: parseFloat(e.target.value) || 0})}
                    className="col-span-3"
                  />
                </div>
                <Button onClick={handleAddCustomer}>Add Customer</Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {customers.length === 0 ? (
          <p>No customers found.</p>
        ) : (
          (() => {
            const sortedCustomers = [...customers].sort((a, b) => {
              if (!sortKey || !sortDir) return 0;
              const dir = sortDir === 'asc' ? 1 : -1;
              switch (sortKey) {
                case 'name': return dir * a.name.localeCompare(b.name);
                case 'contact': return dir * (a.contact || '').localeCompare(b.contact || '');
                case 'address': return dir * (a.address || '').localeCompare(b.address || '');
                case 'email': return dir * (a.email || '').localeCompare(b.email || '');
                case 'pricingTier': {
                  const tA = (tiers || []).find(t => t.id === a.pricingTierId)?.name || '';
                  const tB = (tiers || []).find(t => t.id === b.pricingTierId)?.name || '';
                  return dir * tA.localeCompare(tB);
                }
                case 'creditLimit': return dir * ((a.creditLimit || 0) - (b.creditLimit || 0));
                case 'currentBalance': return dir * ((a.currentBalance || 0) - (b.currentBalance || 0));
                default: return 0;
              }
            });

            return (
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 border-b border-slate-100">
                    {([
                      { key: 'name' as SortKey, label: 'Name' },
                      { key: 'contact' as SortKey, label: 'Contact' },
                      { key: 'address' as SortKey, label: 'Address' },
                      { key: 'email' as SortKey, label: 'Email' },
                      { key: 'pricingTier' as SortKey, label: 'Pricing Tier' },
                      { key: 'creditLimit' as SortKey, label: 'Credit Limit (Rs.)' },
                      { key: 'currentBalance' as SortKey, label: 'Current Balance (Rs.)' },
                    ] as { key: SortKey; label: string }[]).map(col => (
                      <TableHead
                        key={col.key}
                        onClick={() => handleSort(col.key)}
                        className={`group cursor-pointer select-none whitespace-nowrap hover:text-blue-600 transition-colors ${
                          sortKey === col.key ? 'text-blue-600 bg-blue-50/60 font-bold' : ''
                        }`}
                      >
                        {col.label}
                        <SortIcon col={col.key} sortKey={sortKey} sortDir={sortDir} />
                      </TableHead>
                    ))}
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedCustomers.map((customer) => (
                    <TableRow key={customer.id}>
                      <TableCell className="font-medium">{customer.name}</TableCell>
                      <TableCell>{customer.contact || 'N/A'}</TableCell>
                      <TableCell>{customer.address || 'N/A'}</TableCell>
                      <TableCell>{customer.email || 'N/A'}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-secondary text-secondary-foreground">
                          {(tiers || []).find(t => t.id === customer.pricingTierId)?.name || 'Default (Retail)'}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-right">{(customer.creditLimit || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                      <TableCell className="font-mono text-right">{(customer.currentBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => openEditDialog(customer)}
                          >
                            Edit
                          </Button>
                          <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={() => handleDeleteCustomer(customer.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            );
          })()
        )}
      </CardContent>

      {/* Edit Customer Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Customer</DialogTitle>
          </DialogHeader>
          {editingCustomer && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-customer-name" className="text-right">
                  Name
                </Label>
                <Input
                  id="edit-customer-name"
                  value={editingCustomer.name}
                  onChange={(e) => setEditingCustomer({...editingCustomer, name: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-customer-contact" className="text-right">
                  Contact
                </Label>
                <Input
                  id="edit-customer-contact"
                  value={editingCustomer.contact || ''}
                  onChange={(e) => setEditingCustomer({...editingCustomer, contact: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-customer-address" className="text-right">
                  Address
                </Label>
                <Input
                  id="edit-customer-address"
                  value={editingCustomer.address || ''}
                  onChange={(e) => setEditingCustomer({...editingCustomer, address: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-customer-email" className="text-right">
                  Email
                </Label>
                <Input
                  id="edit-customer-email"
                  type="email"
                  value={editingCustomer.email || ''}
                  onChange={(e) => setEditingCustomer({...editingCustomer, email: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-customer-tier" className="text-right">
                  Pricing Tier
                </Label>
                <div className="col-span-3">
                  <Select
                    value={editingCustomer.pricingTierId || 'none'}
                    onValueChange={(val) => setEditingCustomer({...editingCustomer, pricingTierId: val === 'none' ? undefined : val})}
                  >
                    <SelectTrigger id="edit-customer-tier">
                      <SelectValue placeholder="Standard / Default" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Standard / Default</SelectItem>
                      {(tiers || []).map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name} ({t.discountPercentage > 0 ? `${t.discountPercentage}% off` : t.discountPercentage < 0 ? `${Math.abs(t.discountPercentage)}% markup` : 'Base'})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-customer-credit-limit" className="text-right">
                  Credit Limit
                </Label>
                <Input
                  id="edit-customer-credit-limit"
                  type="number"
                  value={editingCustomer.creditLimit || 0}
                  onChange={(e) => setEditingCustomer({...editingCustomer, creditLimit: parseFloat(e.target.value) || 0})}
                  className="col-span-3"
                />
              </div>
              <Button onClick={handleUpdateCustomer}>Update Customer</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}