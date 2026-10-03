'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  AlertTriangle, 
  TrendingUp, 
  RotateCcw,
  BarChart3
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';

interface LowStockItem {
  id: string;
  name: string;
  stock: number;
  minStockLevel?: number;
  maxStockLevel?: number;
  unit: string;
  shortage: number;
}

interface ABCAnalysisItem {
  category: 'A' | 'B' | 'C';
  items: any[];
  value: number;
  percentage: number;
}

interface TurnoverItem {
  id: string;
  name: string;
  stock: number;
  turnoverRatio: number;
  daysInInventory: number;
}

export function InventoryAnalysis() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [analysisType, setAnalysisType] = useState<'low-stock' | 'abc' | 'turnover'>('low-stock');
  const [lowStockItems, setLowStockItems] = useState<LowStockItem[]>([]);
  const [abcAnalysis, setAbcAnalysis] = useState<ABCAnalysisItem[]>([]);
  const [turnoverItems, setTurnoverItems] = useState<TurnoverItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch analysis data
  const fetchAnalysisData = async () => {
    try {
      setLoading(true);
      
      switch (analysisType) {
        case 'low-stock':
          const lowStockResponse = await fetch('/api/inventory-analysis?type=low-stock');
          if (!lowStockResponse.ok) throw new Error('Failed to fetch low stock items');
          const lowStockData = await lowStockResponse.json();
          setLowStockItems(lowStockData);
          break;
          
        case 'abc':
          const abcResponse = await fetch('/api/inventory-analysis?type=abc');
          if (!abcResponse.ok) throw new Error('Failed to fetch ABC analysis');
          const abcData = await abcResponse.json();
          setAbcAnalysis(abcData);
          break;
          
        case 'turnover':
          const turnoverResponse = await fetch('/api/inventory-analysis?type=turnover');
          if (!turnoverResponse.ok) throw new Error('Failed to fetch turnover data');
          const turnoverData = await turnoverResponse.json();
          setTurnoverItems(turnoverData);
          break;
      }
    } catch (error) {
      toast({
        title: t('error'),
        description: t('inventory_analysis_fetch_error'),
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when analysis type changes
  useEffect(() => {
    fetchAnalysisData();
  }, [analysisType]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold">{t('inventory_analysis')}</h2>
        
        <div className="flex items-center gap-2">
          <Select value={analysisType} onValueChange={(value: any) => setAnalysisType(value)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low-stock">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  {t('low_stock_items')}
                </div>
              </SelectItem>
              <SelectItem value="abc">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  {t('abc_analysis')}
                </div>
              </SelectItem>
              <SelectItem value="turnover">
                <div className="flex items-center gap-2">
                  <RotateCcw className="h-4 w-4" />
                  {t('inventory_turnover')}
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
          
          <Button onClick={fetchAnalysisData} variant="outline" size="icon">
            <TrendingUp className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {loading ? (
        <div className="flex justify-center items-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        </div>
      ) : (
        <>
          {analysisType === 'low-stock' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-yellow-500" />
                  {t('low_stock_alerts')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {lowStockItems.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">{t('no_low_stock_items')}</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('item_name')}</TableHead>
                        <TableHead>{t('current_stock')}</TableHead>
                        <TableHead>{t('min_stock_level')}</TableHead>
                        <TableHead>{t('shortage')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lowStockItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell>{item.stock} {item.unit}</TableCell>
                          <TableCell>{item.minStockLevel} {item.unit}</TableCell>
                          <TableCell className="text-red-600 font-medium">
                            {item.shortage} {item.unit}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          )}
          
          {analysisType === 'abc' && (
            <div className="space-y-6">
              {abcAnalysis.map((category) => (
                <Card key={category.category}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded text-sm font-medium ${
                          category.category === 'A' 
                            ? 'bg-red-100 text-red-800' 
                            : category.category === 'B' 
                              ? 'bg-yellow-100 text-yellow-800' 
                              : 'bg-green-100 text-green-800'
                        }`}>
                          Category {category.category}
                        </span>
                        {t('items_count', { count: category.items.length })}
                      </span>
                      <span>
                        {t('value')} (Rs.): {category.value.toLocaleString(undefined, { maximumFractionDigits: 2 })} 
                        ({category.percentage.toFixed(1)}%)
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t('item_name')}</TableHead>
                          <TableHead>{t('annual_value')} (Rs.)</TableHead>
                          <TableHead>{t('current_stock')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {category.items.slice(0, 10).map((item: any) => (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell>{item.annualValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</TableCell>
                            <TableCell>{item.stock} {item.unit}</TableCell>
                          </TableRow>
                        ))}
                        {category.items.length > 10 && (
                          <TableRow>
                            <TableCell colSpan={3} className="text-center text-muted-foreground">
                              {t('and_more_items', { count: category.items.length - 10 })}
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          
          {analysisType === 'turnover' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <RotateCcw className="h-5 w-5" />
                  {t('inventory_turnover_analysis')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {turnoverItems.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">{t('no_turnover_data')}</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('item_name')}</TableHead>
                        <TableHead>{t('turnover_ratio')}</TableHead>
                        <TableHead>{t('days_in_inventory')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {turnoverItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell>
                            <span className={
                              item.turnoverRatio > 4 
                                ? 'text-green-600' 
                                : item.turnoverRatio > 2 
                                  ? 'text-yellow-600' 
                                  : 'text-red-600'
                            }>
                              {item.turnoverRatio.toFixed(2)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={
                              item.daysInInventory < 30 
                                ? 'text-green-600' 
                                : item.daysInInventory < 90 
                                  ? 'text-yellow-600' 
                                  : 'text-red-600'
                            }>
                              {item.daysInInventory.toFixed(0)} {t('days')}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}