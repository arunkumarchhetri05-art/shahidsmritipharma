'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { SerialNumber } from '@/lib/types';

interface SerialNumberManagerProps {
  medicineId: string;
  medicineName: string;
}

export function SerialNumberManager({ medicineId, medicineName }: SerialNumberManagerProps) {
  const [serialNumbers, setSerialNumbers] = useState<SerialNumber[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isBulkAddDialogOpen, setIsBulkAddDialogOpen] = useState(false);
  const [newSerialNumber, setNewSerialNumber] = useState({
    serialNumber: '',
    warrantyExpiryDate: '',
    supplierId: '',
    location: ''
  });
  const [bulkSerialNumbers, setBulkSerialNumbers] = useState('');
  const { toast } = useToast();

  const fetchSerialNumbers = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/serial-numbers?medicineId=${medicineId}`);
      if (response.ok) {
        const data = await response.json();
        setSerialNumbers(data);
      } else {
        throw new Error('Failed to fetch serial numbers');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch serial numbers',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (medicineId) {
      fetchSerialNumbers();
    }
  }, [medicineId]);

  const handleAddSerialNumber = async () => {
    try {
      const response = await fetch('/api/serial-numbers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          medicineId,
          ...newSerialNumber
        })
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Serial number added successfully'
        });
        setIsAddDialogOpen(false);
        setNewSerialNumber({
          serialNumber: '',
          warrantyExpiryDate: '',
          supplierId: '',
          location: ''
        });
        fetchSerialNumbers();
      } else {
        throw new Error('Failed to add serial number');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add serial number',
        variant: 'destructive'
      });
    }
  };

  const handleBulkAddSerialNumbers = async () => {
    try {
      const serials = bulkSerialNumbers
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .map(serial => ({
          medicineId,
          serialNumber: serial,
          status: 'IN_STOCK'
        }));

      const response = await fetch('/api/serial-numbers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(serials)
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: `${serials.length} serial numbers added successfully`
        });
        setIsBulkAddDialogOpen(false);
        setBulkSerialNumbers('');
        fetchSerialNumbers();
      } else {
        throw new Error('Failed to add serial numbers');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add serial numbers',
        variant: 'destructive'
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'IN_STOCK': return 'bg-green-100 text-green-800';
      case 'SOLD': return 'bg-blue-100 text-blue-800';
      case 'RETURNED': return 'bg-yellow-100 text-yellow-800';
      case 'DAMAGED': return 'bg-red-100 text-red-800';
      case 'EXPIRED': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const isWarrantyExpired = (warrantyExpiryDate?: string) => {
    if (!warrantyExpiryDate) return false;
    return new Date(warrantyExpiryDate) < new Date();
  };

  if (loading) {
    return <div>Loading serial numbers...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          <span>Serial Numbers for {medicineName}</span>
          <div className="space-x-2">
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="default">Add Serial Number</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Serial Number</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="serialNumber" className="text-right">
                      Serial Number
                    </Label>
                    <Input
                      id="serialNumber"
                      value={newSerialNumber.serialNumber}
                      onChange={(e) => setNewSerialNumber({...newSerialNumber, serialNumber: e.target.value})}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="warrantyExpiry" className="text-right">
                      Warranty Expiry
                    </Label>
                    <Input
                      id="warrantyExpiry"
                      type="date"
                      value={newSerialNumber.warrantyExpiryDate}
                      onChange={(e) => setNewSerialNumber({...newSerialNumber, warrantyExpiryDate: e.target.value})}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="supplierId" className="text-right">
                      Supplier ID
                    </Label>
                    <Input
                      id="supplierId"
                      value={newSerialNumber.supplierId}
                      onChange={(e) => setNewSerialNumber({...newSerialNumber, supplierId: e.target.value})}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="location" className="text-right">
                      Location
                    </Label>
                    <Input
                      id="location"
                      value={newSerialNumber.location}
                      onChange={(e) => setNewSerialNumber({...newSerialNumber, location: e.target.value})}
                      className="col-span-3"
                    />
                  </div>
                  <Button onClick={handleAddSerialNumber}>Add Serial Number</Button>
                </div>
              </DialogContent>
            </Dialog>
            
            <Dialog open={isBulkAddDialogOpen} onOpenChange={setIsBulkAddDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="secondary">Bulk Add</Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Bulk Add Serial Numbers</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="bulkSerials" className="text-right">
                      Serial Numbers
                    </Label>
                    <Textarea
                      id="bulkSerials"
                      placeholder="Enter one serial number per line"
                      value={bulkSerialNumbers}
                      onChange={(e) => setBulkSerialNumbers(e.target.value)}
                      className="col-span-3 h-64"
                    />
                  </div>
                  <Button onClick={handleBulkAddSerialNumbers}>Add Serial Numbers</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {serialNumbers.length === 0 ? (
          <p>No serial numbers found for this medicine.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Serial Number</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Received Date</TableHead>
                <TableHead>Warranty Expiry</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Location</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {serialNumbers.map((serial) => (
                <TableRow key={serial.id}>
                  <TableCell className="font-mono">{serial.serialNumber}</TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(serial.status)}>
                      {serial.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {serial.receivedDate 
                      ? new Date(serial.receivedDate).toLocaleDateString() 
                      : 'N/A'}
                  </TableCell>
                  <TableCell>
                    {serial.warrantyExpiryDate ? (
                      <span className={isWarrantyExpired(serial.warrantyExpiryDate) ? 'text-red-500' : ''}>
                        {new Date(serial.warrantyExpiryDate).toLocaleDateString()}
                        {isWarrantyExpired(serial.warrantyExpiryDate) && ' (Expired)'}
                      </span>
                    ) : 'N/A'}
                  </TableCell>
                  <TableCell>{serial.supplierId || 'N/A'}</TableCell>
                  <TableCell>{serial.location || 'N/A'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}