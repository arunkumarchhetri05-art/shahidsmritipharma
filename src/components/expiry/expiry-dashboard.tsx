"use client";

import { useState, useEffect } from 'react';
import { useLanguage } from '@/hooks/use-language';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  Calendar, 
  AlertTriangle, 
  CheckCircle, 
  Trash2, 
  RefreshCw,
  Clock
} from 'lucide-react';
import { format } from 'date-fns';

interface ExpiredBatch {
  id: number;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  location: string;
}

interface ExpiringSoonBatch {
  id: number;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: string;
  daysUntilExpiry: number;
  quantity: number;
  location: string;
}

export function ExpiryDashboard() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [expiredBatches, setExpiredBatches] = useState<ExpiredBatch[]>([]);
  const [expiringSoonBatches, setExpiringSoonBatches] = useState<ExpiringSoonBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState(false);

  const fetchExpiryData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/expiry-management');
      if (response.ok) {
        const data = await response.json();
        setExpiredBatches(data.expired);
        setExpiringSoonBatches(data.expiringSoon);
      } else {
        throw new Error('Failed to fetch expiry data');
      }
    } catch (error) {
      console.error('Error fetching expiry data:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch expiry data"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpiryData();
  }, []);

  const handleRemoveExpired = async () => {
    if (!confirm('Are you sure you want to remove all expired batches from inventory? This action cannot be undone.')) {
      return;
    }

    try {
      setRemoving(true);
      const response = await fetch('/api/expiry-management/remove-expired', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Success",
          description: data.message
        });
        fetchExpiryData();
      } else {
        throw new Error('Failed to remove expired batches');
      }
    } catch (error) {
      console.error('Error removing expired batches:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to remove expired batches"
      });
    } finally {
      setRemoving(false);
    }
  };

  const getExpiryBadge = (days: number) => {
    if (days <= 0) {
      return <Badge variant="destructive"><AlertTriangle className="mr-1 h-3 w-3" /> Expired</Badge>;
    } else if (days <= 7) {
      return <Badge variant="destructive"><AlertTriangle className="mr-1 h-3 w-3" /> Critical</Badge>;
    } else if (days <= 30) {
      return <Badge variant="secondary"><Clock className="mr-1 h-3 w-3" /> Soon</Badge>;
    }
    return <Badge variant="default"><CheckCircle className="mr-1 h-3 w-3" /> Active</Badge>;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Alerts */}
      {(expiredBatches.length > 0 || expiringSoonBatches.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {expiredBatches.length > 0 && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Expired Items</AlertTitle>
              <AlertDescription>
                You have {expiredBatches.length} expired batches that should be removed from inventory.
              </AlertDescription>
            </Alert>
          )}
          
          {expiringSoonBatches.length > 0 && (
            <Alert>
              <Clock className="h-4 w-4" />
              <AlertTitle>Expiring Soon</AlertTitle>
              <AlertDescription>
                You have {expiringSoonBatches.length} batches expiring within 30 days.
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      {/* Action Bar */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Expiry Management</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchExpiryData}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          {expiredBatches.length > 0 && (
            <Button 
              variant="destructive" 
              onClick={handleRemoveExpired}
              disabled={removing}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {removing ? 'Removing...' : 'Remove Expired'}
            </Button>
          )}
        </div>
      </div>

      {/* Expired Items */}
      {expiredBatches.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="mr-2 h-5 w-5 text-red-500" />
              Expired Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Expiry Date</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expiredBatches.map((batch) => (
                  <TableRow key={batch.id}>
                    <TableCell className="font-medium">{batch.medicineName}</TableCell>
                    <TableCell>{batch.batchNumber}</TableCell>
                    <TableCell>{format(new Date(batch.expiryDate), 'MMM dd, yyyy')}</TableCell>
                    <TableCell>{batch.quantity}</TableCell>
                    <TableCell>{batch.location || 'N/A'}</TableCell>
                    <TableCell>{getExpiryBadge(0)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Expiring Soon Items */}
      {expiringSoonBatches.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Clock className="mr-2 h-5 w-5" />
              Expiring Soon (Within 30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Expiry Date</TableHead>
                  <TableHead>Days Left</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expiringSoonBatches.map((batch) => (
                  <TableRow key={batch.id}>
                    <TableCell className="font-medium">{batch.medicineName}</TableCell>
                    <TableCell>{batch.batchNumber}</TableCell>
                    <TableCell>{format(new Date(batch.expiryDate), 'MMM dd, yyyy')}</TableCell>
                    <TableCell>
                      <span className={batch.daysUntilExpiry <= 7 ? "text-red-500 font-bold" : ""}>
                        {batch.daysUntilExpiry} days
                      </span>
                    </TableCell>
                    <TableCell>{batch.quantity}</TableCell>
                    <TableCell>{batch.location || 'N/A'}</TableCell>
                    <TableCell>{getExpiryBadge(batch.daysUntilExpiry)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* No Expiry Items */}
      {expiredBatches.length === 0 && expiringSoonBatches.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Expiry Issues</h3>
            <p className="text-muted-foreground text-center">
              All items in your inventory are within their expiry dates.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}