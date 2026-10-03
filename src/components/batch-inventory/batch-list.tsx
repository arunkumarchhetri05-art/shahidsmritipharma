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
import { BatchInventory } from '@/lib/types';
import { SerialNumberManager } from '@/components/inventory/serial-number-manager';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

type SortKey = 'batchNumber' | 'expiryDate' | 'quantity' | 'costPrice' | 'supplierId' | 'location';
type SortDir = 'asc' | 'desc' | null;

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey | null; sortDir: SortDir }) {
  if (sortKey !== col) return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300 group-hover:text-slate-500 transition-colors" />;
  if (sortDir === 'asc')  return <ArrowUp   className="inline ml-1 h-3 w-3 text-blue-500" />;
  if (sortDir === 'desc') return <ArrowDown  className="inline ml-1 h-3 w-3 text-blue-500" />;
  return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300" />;
}

interface BatchListProps {
  medicineId: string;
  medicineName: string;
}

export function BatchList({ medicineId, medicineName }: BatchListProps) {
  const [batches, setBatches] = useState<BatchInventory[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newBatch, setNewBatch] = useState({
    batchNumber: '',
    expiryDate: '',
    quantity: 0,
    costPrice: 0,
    supplierId: '',
    location: ''
  });
  const { toast } = useToast();

  const handleSort = (key: SortKey) => {
    setSortKey(prev => {
      if (prev !== key) { setSortDir('asc'); return key; }
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc');
      return prev;
    });
  };

  const fetchBatches = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/batch-inventory?medicineId=${medicineId}&sort=fifo`);
      if (response.ok) {
        const data = await response.json();
        setBatches(data);
      } else {
        throw new Error('Failed to fetch batches');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch batch information',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (medicineId) {
      fetchBatches();
    }
  }, [medicineId]);

  const handleAddBatch = async () => {
    try {
      const response = await fetch('/api/batch-inventory', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          medicineId,
          ...newBatch
        })
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Batch added successfully'
        });
        setIsAddDialogOpen(false);
        setNewBatch({
          batchNumber: '',
          expiryDate: '',
          quantity: 0,
          costPrice: 0,
          supplierId: '',
          location: ''
        });
        fetchBatches();
      } else {
        throw new Error('Failed to add batch');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add batch',
        variant: 'destructive'
      });
    }
  };

  const isExpired = (expiryDate?: string) => {
    if (!expiryDate) return false;
    return new Date(expiryDate) < new Date();
  };

  const isExpiringSoon = (expiryDate?: string) => {
    if (!expiryDate) return false;
    const expiry = new Date(expiryDate);
    const today = new Date();
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = diffTime / (1000 * 60 * 60 * 24);
    return diffDays <= 30 && diffDays > 0;
  };

  if (loading) {
    return <div>Loading batch information...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex justify-between items-center">
            <span>Batch Inventory for {medicineName}</span>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="default">Add Batch</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Batch</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="batchNumber" className="text-right">
                      Batch Number
                    </Label>
                    <Input
                      id="batchNumber"
                      value={newBatch.batchNumber}
                      onChange={(e) => setNewBatch({...newBatch, batchNumber: e.target.value})}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="expiryDate" className="text-right">
                      Expiry Date
                    </Label>
                    <Input
                      id="expiryDate"
                      type="date"
                      value={newBatch.expiryDate}
                      onChange={(e) => setNewBatch({...newBatch, expiryDate: e.target.value})}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="quantity" className="text-right">
                      Quantity
                    </Label>
                    <Input
                      id="quantity"
                      type="number"
                      value={newBatch.quantity}
                      onChange={(e) => setNewBatch({...newBatch, quantity: parseInt(e.target.value) || 0})}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="costPrice" className="text-right">
                      Cost Price
                    </Label>
                    <Input
                      id="costPrice"
                      type="number"
                      step="0.01"
                      value={newBatch.costPrice}
                      onChange={(e) => setNewBatch({...newBatch, costPrice: parseFloat(e.target.value) || 0})}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="supplierId" className="text-right">
                      Supplier ID
                    </Label>
                    <Input
                      id="supplierId"
                      value={newBatch.supplierId}
                      onChange={(e) => setNewBatch({...newBatch, supplierId: e.target.value})}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="location" className="text-right">
                      Location
                    </Label>
                    <Input
                      id="location"
                      value={newBatch.location}
                      onChange={(e) => setNewBatch({...newBatch, location: e.target.value})}
                      className="col-span-3"
                    />
                  </div>
                  <Button onClick={handleAddBatch}>Add Batch</Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {batches.length === 0 ? (
            <p>No batches found for this medicine.</p>
          ) : (
            (() => {
              const sortedBatches = [...batches].sort((a, b) => {
                if (!sortKey || !sortDir) return 0;
                const dir = sortDir === 'asc' ? 1 : -1;
                switch (sortKey) {
                  case 'batchNumber': return dir * a.batchNumber.localeCompare(b.batchNumber);
                  case 'expiryDate': return dir * (new Date(a.expiryDate || 0).getTime() - new Date(b.expiryDate || 0).getTime());
                  case 'quantity': return dir * ((a.quantity || 0) - (b.quantity || 0));
                  case 'costPrice': return dir * ((Number(a.costPrice) || 0) - (Number(b.costPrice) || 0));
                  case 'supplierId': return dir * (a.supplierId || '').localeCompare(b.supplierId || '');
                  case 'location': return dir * (a.location || '').localeCompare(b.location || '');
                  default: return 0;
                }
              });

              return (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50 border-b border-slate-100">
                      {([
                        { key: 'batchNumber' as SortKey, label: 'Batch Number' },
                        { key: 'expiryDate'  as SortKey, label: 'Expiry Date' },
                        { key: 'quantity'    as SortKey, label: 'Quantity' },
                        { key: 'costPrice'   as SortKey, label: 'Cost Price (Rs.)' },
                        { key: 'supplierId'  as SortKey, label: 'Supplier' },
                        { key: 'location'    as SortKey, label: 'Location' },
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
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedBatches.map((batch) => (
                      <TableRow key={batch.id}>
                        <TableCell className="font-mono text-xs">{batch.batchNumber}</TableCell>
                        <TableCell>
                          {batch.expiryDate ? new Date(batch.expiryDate).toLocaleDateString() : 'N/A'}
                        </TableCell>
                        <TableCell className="font-bold">{batch.quantity}</TableCell>
                        <TableCell className="font-mono">{batch.costPrice != null && !isNaN(Number(batch.costPrice)) ? Number(batch.costPrice).toFixed(2) : '0.00'}</TableCell>
                        <TableCell>{batch.supplierId || 'N/A'}</TableCell>
                        <TableCell>{batch.location || 'N/A'}</TableCell>
                        <TableCell>
                          {isExpired(batch.expiryDate) ? (
                            <Badge variant="destructive">Expired</Badge>
                          ) : isExpiringSoon(batch.expiryDate) ? (
                            <Badge variant="secondary">Expiring Soon</Badge>
                          ) : (
                            <Badge variant="default">Active</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              );
            })()
          )}
        </CardContent>
      </Card>
      
      {/* Serial Number Management */}
      <SerialNumberManager medicineId={medicineId} medicineName={medicineName} />
    </div>
  );
}