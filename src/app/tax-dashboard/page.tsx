"use client";

import { useState, useEffect } from 'react';
import { useLanguage } from '@/hooks/use-language';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Calendar, 
  TrendingUp,
  IndianRupee
} from 'lucide-react';
import { format } from 'date-fns';

interface TaxFiling {
  id: string;
  type: string;
  period: string;
  dueDate: string;
  status: 'pending' | 'filed' | 'overdue';
  amount: number;
}

interface TaxSummary {
  totalTaxable: number;
  totalTax: number;
  pendingFilings: number;
  overdueFilings: number;
}

export default function TaxDashboardPage() {
  const { t } = useLanguage();
  const [summary, setSummary] = useState<TaxSummary>({
    totalTaxable: 0,
    totalTax: 0,
    pendingFilings: 0,
    overdueFilings: 0
  });
  const [filings, setFilings] = useState<TaxFiling[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // In a real implementation, this would fetch from the API
    // For now, we'll generate mock data
    const mockSummary: TaxSummary = {
      totalTaxable: 1250000,
      totalTax: 225000,
      pendingFilings: 3,
      overdueFilings: 1
    };

    const mockFilings: TaxFiling[] = [
      {
        id: "1",
        type: "GSTR-1",
        period: "June 2023",
        dueDate: "2023-07-11",
        status: "pending",
        amount: 45000
      },
      {
        id: "2",
        type: "GSTR-3B",
        period: "June 2023",
        dueDate: "2023-07-20",
        status: "pending",
        amount: 38000
      },
      {
        id: "3",
        type: "GSTR-1",
        period: "May 2023",
        dueDate: "2023-06-11",
        status: "filed",
        amount: 42000
      },
      {
        id: "4",
        type: "GSTR-3B",
        period: "May 2023",
        dueDate: "2023-06-20",
        status: "filed",
        amount: 39000
      },
      {
        id: "5",
        type: "GSTR-1",
        period: "April 2023",
        dueDate: "2023-05-11",
        status: "overdue",
        amount: 35000
      }
    ];

    setSummary(mockSummary);
    setFilings(mockFilings);
    setLoading(false);
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="secondary"><Clock className="mr-1 h-3 w-3" /> Pending</Badge>;
      case 'filed':
        return <Badge variant="default"><CheckCircle className="mr-1 h-3 w-3" /> Filed</Badge>;
      case 'overdue':
        return <Badge variant="destructive"><AlertTriangle className="mr-1 h-3 w-3" /> Overdue</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const handleFileReturn = (id: string) => {
    // In a real implementation, this would file the return
    alert(`Filing return ${id}`);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Tax Compliance Dashboard</h2>
        <Button>
          <FileText className="mr-2 h-4 w-4" />
          Generate Report
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Taxable Value</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{summary.totalTaxable.toLocaleString('en-IN')}</div>
            <p className="text-xs text-muted-foreground">+12.5% from last month</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tax</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{summary.totalTax.toLocaleString('en-IN')}</div>
            <p className="text-xs text-muted-foreground">+8.2% from last month</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Filings</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.pendingFilings}</div>
            <p className="text-xs text-muted-foreground">Due soon</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Filings</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.overdueFilings}</div>
            <p className="text-xs text-muted-foreground">Requires immediate attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Filings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="mr-2 h-5 w-5" />
            Upcoming Tax Filings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filings.map((filing) => (
                <TableRow key={filing.id}>
                  <TableCell className="font-medium">{filing.type}</TableCell>
                  <TableCell>{filing.period}</TableCell>
                  <TableCell>{format(new Date(filing.dueDate), 'MMM dd, yyyy')}</TableCell>
                  <TableCell className="text-right">₹{filing.amount.toLocaleString('en-IN')}</TableCell>
                  <TableCell>{getStatusBadge(filing.status)}</TableCell>
                  <TableCell className="text-right">
                    {filing.status !== 'filed' && (
                      <Button 
                        size="sm" 
                        onClick={() => handleFileReturn(filing.id)}
                        disabled={filing.status === 'overdue'}
                      >
                        File Return
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Tax Trends */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <TrendingUp className="mr-2 h-5 w-5" />
            Tax Trends (Last 6 Months)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-end justify-between space-x-2">
            {[65, 70, 60, 80, 75, 85].map((value, index) => (
              <div key={index} className="flex flex-col items-center flex-1">
                <div 
                  className="w-full bg-primary rounded-t" 
                  style={{ height: `${value}%` }}
                ></div>
                <span className="text-xs mt-2 text-muted-foreground">
                  {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'][index]}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 text-center text-sm text-muted-foreground">
            Monthly tax collections showing an upward trend
          </div>
        </CardContent>
      </Card>
    </div>
  );
}