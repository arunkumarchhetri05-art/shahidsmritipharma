"use client";

import { useState, useEffect } from 'react';
import { useLanguage } from '@/hooks/use-language';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { FileText, Download, Eye, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { useAppData } from '@/hooks/use-app-data';
import type { TaxReport } from '@/lib/types';

type SortKey = 'reportType' | 'periodStart' | 'totalTaxableAmount' | 'totalTaxAmount' | 'status' | 'createdAt';
type SortDir = 'asc' | 'desc' | null;

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey | null; sortDir: SortDir }) {
  if (sortKey !== col) return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300 group-hover:text-slate-500 transition-colors" />;
  if (sortDir === 'asc')  return <ArrowUp   className="inline ml-1 h-3 w-3 text-blue-500" />;
  if (sortDir === 'desc') return <ArrowDown  className="inline ml-1 h-3 w-3 text-blue-500" />;
  return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300" />;
}

export default function TaxReportsPage() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { companyInfo } = useAppData();
  
  const [reports, setReports] = useState<TaxReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey | null>('periodStart');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleSort = (key: SortKey) => {
    setSortKey(prev => {
      if (prev !== key) { setSortDir('asc'); return key; }
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc');
      return prev;
    });
  };
  const [formData, setFormData] = useState({
    reportType: 'GSTR-1',
    periodStart: '',
    periodEnd: '',
    totalTaxableAmount: 0,
    totalTaxAmount: 0
  });

  // Fetch tax reports
  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/tax/reports?limit=50');
      if (response.ok) {
        const data = await response.json();
        setReports(data);
      } else {
        throw new Error('Failed to fetch tax reports');
      }
    } catch (error) {
      console.error('Error fetching tax reports:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch tax reports"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await fetch('/api/tax/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          periodStart: new Date(formData.periodStart).toISOString(),
          periodEnd: new Date(formData.periodEnd).toISOString()
        })
      });
      
      if (response.ok) {
        toast({
          title: "Success",
          description: "Tax report generated successfully"
        });
        
        setIsDialogOpen(false);
        setFormData({
          reportType: 'GSTR-1',
          periodStart: '',
          periodEnd: '',
          totalTaxableAmount: 0,
          totalTaxAmount: 0
        });
        fetchReports();
      } else {
        throw new Error('Failed to generate tax report');
      }
    } catch (error) {
      console.error('Error generating tax report:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to generate tax report"
      });
    }
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      const response = await fetch('/api/tax/reports', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id, status })
      });
      
      if (response.ok) {
        toast({
          title: "Success",
          description: "Report status updated successfully"
        });
        fetchReports();
      } else {
        throw new Error('Failed to update report status');
      }
    } catch (error) {
      console.error('Error updating report status:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update report status"
      });
    }
  };

  const handleDownload = (report: TaxReport) => {
    // In a real implementation, this would download the actual report
    toast({
      title: "Download Started",
      description: `Downloading ${report.reportType} report...`
    });
  };

  const openGenerateDialog = () => {
    // Set default dates to current month
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    
    setFormData({
      reportType: 'GSTR-1',
      periodStart: firstDay.toISOString().split('T')[0],
      periodEnd: lastDay.toISOString().split('T')[0],
      totalTaxableAmount: 0,
      totalTaxAmount: 0
    });
    setIsDialogOpen(true);
  };

  const sortedReports = [...reports].sort((a, b) => {
    if (!sortKey || !sortDir) return 0;
    const dir = sortDir === 'asc' ? 1 : -1;
    switch (sortKey) {
      case 'reportType':
        return dir * a.reportType.localeCompare(b.reportType);
      case 'periodStart':
        return dir * (new Date(a.periodStart).getTime() - new Date(b.periodStart).getTime());
      case 'totalTaxableAmount':
        return dir * (a.totalTaxableAmount - b.totalTaxableAmount);
      case 'totalTaxAmount':
        return dir * (a.totalTaxAmount - b.totalTaxAmount);
      case 'status':
        return dir * a.status.localeCompare(b.status);
      case 'createdAt':
        return dir * (new Date(a.createdAt || a.generatedAt || 0).getTime() - new Date(b.createdAt || b.generatedAt || 0).getTime());
      default:
        return 0;
    }
  });

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Tax Reports</h2>
        <Button onClick={openGenerateDialog}>
          <FileText className="h-4 w-4 mr-2" />
          Generate Report
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tax Reports</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => handleSort('reportType')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                    >
                      Report Type
                      <SortIcon col="reportType" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => handleSort('periodStart')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                    >
                      Period
                      <SortIcon col="periodStart" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </TableHead>
                  <TableHead className="text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('totalTaxableAmount')}
                      className="group flex items-center justify-end gap-1 ml-auto hover:text-foreground transition-colors font-semibold"
                    >
                      Taxable Amount (Rs.)
                      <SortIcon col="totalTaxableAmount" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </TableHead>
                  <TableHead className="text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('totalTaxAmount')}
                      className="group flex items-center justify-end gap-1 ml-auto hover:text-foreground transition-colors font-semibold"
                    >
                      Tax Amount (Rs.)
                      <SortIcon col="totalTaxAmount" sortKey={sortKey} sortDir={sortDir} />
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
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => handleSort('createdAt')}
                      className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                    >
                      Generated
                      <SortIcon col="createdAt" sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedReports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell>{report.reportType}</TableCell>
                    <TableCell>
                      {format(new Date(report.periodStart), 'MMM dd, yyyy')} - {format(new Date(report.periodEnd), 'MMM dd, yyyy')}
                    </TableCell>
                    <TableCell className="text-right font-mono">{report.totalTaxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                    <TableCell className="text-right font-mono">{report.totalTaxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        report.status === 'generated' 
                          ? 'bg-blue-100 text-blue-800' 
                          : report.status === 'filed' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-purple-100 text-purple-800'
                      }`}>
                        {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                      </span>
                    </TableCell>
                    <TableCell>
                      {format(new Date(report.generatedAt), 'MMM dd, yyyy HH:mm')}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleDownload(report)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Select 
                          value={report.status} 
                          onValueChange={(value) => handleStatusUpdate(report.id, value)}
                        >
                          <SelectTrigger className="w-24">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="generated">Generated</SelectItem>
                            <SelectItem value="filed">Filed</SelectItem>
                            <SelectItem value="approved">Approved</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Tax Report</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reportType">Report Type</Label>
                <Select 
                  value={formData.reportType} 
                  onValueChange={(value) => setFormData({...formData, reportType: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GSTR-1">GSTR-1 (Outward Supplies)</SelectItem>
                    <SelectItem value="GSTR-3B">GSTR-3B (Monthly Return)</SelectItem>
                    <SelectItem value="GSTR-9">GSTR-9 (Annual Return)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="periodStart">Period Start</Label>
                  <Input
                    id="periodStart"
                    type="date"
                    value={formData.periodStart}
                    onChange={(e) => setFormData({...formData, periodStart: e.target.value})}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="periodEnd">Period End</Label>
                  <Input
                    id="periodEnd"
                    type="date"
                    value={formData.periodEnd}
                    onChange={(e) => setFormData({...formData, periodEnd: e.target.value})}
                    required
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="totalTaxableAmount">Total Taxable Amount</Label>
                  <Input
                    id="totalTaxableAmount"
                    type="number"
                    step="0.01"
                    value={formData.totalTaxableAmount}
                    onChange={(e) => setFormData({...formData, totalTaxableAmount: parseFloat(e.target.value) || 0})}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="totalTaxAmount">Total Tax Amount</Label>
                  <Input
                    id="totalTaxAmount"
                    type="number"
                    step="0.01"
                    value={formData.totalTaxAmount}
                    onChange={(e) => setFormData({...formData, totalTaxAmount: parseFloat(e.target.value) || 0})}
                    required
                  />
                </div>
              </div>
            </div>
            
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Generate Report</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}