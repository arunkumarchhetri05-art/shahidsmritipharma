"use client";

import { useState } from "react";
import { useAppData } from "@/hooks/use-app-data";
import { useLanguage } from "@/hooks/use-language";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { toBS } from "@/lib/nepali-date-converter";
import { ReportsDashboard } from "@/components/reports/reports-dashboard";
import { StockMovementHistory } from "@/components/batch-inventory/stock-movement-history";

export default function ReportsPage() {
  const { t } = useLanguage();
  const { inventory, sales } = useAppData();
  const [activeTab, setActiveTab] = useState("dashboard");

  // Stock Report
  const stockReport = inventory.map(item => ({
    id: item.id,
    name: item.name,
    nepaliName: item.nepaliName,
    batch: item.batch,
    stock: item.stock,
    unit: item.unit,
    expiryDate: item.expiryDate
  }));

  // Expiry Report (items expiring within 30 days)
  const expiryReport = inventory
    .filter(item => item.expiryDate)
    .map(item => {
      const expiryDate = new Date(item.expiryDate!);
      const daysUntilExpiry = Math.ceil((expiryDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
      return {
        ...item,
        expiryDate,
        daysUntilExpiry
      };
    })
    .filter(item => item.daysUntilExpiry <= 30)
    .sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);

  // Low Stock Report (items with stock between 1 and 49)
  const lowStockReport = inventory
    .filter(item => item.stock > 0 && item.stock < 50)
    .sort((a, b) => a.stock - b.stock);

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">{t('reports')}</h2>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button 
          variant={activeTab === "dashboard" ? "default" : "outline"} 
          onClick={() => setActiveTab("dashboard")}
        >
          {t('dashboard')}
        </Button>
        <Button 
          variant={activeTab === "stock" ? "default" : "outline"} 
          onClick={() => setActiveTab("stock")}
        >
          {t('stock_report')}
        </Button>
        <Button 
          variant={activeTab === "expiry" ? "default" : "outline"} 
          onClick={() => setActiveTab("expiry")}
        >
          {t('expiry_report')}
        </Button>
        <Button 
          variant={activeTab === "low-stock" ? "default" : "outline"} 
          onClick={() => setActiveTab("low-stock")}
        >
          {t('low_stock_report')}
        </Button>
        <Button 
          variant={activeTab === "movements" ? "default" : "outline"} 
          onClick={() => setActiveTab("movements")}
        >
          {t('stock_movements')}
        </Button>
      </div>

      {activeTab === "dashboard" && <ReportsDashboard />}

      {activeTab === "movements" && <StockMovementHistory />}

      {activeTab !== "dashboard" && activeTab !== "movements" && (
        <Card>
          <CardHeader>
            <CardTitle>
              {activeTab === "stock" && t('stock_report')}
              {activeTab === "expiry" && t('expiry_report')}
              {activeTab === "low-stock" && t('low_stock_report')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activeTab === "stock" && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('item_name')}</TableHead>
                    <TableHead>{t('batch')}</TableHead>
                    <TableHead>{t('unit')}</TableHead>
                    <TableHead>{t('stock')}</TableHead>
                    <TableHead>{t('exp_date')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stockReport.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div>{item.name}</div>
                        <div className="text-sm text-muted-foreground">{item.nepaliName}</div>
                      </TableCell>
                      <TableCell>{item.batch || 'N/A'}</TableCell>
                      <TableCell>{item.unit || 'N/A'}</TableCell>
                      <TableCell>{item.stock}</TableCell>
                      <TableCell>
                        {item.expiryDate ? format(new Date(item.expiryDate), "PP") : 'N/A'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {activeTab === "expiry" && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('item_name')}</TableHead>
                    <TableHead>{t('batch')}</TableHead>
                    <TableHead>{t('unit')}</TableHead>
                    <TableHead>{t('stock')}</TableHead>
                    <TableHead>{t('exp_date')}</TableHead>
                    <TableHead>{t('days_until_expiry')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expiryReport.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div>{item.name}</div>
                        <div className="text-sm text-muted-foreground">{item.nepaliName}</div>
                      </TableCell>
                      <TableCell>{item.batch || 'N/A'}</TableCell>
                      <TableCell>{item.unit || 'N/A'}</TableCell>
                      <TableCell>{item.stock}</TableCell>
                      <TableCell>
                        {format(item.expiryDate, "PP")}
                      </TableCell>
                      <TableCell>
                        <span className={item.daysUntilExpiry <= 7 ? "text-red-500 font-bold" : "text-orange-500"}>
                          {item.daysUntilExpiry} {t('days')}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {activeTab === "low-stock" && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('item_name')}</TableHead>
                    <TableHead>{t('batch')}</TableHead>
                    <TableHead>{t('unit')}</TableHead>
                    <TableHead>{t('stock')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lowStockReport.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div>{item.name}</div>
                        <div className="text-sm text-muted-foreground">{item.nepaliName}</div>
                      </TableCell>
                      <TableCell>{item.batch || 'N/A'}</TableCell>
                      <TableCell>{item.unit || 'N/A'}</TableCell>
                      <TableCell>
                        <span className="text-red-500 font-bold">{item.stock}</span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}