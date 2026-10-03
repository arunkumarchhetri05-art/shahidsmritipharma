'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell
} from 'recharts';

interface InventoryValuation {
  medicineId: string;
  medicineName: string;
  quantity: number;
  valuation: number;
}

interface SalesTrend {
  date: string;
  totalSales: number;
  itemCount: number;
}

interface AccountSummary {
  totalReceivable: number;
  totalPayable: number;
  netPosition: number;
}

interface AgingAnalysis {
  current: number;
  overdue30: number;
  overdue60: number;
  overdue90: number;
}

interface TopSupplier {
  id: string;
  name: string;
  totalAmount: number;
  totalPurchases: number;
}

interface TopCustomer {
  id: string;
  name: string;
  totalAmount: number;
  totalSales: number;
}

interface ExpiredBatch {
  id: number;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  costPrice: number;
}

export function ReportsDashboard() {
  const [inventoryValuation, setInventoryValuation] = useState<InventoryValuation[]>([]);
  const [salesTrend, setSalesTrend] = useState<SalesTrend[]>([]);
  const [accountSummary, setAccountSummary] = useState<AccountSummary | null>(null);
  const [receivableAging, setReceivableAging] = useState<AgingAnalysis | null>(null);
  const [payableAging, setPayableAging] = useState<AgingAnalysis | null>(null);
  const [topSuppliers, setTopSuppliers] = useState<TopSupplier[]>([]);
  const [topCustomers, setTopCustomers] = useState<TopCustomer[]>([]);
  const [expiredBatches, setExpiredBatches] = useState<ExpiredBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchReports = async () => {
    try {
      setLoading(true);
      
      // Fetch inventory valuation
      const valuationResponse = await fetch('/api/reports?type=inventory-valuation');
      if (valuationResponse.ok) {
        const valuationData = await valuationResponse.json();
        setInventoryValuation(valuationData);
      }
      
      // Fetch sales trend
      const salesTrendResponse = await fetch('/api/reports?type=sales-trend&days=30');
      if (salesTrendResponse.ok) {
        const salesTrendData = await salesTrendResponse.json();
        setSalesTrend(salesTrendData);
      }
      
      // Fetch account summary
      const accountSummaryResponse = await fetch('/api/reports?type=account-summary');
      if (accountSummaryResponse.ok) {
        const accountSummaryData = await accountSummaryResponse.json();
        setAccountSummary(accountSummaryData);
      }
      
      // Fetch receivable aging
      const receivableAgingResponse = await fetch('/api/reports?type=receivable-aging');
      if (receivableAgingResponse.ok) {
        const receivableAgingData = await receivableAgingResponse.json();
        setReceivableAging(receivableAgingData);
      }
      
      // Fetch payable aging
      const payableAgingResponse = await fetch('/api/reports?type=payable-aging');
      if (payableAgingResponse.ok) {
        const payableAgingData = await payableAgingResponse.json();
        setPayableAging(payableAgingData);
      }
      
      // Fetch top suppliers
      const topSuppliersResponse = await fetch('/api/reports?type=top-suppliers');
      if (topSuppliersResponse.ok) {
        const topSuppliersData = await topSuppliersResponse.json();
        setTopSuppliers(topSuppliersData);
      }
      
      // Fetch top customers
      const topCustomersResponse = await fetch('/api/reports?type=top-customers');
      if (topCustomersResponse.ok) {
        const topCustomersData = await topCustomersResponse.json();
        setTopCustomers(topCustomersData);
      }
      
      // Fetch expired batches
      const expiredBatchesResponse = await fetch('/api/reports?type=expired-batches');
      if (expiredBatchesResponse.ok) {
        const expiredBatchesData = await expiredBatchesResponse.json();
        setExpiredBatches(expiredBatchesData);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch reports',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  if (loading) {
    return <div>Loading reports...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Total Receivables (Rs.)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {accountSummary?.totalReceivable ? accountSummary.totalReceivable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
            </div>
            <p className="text-sm text-muted-foreground">Amount customers owe</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Total Payables (Rs.)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {accountSummary?.totalPayable ? accountSummary.totalPayable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
            </div>
            <p className="text-sm text-muted-foreground">Amount owed to suppliers</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Net Position (Rs.)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-bold ${accountSummary && accountSummary.netPosition >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {accountSummary?.netPosition !== undefined ? accountSummary.netPosition.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
            </div>
            <p className="text-sm text-muted-foreground">
              {accountSummary && accountSummary.netPosition >= 0 ? 'Positive' : 'Negative'} cash position
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Inventory Valuation</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Valuation (Rs.)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventoryValuation.slice(0, 5).map((item) => (
                  <TableRow key={item.medicineId}>
                    <TableCell>{item.medicineName}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>{item.valuation.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {inventoryValuation.length > 5 && (
              <Button variant="link" className="mt-2">
                View All ({inventoryValuation.length} items)
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sales Trend (30 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={salesTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value) => [`Rs. ${Number(value).toLocaleString('en-IN')}`, 'Sales']} />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="totalSales" 
                    stroke="#8884d8" 
                    name="Total Sales" 
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Receivables Aging</CardTitle>
          </CardHeader>
          <CardContent>
            {receivableAging && (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Current', value: receivableAging.current },
                        { name: 'Overdue 30 Days', value: receivableAging.overdue30 },
                        { name: 'Overdue 60 Days', value: receivableAging.overdue60 },
                        { name: 'Overdue 90+ Days', value: receivableAging.overdue90 }
                      ]}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {[
                        { name: 'Current', value: receivableAging.current },
                        { name: 'Overdue 30 Days', value: receivableAging.overdue30 },
                        { name: 'Overdue 60 Days', value: receivableAging.overdue60 },
                        { name: 'Overdue 90+ Days', value: receivableAging.overdue90 }
                      ].map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`Rs. ${Number(value).toLocaleString('en-IN')}`, 'Amount']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payables Aging</CardTitle>
          </CardHeader>
          <CardContent>
            {payableAging && (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[
                      { name: 'Current', amount: payableAging.current },
                      { name: 'Overdue 30 Days', amount: payableAging.overdue30 },
                      { name: 'Overdue 60 Days', amount: payableAging.overdue60 },
                      { name: 'Overdue 90+ Days', amount: payableAging.overdue90 }
                    ]}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(value) => [`Rs. ${Number(value).toLocaleString('en-IN')}`, 'Amount']} />
                    <Legend />
                    <Bar dataKey="amount" fill="#82ca9d" name="Amount" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Top Suppliers</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Purchases</TableHead>
                  <TableHead>Amount (Rs.)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topSuppliers.slice(0, 5).map((supplier) => (
                  <TableRow key={supplier.id}>
                    <TableCell>{supplier.name}</TableCell>
                    <TableCell>{supplier.totalPurchases}</TableCell>
                    <TableCell>{supplier.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {topSuppliers.length > 5 && (
              <Button variant="link" className="mt-2">
                View All ({topSuppliers.length} suppliers)
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Customers</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Sales</TableHead>
                  <TableHead>Amount (Rs.)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topCustomers.slice(0, 5).map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell>{customer.name}</TableCell>
                    <TableCell>{customer.totalSales}</TableCell>
                    <TableCell>{customer.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {topCustomers.length > 5 && (
              <Button variant="link" className="mt-2">
                View All ({topCustomers.length} customers)
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Expired Batches</CardTitle>
          </CardHeader>
          <CardContent>
            {expiredBatches.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead>Expiry Date</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Value (Rs.)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expiredBatches.slice(0, 5).map((batch) => (
                    <TableRow key={batch.id}>
                      <TableCell>{batch.medicineName}</TableCell>
                      <TableCell>{batch.batchNumber}</TableCell>
                      <TableCell>{batch.expiryDate}</TableCell>
                      <TableCell>{batch.quantity}</TableCell>
                      <TableCell>{(batch.quantity * batch.costPrice).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-muted-foreground">No expired batches found.</p>
            )}
            {expiredBatches.length > 5 && (
              <Button variant="link" className="mt-2">
                View All ({expiredBatches.length} expired batches)
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}