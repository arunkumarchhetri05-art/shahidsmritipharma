'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { AuditTrailEntry } from '@/lib/db/audit-trail';

export function AuditTrailList() {
  const [entries, setEntries] = useState<AuditTrailEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    tableName: 'all',
    action: 'all',
    userId: ''
  });
  const [summary, setSummary] = useState<{ action: string; count: number }[]>([]);
  const { toast } = useToast();

  const fetchAuditTrail = async () => {
    try {
      setLoading(true);
      
      // Fetch audit trail entries
      let url = '/api/audit-trail?limit=100';
      if (filters.tableName && filters.tableName !== 'all') url += `&tableName=${filters.tableName}`;
      if (filters.action && filters.action !== 'all') url += `&action=${filters.action}`;
      if (filters.userId) url += `&userId=${filters.userId}`;
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setEntries(data);
      } else {
        throw new Error('Failed to fetch audit trail');
      }
      
      // Fetch summary
      const summaryResponse = await fetch('/api/audit-trail?action=summary');
      if (summaryResponse.ok) {
        const summaryData = await summaryResponse.json();
        setSummary(summaryData);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch audit trail',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditTrail();
  }, [filters]);

  const getActionColor = (action: string) => {
    switch (action) {
      case 'INSERT': return 'bg-green-100 text-green-800';
      case 'UPDATE': return 'bg-blue-100 text-blue-800';
      case 'DELETE': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return <div>Loading audit trail...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          <span>Audit Trail</span>
          <Button variant="outline" onClick={fetchAuditTrail}>
            Refresh
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div>
            <Label htmlFor="table-name">Table</Label>
            <Select value={filters.tableName} onValueChange={(value) => setFilters({...filters, tableName: value})}>
              <SelectTrigger>
                <SelectValue placeholder="Select table" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="medicines">Medicines</SelectItem>
                <SelectItem value="sales">Sales</SelectItem>
                <SelectItem value="purchase_orders">Purchase Orders</SelectItem>
                <SelectItem value="customers">Customers</SelectItem>
                <SelectItem value="suppliers">Suppliers</SelectItem>
                <SelectItem value="users">Users</SelectItem>
                <SelectItem value="all">All Tables</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Label htmlFor="action">Action</Label>
            <Select value={filters.action} onValueChange={(value) => setFilters({...filters, action: value})}>
              <SelectTrigger>
                <SelectValue placeholder="Select action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="INSERT">Insert</SelectItem>
                <SelectItem value="UPDATE">Update</SelectItem>
                <SelectItem value="DELETE">Delete</SelectItem>
                <SelectItem value="all">All Actions</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Label htmlFor="user-id">User ID</Label>
            <Input
              id="user-id"
              placeholder="Filter by user ID"
              value={filters.userId}
              onChange={(e) => setFilters({...filters, userId: e.target.value})}
            />
          </div>
        </div>
        
        {summary.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-2">Summary</h3>
            <div className="flex flex-wrap gap-2">
              {summary.map((item) => (
                <Badge key={item.action} className={getActionColor(item.action)}>
                  {item.action}: {item.count}
                </Badge>
              ))}
            </div>
          </div>
        )}
        
        {entries.length === 0 ? (
          <p className="text-muted-foreground">No audit trail entries found.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Table</TableHead>
                <TableHead>Record ID</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>
                    <div>{entry.userName || entry.userId || 'System'}</div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getActionColor(entry.action)}>
                      {entry.action}
                    </Badge>
                  </TableCell>
                  <TableCell>{entry.tableName}</TableCell>
                  <TableCell>{entry.recordId || 'N/A'}</TableCell>
                  <TableCell>
                    {entry.timestamp ? new Date(entry.timestamp).toLocaleString() : 'N/A'}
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