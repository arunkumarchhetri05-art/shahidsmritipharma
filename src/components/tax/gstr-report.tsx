"use client";

import { useState, useEffect } from 'react';
import { useLanguage } from '@/hooks/use-language';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format } from 'date-fns';
import { FileText, Download } from 'lucide-react';

interface TaxSummary {
  hsnCode: string;
  description: string;
  taxableValue: number;
  igstRate: number;
  igstAmount: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  cessAmount: number;
}

interface GSTR1Report {
  gstin: string;
  period: string;
  summary: TaxSummary[];
  totalTaxableValue: number;
  totalIgst: number;
  totalCgst: number;
  totalSgst: number;
  totalCess: number;
  grandTotal: number;
}

export function GSTR1Report() {
  const { t } = useLanguage();
  const [report, setReport] = useState<GSTR1Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  });

  useEffect(() => {
    // In a real implementation, this would fetch from the API
    // For now, we'll generate mock data
    const mockReport: GSTR1Report = {
      gstin: "27AABCCDDEEFFG",
      period: `${period.month.toString().padStart(2, '0')}${period.year}`,
      summary: [
        {
          hsnCode: "300490",
          description: "Medicines and pharmaceutical products",
          taxableValue: 150000,
          igstRate: 0,
          igstAmount: 0,
          cgstRate: 9,
          cgstAmount: 13500,
          sgstRate: 9,
          sgstAmount: 13500,
          cessAmount: 0
        },
        {
          hsnCode: "330499",
          description: "Cosmetics and toiletries",
          taxableValue: 75000,
          igstRate: 0,
          igstAmount: 0,
          cgstRate: 9,
          cgstAmount: 6750,
          sgstRate: 9,
          sgstAmount: 6750,
          cessAmount: 0
        }
      ],
      totalTaxableValue: 225000,
      totalIgst: 0,
      totalCgst: 20250,
      totalSgst: 20250,
      totalCess: 0,
      grandTotal: 265500
    };

    setReport(mockReport);
    setLoading(false);
  }, [period]);

  const handleGenerate = () => {
    setLoading(true);
    // In a real implementation, this would call the API
    setTimeout(() => {
      const mockReport: GSTR1Report = {
        gstin: "27AABCCDDEEFFG",
        period: `${period.month.toString().padStart(2, '0')}${period.year}`,
        summary: [
          {
            hsnCode: "300490",
            description: "Medicines and pharmaceutical products",
            taxableValue: 150000,
            igstRate: 0,
            igstAmount: 0,
            cgstRate: 9,
            cgstAmount: 13500,
            sgstRate: 9,
            sgstAmount: 13500,
            cessAmount: 0
          },
          {
            hsnCode: "330499",
            description: "Cosmetics and toiletries",
            taxableValue: 75000,
            igstRate: 0,
            igstAmount: 0,
            cgstRate: 9,
            cgstAmount: 6750,
            sgstRate: 9,
            sgstAmount: 6750,
            cessAmount: 0
          }
        ],
        totalTaxableValue: 225000,
        totalIgst: 0,
        totalCgst: 20250,
        totalSgst: 20250,
        totalCess: 0,
        grandTotal: 265500
      };

      setReport(mockReport);
      setLoading(false);
    }, 1000);
  };

  const handleDownload = () => {
    // In a real implementation, this would download the actual report
    alert('Report downloaded successfully');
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
      <Card>
        <CardHeader>
          <CardTitle>GSTR-1 Report Generator</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div>
              <Label htmlFor="month">Month</Label>
              <Input
                id="month"
                type="number"
                min="1"
                max="12"
                value={period.month}
                onChange={(e) => setPeriod({...period, month: parseInt(e.target.value) || 1})}
              />
            </div>
            <div>
              <Label htmlFor="year">Year</Label>
              <Input
                id="year"
                type="number"
                min="2020"
                max="2030"
                value={period.year}
                onChange={(e) => setPeriod({...period, year: parseInt(e.target.value) || 2023})}
              />
            </div>
            <div className="flex items-end">
              <Button onClick={handleGenerate} className="w-full">
                <FileText className="mr-2 h-4 w-4" />
                Generate Report
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {report && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>GSTR-1 Report - {report.period}</CardTitle>
            <Button onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </CardHeader>
          <CardContent>
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-2">GSTIN: {report.gstin}</h3>
              <p className="text-sm text-muted-foreground">Period: {report.period}</p>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>HSN Code</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Taxable Value</TableHead>
                  <TableHead className="text-right">IGST Rate</TableHead>
                  <TableHead className="text-right">IGST Amount</TableHead>
                  <TableHead className="text-right">CGST Rate</TableHead>
                  <TableHead className="text-right">CGST Amount</TableHead>
                  <TableHead className="text-right">SGST Rate</TableHead>
                  <TableHead className="text-right">SGST Amount</TableHead>
                  <TableHead className="text-right">CESS Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.summary.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell>{item.hsnCode}</TableCell>
                    <TableCell>{item.description}</TableCell>
                    <TableCell className="text-right">₹{item.taxableValue.toLocaleString('en-IN')}</TableCell>
                    <TableCell className="text-right">{item.igstRate}%</TableCell>
                    <TableCell className="text-right">₹{item.igstAmount.toLocaleString('en-IN')}</TableCell>
                    <TableCell className="text-right">{item.cgstRate}%</TableCell>
                    <TableCell className="text-right">₹{item.cgstAmount.toLocaleString('en-IN')}</TableCell>
                    <TableCell className="text-right">{item.sgstRate}%</TableCell>
                    <TableCell className="text-right">₹{item.sgstAmount.toLocaleString('en-IN')}</TableCell>
                    <TableCell className="text-right">₹{item.cessAmount.toLocaleString('en-IN')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="mt-6 border-t pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="text-center p-3 bg-muted rounded">
                  <p className="text-sm text-muted-foreground">Total Taxable Value</p>
                  <p className="font-semibold">₹{report.totalTaxableValue.toLocaleString('en-IN')}</p>
                </div>
                <div className="text-center p-3 bg-muted rounded">
                  <p className="text-sm text-muted-foreground">Total IGST</p>
                  <p className="font-semibold">₹{report.totalIgst.toLocaleString('en-IN')}</p>
                </div>
                <div className="text-center p-3 bg-muted rounded">
                  <p className="text-sm text-muted-foreground">Total CGST</p>
                  <p className="font-semibold">₹{report.totalCgst.toLocaleString('en-IN')}</p>
                </div>
                <div className="text-center p-3 bg-muted rounded">
                  <p className="text-sm text-muted-foreground">Total SGST</p>
                  <p className="font-semibold">₹{report.totalSgst.toLocaleString('en-IN')}</p>
                </div>
                <div className="text-center p-3 bg-muted rounded">
                  <p className="text-sm text-muted-foreground">Total CESS</p>
                  <p className="font-semibold">₹{report.totalCess.toLocaleString('en-IN')}</p>
                </div>
              </div>
              <div className="mt-4 p-4 bg-primary text-primary-foreground rounded text-center">
                <p className="text-lg font-bold">Grand Total: ₹{report.grandTotal.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}