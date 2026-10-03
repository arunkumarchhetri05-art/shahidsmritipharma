'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
  FileText, 
  Plus, 
  Edit, 
  MoreHorizontal,
  Check,
  X,
  Send,
  FileBarChart,
  Trash2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';

interface Quotation {
  id: string;
  quotationNumber: string;
  customerId: string;
  customerName: string;
  customerContact: string;
  customerAddress: string;
  date: string;
  validUntil: string;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  notes: string;
  terms: string;
  preparedBy: string;
  approvedBy: string;
  createdAt: string;
  updatedAt: string;
  items: QuotationItem[];
}

interface QuotationItem {
  id: string;
  quotationId: string;
  medicineId: string;
  medicineName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discount: number;
  tax: number;
  total: number;
}

const statuses = ['draft', 'sent', 'accepted', 'rejected', 'expired'];

export function QuotationsManager() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editingQuotation, setEditingQuotation] = useState<Quotation | null>(null);
  const [formData, setFormData] = useState({
    customerId: '',
    customerName: '',
    customerContact: '',
    customerAddress: '',
    date: new Date().toISOString().split('T')[0],
    validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days from now
    status: 'draft' as 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired',
    notes: '',
    terms: '',
    preparedBy: '',
    approvedBy: ''
  });
  const [items, setItems] = useState<QuotationItem[]>([
    {
      id: '1',
      quotationId: '',
      medicineId: '',
      medicineName: '',
      quantity: 1,
      unit: 'tablet',
      unitPrice: 0,
      discount: 0,
      tax: 0,
      total: 0
    }
  ]);

  // Calculate totals
  const calculateTotals = () => {
    const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    const discount = items.reduce((sum, item) => sum + item.discount, 0);
    const tax = items.reduce((sum, item) => sum + item.tax, 0);
    const total = subtotal - discount + tax;
    
    return { subtotal, discount, tax, total };
  };

  // Fetch all quotations
  const fetchQuotations = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/quotations');
      if (!response.ok) throw new Error('Failed to fetch quotations');
      const data = await response.json();
      setQuotations(data);
    } catch (error) {
      toast({
        title: t('error'),
        description: t('quotations_fetch_error'),
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle form input changes
  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Handle item input changes
  const handleItemChange = (index: number, field: string, value: string | number) => {
    setItems(prev => {
      const newItems = [...prev];
      (newItems[index] as any)[field] = value;
      
      // Recalculate total for this item
      const item = newItems[index];
      if (field === 'quantity' || field === 'unitPrice' || field === 'discount' || field === 'tax') {
        const quantity = parseFloat(item.quantity.toString()) || 0;
        const unitPrice = parseFloat(item.unitPrice.toString()) || 0;
        const discount = parseFloat(item.discount.toString()) || 0;
        const tax = parseFloat(item.tax.toString()) || 0;
        item.total = (quantity * unitPrice) - discount + tax;
      }
      
      return newItems;
    });
  };

  // Add new item
  const addItem = () => {
    setItems(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        quotationId: '',
        medicineId: '',
        medicineName: '',
        quantity: 1,
        unit: 'tablet',
        unitPrice: 0,
        discount: 0,
        tax: 0,
        total: 0
      }
    ]);
  };

  // Remove item
  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(prev => prev.filter((_, i) => i !== index));
    }
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const totals = calculateTotals();
      
      const payload = {
        ...formData,
        date: new Date(formData.date).toISOString(),
        validUntil: new Date(formData.validUntil).toISOString(),
        subtotal: totals.subtotal,
        discount: totals.discount,
        tax: totals.tax,
        total: totals.total,
        items: items.map(item => ({
          ...item,
          unitPrice: parseFloat(item.unitPrice as any) || 0,
          discount: parseFloat(item.discount as any) || 0,
          tax: parseFloat(item.tax as any) || 0,
          total: parseFloat(item.total as any) || 0
        }))
      };
      
      const url = editingQuotation 
        ? `/api/quotations/${editingQuotation.id}` 
        : '/api/quotations';
        
      const method = editingQuotation ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) throw new Error('Failed to save quotation');
      
      toast({
        title: t('success'),
        description: editingQuotation 
          ? t('quotation_updated') 
          : t('quotation_created')
      });
      
      setOpen(false);
      setEditingQuotation(null);
      setFormData({
        customerId: '',
        customerName: '',
        customerContact: '',
        customerAddress: '',
        date: new Date().toISOString().split('T')[0],
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'draft',
        notes: '',
        terms: '',
        preparedBy: '',
        approvedBy: ''
      });
      setItems([
        {
          id: '1',
          quotationId: '',
          medicineId: '',
          medicineName: '',
          quantity: 1,
          unit: 'tablet',
          unitPrice: 0,
          discount: 0,
          tax: 0,
          total: 0
        }
      ]);
      fetchQuotations();
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('quotation_save_error'),
        variant: 'destructive'
      });
    }
  };

  // Handle edit quotation
  const handleEdit = async (quotation: Quotation) => {
    try {
      // Fetch full quotation with items
      const response = await fetch(`/api/quotations?id=${quotation.id}`);
      if (!response.ok) throw new Error('Failed to fetch quotation details');
      const fullQuotation = await response.json();
      
      setEditingQuotation(fullQuotation);
      setFormData({
        customerId: fullQuotation.customerId,
        customerName: fullQuotation.customerName,
        customerContact: fullQuotation.customerContact,
        customerAddress: fullQuotation.customerAddress,
        date: fullQuotation.date.split('T')[0],
        validUntil: fullQuotation.validUntil.split('T')[0],
        status: fullQuotation.status,
        notes: fullQuotation.notes,
        terms: fullQuotation.terms,
        preparedBy: fullQuotation.preparedBy,
        approvedBy: fullQuotation.approvedBy
      });
      setItems(fullQuotation.items);
      setOpen(true);
    } catch (error) {
      toast({
        title: t('error'),
        description: t('quotation_fetch_error'),
        variant: 'destructive'
      });
    }
  };

  // Handle convert to sales order
  const handleConvertToSalesOrder = async (id: string) => {
    try {
      const response = await fetch(`/api/quotations/${id}/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (!response.ok) throw new Error('Failed to convert quotation');
      
      toast({
        title: t('success'),
        description: t('quotation_converted')
      });
      
      fetchQuotations();
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('quotation_convert_error'),
        variant: 'destructive'
      });
    }
  };

  // Reset form
  const resetForm = () => {
    setEditingQuotation(null);
    setFormData({
      customerId: '',
      customerName: '',
      customerContact: '',
      customerAddress: '',
      date: new Date().toISOString().split('T')[0],
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'draft',
      notes: '',
      terms: '',
      preparedBy: '',
      approvedBy: ''
    });
    setItems([
      {
        id: '1',
        quotationId: '',
        medicineId: '',
        medicineName: '',
        quantity: 1,
        unit: 'tablet',
        unitPrice: 0,
        discount: 0,
        tax: 0,
        total: 0
      }
    ]);
  };

  // Fetch quotations on component mount
  useEffect(() => {
    fetchQuotations();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">{t('quotations_manager')}</h2>
        <Dialog open={open} onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              {t('add_quotation')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingQuotation ? t('edit_quotation') : t('add_quotation')}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="customerName">{t('customer_name')}</Label>
                  <Input
                    id="customerName"
                    value={formData.customerName}
                    onChange={(e) => handleInputChange('customerName', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="customerContact">{t('customer_contact')}</Label>
                  <Input
                    id="customerContact"
                    value={formData.customerContact}
                    onChange={(e) => handleInputChange('customerContact', e.target.value)}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">{t('quotation_date')}</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => handleInputChange('date', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="validUntil">{t('valid_until')}</Label>
                  <Input
                    id="validUntil"
                    type="date"
                    value={formData.validUntil}
                    onChange={(e) => handleInputChange('validUntil', e.target.value)}
                    required
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="customerAddress">{t('customer_address')}</Label>
                <Textarea
                  id="customerAddress"
                  value={formData.customerAddress}
                  onChange={(e) => handleInputChange('customerAddress', e.target.value)}
                  rows={2}
                />
              </div>
              
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium">{t('items')}</h3>
                  <Button type="button" variant="outline" size="sm" onClick={addItem}>
                    <Plus className="mr-2 h-4 w-4" />
                    {t('add_item')}
                  </Button>
                </div>
                
                <div className="space-y-4">
                  {items.map((item, index) => (
                    <div key={item.id} className="grid grid-cols-1 md:grid-cols-12 gap-2 p-3 border rounded-lg">
                      <div className="md:col-span-4 space-y-2">
                        <Label htmlFor={`medicineName-${index}`}>{t('item_name')}</Label>
                        <Input
                          id={`medicineName-${index}`}
                          value={item.medicineName}
                          onChange={(e) => handleItemChange(index, 'medicineName', e.target.value)}
                          placeholder={t('enter_item_name')}
                          required
                        />
                      </div>
                      <div className="md:col-span-2 space-y-2">
                        <Label htmlFor={`quantity-${index}`}>{t('quantity')}</Label>
                        <Input
                          id={`quantity-${index}`}
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value) || 1)}
                          required
                        />
                      </div>
                      <div className="md:col-span-2 space-y-2">
                        <Label htmlFor={`unit-${index}`}>{t('unit')}</Label>
                        <Input
                          id={`unit-${index}`}
                          value={item.unit}
                          onChange={(e) => handleItemChange(index, 'unit', e.target.value)}
                          placeholder={t('unit')}
                        />
                      </div>
                      <div className="md:col-span-2 space-y-2">
                        <Label htmlFor={`unitPrice-${index}`}>{t('unit_price')}</Label>
                        <Input
                          id={`unitPrice-${index}`}
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.unitPrice}
                          onChange={(e) => handleItemChange(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                        />
                      </div>
                      <div className="md:col-span-1 flex items-end">
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="icon"
                          onClick={() => removeItem(index)}
                          disabled={items.length <= 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="md:col-span-12 space-y-2">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                          <div>
                            <Label htmlFor={`discount-${index}`}>{t('discount')}</Label>
                            <Input
                              id={`discount-${index}`}
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.discount}
                              onChange={(e) => handleItemChange(index, 'discount', parseFloat(e.target.value) || 0)}
                            />
                          </div>
                          <div>
                            <Label htmlFor={`tax-${index}`}>{t('tax')}</Label>
                            <Input
                              id={`tax-${index}`}
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.tax}
                              onChange={(e) => handleItemChange(index, 'tax', parseFloat(e.target.value) || 0)}
                            />
                          </div>
                          <div>
                            <Label>{t('total')}</Label>
                            <Input
                              type="number"
                              step="0.01"
                              value={item.total}
                              readOnly
                              className="bg-muted"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="notes">{t('notes')}</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="terms">{t('terms')}</Label>
                  <Textarea
                    id="terms"
                    value={formData.terms}
                    onChange={(e) => handleInputChange('terms', e.target.value)}
                    rows={3}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="preparedBy">{t('prepared_by')}</Label>
                  <Input
                    id="preparedBy"
                    value={formData.preparedBy}
                    onChange={(e) => handleInputChange('preparedBy', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="approvedBy">{t('approved_by')}</Label>
                  <Input
                    id="approvedBy"
                    value={formData.approvedBy}
                    onChange={(e) => handleInputChange('approvedBy', e.target.value)}
                  />
                </div>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  {t('cancel')}
                </Button>
                <Button type="submit">
                  {editingQuotation ? t('update') : t('create')}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>{t('quotations_list')}</CardTitle>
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
                  <TableHead>{t('quotation_number')}</TableHead>
                  <TableHead>{t('customer_name')}</TableHead>
                  <TableHead>{t('date')}</TableHead>
                  <TableHead>{t('valid_until')}</TableHead>
                  <TableHead className="text-right">{t('total')} (Rs.)</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead>{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quotations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      {t('no_quotations')}
                    </TableCell>
                  </TableRow>
                ) : (
                  quotations.map((quotation) => (
                    <TableRow key={quotation.id}>
                      <TableCell className="font-medium">{quotation.quotationNumber}</TableCell>
                      <TableCell>{quotation.customerName}</TableCell>
                      <TableCell>
                        {new Date(quotation.date).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {new Date(quotation.validUntil).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="font-mono text-right font-medium">{(quotation.total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          quotation.status === 'accepted' 
                            ? 'bg-green-100 text-green-800' 
                            : quotation.status === 'rejected' 
                              ? 'bg-red-100 text-red-800' 
                              : quotation.status === 'expired' 
                                ? 'bg-gray-100 text-gray-800' 
                                : quotation.status === 'sent' 
                                  ? 'bg-blue-100 text-blue-800' 
                                  : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {t(quotation.status)}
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
                            <DropdownMenuItem onClick={() => handleEdit(quotation)}>
                              <Edit className="mr-2 h-4 w-4" />
                              {t('view_edit')}
                            </DropdownMenuItem>
                            {quotation.status === 'draft' && (
                              <DropdownMenuItem 
                                onClick={() => handleConvertToSalesOrder(quotation.id)}
                                className="text-green-600"
                              >
                                <FileBarChart className="mr-2 h-4 w-4" />
                                {t('convert_to_sales_order')}
                              </DropdownMenuItem>
                            )}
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
    </div>
  );
}