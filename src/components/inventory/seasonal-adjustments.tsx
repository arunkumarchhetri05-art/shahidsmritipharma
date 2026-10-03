'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { 
  Calendar, 
  Plus, 
  Edit, 
  Trash2, 
  TrendingUp,
  MoreHorizontal
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';

interface SeasonalAdjustment {
  id: string;
  category: string;
  month: number;
  adjustmentFactor: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface DemandForecast {
  medicineId: string;
  medicineName: string;
  category: string;
  currentMonth: number;
  currentStock: number;
  avgMonthlySales: number;
  seasonalFactor: number;
  adjustedDemand: number;
  recommendedOrder: number;
}

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const categories = [
  'Tablet', 'Capsule', 'Syrup', 'Injection', 'Cream', 'Ointment',
  'Inhaler', 'Drop', 'Strip', 'Box', 'Bottle', 'Tube', 'Piece'
];

export function SeasonalAdjustments() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [adjustments, setAdjustments] = useState<SeasonalAdjustment[]>([]);
  const [forecast, setForecast] = useState<DemandForecast[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editingAdjustment, setEditingAdjustment] = useState<SeasonalAdjustment | null>(null);
  const [formData, setFormData] = useState({
    category: '',
    month: new Date().getMonth() + 1,
    adjustmentFactor: 1.0,
    isActive: true
  });
  const [selectedCategory, setSelectedCategory] = useState<string>('');

  // Fetch seasonal adjustments
  const fetchAdjustments = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/seasonal-adjustments');
      if (!response.ok) throw new Error('Failed to fetch adjustments');
      const data = await response.json();
      setAdjustments(data);
    } catch (error) {
      toast({
        title: t('error'),
        description: t('seasonal_adjustments_fetch_error'),
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch demand forecast
  const fetchForecast = async (category?: string) => {
    try {
      setLoading(true);
      const url = category 
        ? `/api/seasonal-adjustments?action=forecast&category=${category}`
        : '/api/seasonal-adjustments?action=forecast';
        
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch forecast');
      const data = await response.json();
      setForecast(data);
    } catch (error) {
      toast({
        title: t('error'),
        description: t('demand_forecast_fetch_error'),
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle form input changes
  const handleInputChange = (field: string, value: string | number | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const url = editingAdjustment 
        ? `/api/seasonal-adjustments/${editingAdjustment.id}` 
        : '/api/seasonal-adjustments';
        
      const method = editingAdjustment ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      if (!response.ok) throw new Error('Failed to save adjustment');
      
      toast({
        title: t('success'),
        description: editingAdjustment 
          ? t('seasonal_adjustment_updated') 
          : t('seasonal_adjustment_created')
      });
      
      setOpen(false);
      setEditingAdjustment(null);
      setFormData({
        category: '',
        month: new Date().getMonth() + 1,
        adjustmentFactor: 1.0,
        isActive: true
      });
      fetchAdjustments();
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('seasonal_adjustment_save_error'),
        variant: 'destructive'
      });
    }
  };

  // Handle edit adjustment
  const handleEdit = (adjustment: SeasonalAdjustment) => {
    setEditingAdjustment(adjustment);
    setFormData({
      category: adjustment.category,
      month: adjustment.month,
      adjustmentFactor: adjustment.adjustmentFactor,
      isActive: adjustment.isActive
    });
    setOpen(true);
  };

  // Handle delete adjustment
  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/seasonal-adjustments/${id}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) throw new Error('Failed to delete adjustment');
      
      toast({
        title: t('success'),
        description: t('seasonal_adjustment_deleted')
      });
      
      fetchAdjustments();
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('seasonal_adjustment_delete_error'),
        variant: 'destructive'
      });
    }
  };

  // Reset form
  const resetForm = () => {
    setEditingAdjustment(null);
    setFormData({
      category: '',
      month: new Date().getMonth() + 1,
      adjustmentFactor: 1.0,
      isActive: true
    });
  };

  // Fetch data on component mount
  useEffect(() => {
    fetchAdjustments();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">{t('seasonal_adjustments')}</h2>
        <Dialog open={open} onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              {t('add_adjustment')}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingAdjustment ? t('edit_adjustment') : t('add_adjustment')}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="category">{t('category')}</Label>
                <Select 
                  value={formData.category} 
                  onValueChange={(value) => handleInputChange('category', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t('select_category')} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(category => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="month">{t('month')}</Label>
                <Select 
                  value={formData.month.toString()} 
                  onValueChange={(value) => handleInputChange('month', parseInt(value))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {months.map((month, index) => (
                      <SelectItem key={month} value={(index + 1).toString()}>
                        {month}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="adjustmentFactor">{t('adjustment_factor')}</Label>
                <Input
                  id="adjustmentFactor"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="5"
                  value={formData.adjustmentFactor}
                  onChange={(e) => handleInputChange('adjustmentFactor', parseFloat(e.target.value))}
                  required
                />
                <p className="text-sm text-muted-foreground">
                  {t('adjustment_factor_help')}
                </p>
              </div>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => handleInputChange('isActive', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
                <Label htmlFor="isActive">{t('active')}</Label>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  {t('cancel')}
                </Button>
                <Button type="submit">
                  {editingAdjustment ? t('update') : t('create')}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      
      <Tabs defaultValue="adjustments">
        <TabsList>
          <TabsTrigger value="adjustments">{t('adjustments')}</TabsTrigger>
          <TabsTrigger value="forecast" onClick={() => fetchForecast(selectedCategory)}>
            {t('demand_forecast')}
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="adjustments">
          <Card>
            <CardHeader>
              <CardTitle>{t('seasonal_adjustments_list')}</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex justify-center items-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('category')}</TableHead>
                      <TableHead>{t('month')}</TableHead>
                      <TableHead>{t('adjustment_factor')}</TableHead>
                      <TableHead>{t('status')}</TableHead>
                      <TableHead>{t('actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {adjustments.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8">
                          {t('no_seasonal_adjustments')}
                        </TableCell>
                      </TableRow>
                    ) : (
                      adjustments.map((adjustment) => (
                        <TableRow key={adjustment.id}>
                          <TableCell className="font-medium">{adjustment.category}</TableCell>
                          <TableCell>{months[adjustment.month - 1]}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              adjustment.adjustmentFactor > 1 
                                ? 'bg-green-100 text-green-800' 
                                : adjustment.adjustmentFactor < 1 
                                  ? 'bg-red-100 text-red-800' 
                                  : 'bg-gray-100 text-gray-800'
                            }`}>
                              {adjustment.adjustmentFactor.toFixed(2)}x
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              adjustment.isActive 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {adjustment.isActive ? t('active') : t('inactive')}
                            </span>
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleEdit(adjustment)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  {t('edit')}
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => handleDelete(adjustment.id)}
                                  className="text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  {t('delete')}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="forecast">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  {t('demand_forecast')}
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Label htmlFor="forecastCategory">{t('filter_by_category')}</Label>
                  <Select 
                    value={selectedCategory} 
                    onValueChange={(value) => {
                      setSelectedCategory(value);
                      fetchForecast(value);
                    }}
                  >
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder={t('all_categories')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">{t('all_categories')}</SelectItem>
                      {categories.map(category => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex justify-center items-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('item_name')}</TableHead>
                      <TableHead>{t('category')}</TableHead>
                      <TableHead>{t('current_stock')}</TableHead>
                      <TableHead>{t('avg_monthly_sales')}</TableHead>
                      <TableHead>{t('seasonal_factor')}</TableHead>
                      <TableHead>{t('adjusted_demand')}</TableHead>
                      <TableHead>{t('recommended_order')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {forecast.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          {t('no_forecast_data')}
                        </TableCell>
                      </TableRow>
                    ) : (
                      forecast.map((item) => (
                        <TableRow key={item.medicineId}>
                          <TableCell className="font-medium">{item.medicineName}</TableCell>
                          <TableCell>{item.category}</TableCell>
                          <TableCell>{item.currentStock}</TableCell>
                          <TableCell>{item.avgMonthlySales.toFixed(2)}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              item.seasonalFactor > 1 
                                ? 'bg-green-100 text-green-800' 
                                : item.seasonalFactor < 1 
                                  ? 'bg-red-100 text-red-800' 
                                  : 'bg-gray-100 text-gray-800'
                            }`}>
                              {item.seasonalFactor.toFixed(2)}x
                            </span>
                          </TableCell>
                          <TableCell>{item.adjustedDemand.toFixed(2)}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              item.recommendedOrder > 0 
                                ? 'bg-blue-100 text-blue-800' 
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {item.recommendedOrder}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}