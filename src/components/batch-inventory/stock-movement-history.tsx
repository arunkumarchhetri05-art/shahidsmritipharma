'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { StockMovement } from '@/lib/types';

interface StockMovementHistoryProps {
  medicineId?: string;
}

export function StockMovementHistory({ medicineId }: StockMovementHistoryProps) {
  const [movements, setMovements] = useState<(StockMovement & { medicineName?: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchMovements = async () => {
    try {
      setLoading(true);
      const url = medicineId 
        ? `/api/reports?type=stock-movements&medicineId=${medicineId}`
        : '/api/reports?type=stock-movements';
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setMovements(data);
      } else {
        throw new Error('Failed to fetch stock movements');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch stock movement history',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMovements();
  }, [medicineId]);

  const getMovementTypeColor = (type: string) => {
    switch (type) {
      case 'IN': return 'bg-green-100 text-green-800';
      case 'OUT': return 'bg-red-100 text-red-800';
      case 'ADJUSTMENT': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getReferenceTypeColor = (type?: string) => {
    switch (type) {
      case 'SALE': return 'bg-blue-100 text-blue-800';
      case 'PURCHASE': return 'bg-purple-100 text-purple-800';
      case 'ADJUSTMENT': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return <div>Loading stock movement history...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Stock Movement History</CardTitle>
      </CardHeader>
      <CardContent>
        {movements.length === 0 ? (
          <p>No stock movements found.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {!medicineId && <TableHead>Medicine</TableHead>}
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead className="text-right">Cost Price (Rs.)</TableHead>
                <TableHead className="text-right">Selling Price (Rs.)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.map((movement) => (
                <TableRow key={movement.id}>
                  {!medicineId && <TableCell>{movement.medicineName}</TableCell>}
                  <TableCell>
                    {movement.createdAt 
                      ? new Date(movement.createdAt).toLocaleDateString() 
                      : 'N/A'}
                  </TableCell>
                  <TableCell>
                    <Badge className={getMovementTypeColor(movement.movementType)}>
                      {movement.movementType}
                    </Badge>
                  </TableCell>
                  <TableCell>{movement.quantity}</TableCell>
                  <TableCell>
                    {movement.referenceType && (
                      <Badge className={getReferenceTypeColor(movement.referenceType)}>
                        {movement.referenceType} {movement.referenceId}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {movement.costPrice != null && !isNaN(Number(movement.costPrice))
                      ? Number(movement.costPrice).toFixed(2) 
                      : 'N/A'}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {movement.sellingPrice != null && !isNaN(Number(movement.sellingPrice))
                      ? Number(movement.sellingPrice).toFixed(2) 
                      : 'N/A'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}