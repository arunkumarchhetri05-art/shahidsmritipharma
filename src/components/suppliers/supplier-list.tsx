'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Supplier } from '@/lib/types';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

type SortKey = 'name' | 'pan' | 'contact' | 'address' | 'email';
type SortDir = 'asc' | 'desc' | null;

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey | null; sortDir: SortDir }) {
  if (sortKey !== col) return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300 group-hover:text-slate-500 transition-colors" />;
  if (sortDir === 'asc')  return <ArrowUp   className="inline ml-1 h-3 w-3 text-blue-500" />;
  if (sortDir === 'desc') return <ArrowDown  className="inline ml-1 h-3 w-3 text-blue-500" />;
  return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300" />;
}

export function SupplierList() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey | null>('name');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [newSupplier, setNewSupplier] = useState({
    name: '',
    pan: '',
    contact: '',
    address: '',
    email: ''
  });
  const { toast } = useToast();

  const handleSort = (key: SortKey) => {
    setSortKey(prev => {
      if (prev !== key) { setSortDir('asc'); return key; }
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc');
      return prev;
    });
  };

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/suppliers');
      if (response.ok) {
        const data = await response.json();
        setSuppliers(data);
      } else {
        throw new Error('Failed to fetch suppliers');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch suppliers',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const handleAddSupplier = async () => {
    try {
      const response = await fetch('/api/suppliers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newSupplier)
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Supplier added successfully'
        });
        setIsAddDialogOpen(false);
        setNewSupplier({
          name: '',
          pan: '',
          contact: '',
          address: '',
          email: ''
        });
        fetchSuppliers();
      } else {
        throw new Error('Failed to add supplier');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add supplier',
        variant: 'destructive'
      });
    }
  };

  const handleUpdateSupplier = async () => {
    if (!editingSupplier) return;

    try {
      const response = await fetch('/api/suppliers', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(editingSupplier)
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Supplier updated successfully'
        });
        setIsEditDialogOpen(false);
        setEditingSupplier(null);
        fetchSuppliers();
      } else {
        throw new Error('Failed to update supplier');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update supplier',
        variant: 'destructive'
      });
    }
  };

  const handleDeleteSupplier = async (id: string) => {
    try {
      const response = await fetch(`/api/suppliers?id=${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Supplier deleted successfully'
        });
        fetchSuppliers();
      } else {
        throw new Error('Failed to delete supplier');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete supplier',
        variant: 'destructive'
      });
    }
  };

  const openEditDialog = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setIsEditDialogOpen(true);
  };

  if (loading) {
    return <div>Loading suppliers...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          <span>Supplier Management</span>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="default">Add Supplier</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Supplier</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="name" className="text-right">
                    Name
                  </Label>
                  <Input
                    id="name"
                    value={newSupplier.name}
                    onChange={(e) => setNewSupplier({...newSupplier, name: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="pan" className="text-right">
                    PAN
                  </Label>
                  <Input
                    id="pan"
                    value={newSupplier.pan}
                    onChange={(e) => setNewSupplier({...newSupplier, pan: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="contact" className="text-right">
                    Contact
                  </Label>
                  <Input
                    id="contact"
                    value={newSupplier.contact}
                    onChange={(e) => setNewSupplier({...newSupplier, contact: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="address" className="text-right">
                    Address
                  </Label>
                  <Input
                    id="address"
                    value={newSupplier.address}
                    onChange={(e) => setNewSupplier({...newSupplier, address: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="email" className="text-right">
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={newSupplier.email}
                    onChange={(e) => setNewSupplier({...newSupplier, email: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <Button onClick={handleAddSupplier}>Add Supplier</Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {suppliers.length === 0 ? (
          <p>No suppliers found.</p>
        ) : (
          (() => {
            const sortedSuppliers = [...suppliers].sort((a, b) => {
              if (!sortKey || !sortDir) return 0;
              const dir = sortDir === 'asc' ? 1 : -1;
              switch (sortKey) {
                case 'name': return dir * a.name.localeCompare(b.name);
                case 'pan': return dir * (a.pan || '').localeCompare(b.pan || '');
                case 'contact': return dir * (a.contact || '').localeCompare(b.contact || '');
                case 'address': return dir * (a.address || '').localeCompare(b.address || '');
                case 'email': return dir * (a.email || '').localeCompare(b.email || '');
                default: return 0;
              }
            });

            return (
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 border-b border-slate-100">
                    {([
                      { key: 'name' as SortKey, label: 'Name' },
                      { key: 'pan' as SortKey, label: 'PAN' },
                      { key: 'contact' as SortKey, label: 'Contact' },
                      { key: 'address' as SortKey, label: 'Address' },
                      { key: 'email' as SortKey, label: 'Email' },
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
                  {sortedSuppliers.map((supplier) => (
                    <TableRow key={supplier.id}>
                      <TableCell className="font-medium">{supplier.name}</TableCell>
                      <TableCell className="font-mono text-xs">{supplier.pan || 'N/A'}</TableCell>
                      <TableCell>{supplier.contact || 'N/A'}</TableCell>
                      <TableCell>{supplier.address || 'N/A'}</TableCell>
                      <TableCell>{supplier.email || 'N/A'}</TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => openEditDialog(supplier)}
                          >
                            Edit
                          </Button>
                          <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={() => handleDeleteSupplier(supplier.id)}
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

      {/* Edit Supplier Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Supplier</DialogTitle>
          </DialogHeader>
          {editingSupplier && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-name" className="text-right">
                  Name
                </Label>
                <Input
                  id="edit-name"
                  value={editingSupplier.name}
                  onChange={(e) => setEditingSupplier({...editingSupplier, name: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-pan" className="text-right">
                  PAN
                </Label>
                <Input
                  id="edit-pan"
                  value={editingSupplier.pan || ''}
                  onChange={(e) => setEditingSupplier({...editingSupplier, pan: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-contact" className="text-right">
                  Contact
                </Label>
                <Input
                  id="edit-contact"
                  value={editingSupplier.contact || ''}
                  onChange={(e) => setEditingSupplier({...editingSupplier, contact: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-address" className="text-right">
                  Address
                </Label>
                <Input
                  id="edit-address"
                  value={editingSupplier.address || ''}
                  onChange={(e) => setEditingSupplier({...editingSupplier, address: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-email" className="text-right">
                  Email
                </Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editingSupplier.email || ''}
                  onChange={(e) => setEditingSupplier({...editingSupplier, email: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <Button onClick={handleUpdateSupplier}>Update Supplier</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}