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
  Trash2, 
  MoreHorizontal,
  CheckCircle,
  XCircle,
  Package
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';

interface GRN {
  id: string;
  grnNumber: string;
  purchaseOrderId: string;
  supplierId: string;
  supplierName: string;
  receivedDate: string;
  receivedBy: string;
  status: 'pending' | 'received' | 'partially_received' | 'cancelled';
  notes: string;
  totalItems: number;
  receivedItems: number;
  createdAt: string;
  updatedAt: string;
  items: GRNItem[];
}

interface GRNItem {
  id: string;
  grnId: string;
  purchaseOrderItemId: string;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: string;
  orderedQuantity: number;
  receivedQuantity: number;
  rejectedQuantity: number;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  location: string;
  remarks: string;
}

const statuses = ['pending', 'received', 'partially_received', 'cancelled'];

export function GRNManager() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [grns, setGrns] = useState<GRN[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editingGRN, setEditingGRN] = useState<GRN | null>(null);
  const [formData, setFormData] = useState({
    purchaseOrderId: '',
    supplierId: '',
    supplierName: '',
    receivedDate: new Date().toISOString().split('T')[0],
    receivedBy: '',
    status: 'pending' as 'pending' | 'received' | 'partially_received' | 'cancelled',
    notes: '',
    totalItems: 0,
    receivedItems: 0
  });
  const [items, setItems] = useState<GRNItem[]>([
    {
      id: '1',
      grnId: '',
      purchaseOrderItemId: '',
      medicineId: '',
      medicineName: '',
      batchNumber: '',
      expiryDate: new Date().toISOString().split('T')[0],
      orderedQuantity: 0,
      receivedQuantity: 0,
      rejectedQuantity: 0,
      unit: 'tablet',
      costPrice: 0,
      sellingPrice: 0,
      location: '',
      remarks: ''
    }
  ]);

  // Fetch all GRNs
  const fetchGRNs = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/grn');
      if (!response.ok) throw new Error('Failed to fetch GRNs');
      const data = await response.json();
      setGrns(data);
    } catch (error) {
      toast({
        title: t('error'),
        description: t('grns_fetch_error'),
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle form input changes
  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Handle item input changes
  const handleItemChange = (index: number, field: string, value: string | number) => {
    setItems(prev => {
      const newItems = [...prev];
      (newItems[index] as any)[field] = value;
      return newItems;
    });
  };

  // Add new item
  const addItem = () => {
    setItems(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        grnId: '',
        purchaseOrderItemId: '',
        medicineId: '',
        medicineName: '',
        batchNumber: '',
        expiryDate: new Date().toISOString().split('T')[0],
        orderedQuantity: 0,
        receivedQuantity: 0,
        rejectedQuantity: 0,
        unit: 'tablet',
        costPrice: 0,
        sellingPrice: 0,
        location: '',
        remarks: ''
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
      const payload = {
        ...formData,
        receivedDate: new Date(formData.receivedDate).toISOString(),
        items: items.map(item => ({
          ...item,
          expiryDate: new Date(item.expiryDate).toISOString(),
          costPrice: parseFloat(item.costPrice as any) || 0,
          sellingPrice: parseFloat(item.sellingPrice as any) || 0
        }))
      };
      
      const url = editingGRN 
        ? `/api/grn/${editingGRN.id}` 
        : '/api/grn';
        
      const method = editingGRN ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) throw new Error('Failed to save GRN');
      
      toast({
        title: t('success'),
        description: editingGRN 
          ? t('grn_updated') 
          : t('grn_created')
      });
      
      setOpen(false);
      setEditingGRN(null);
      setFormData({
        purchaseOrderId: '',
        supplierId: '',
        supplierName: '',
        receivedDate: new Date().toISOString().split('T')[0],
        receivedBy: '',
        status: 'pending',
        notes: '',
        totalItems: 0,
        receivedItems: 0
      });
      setItems([
        {
          id: '1',
          grnId: '',
          purchaseOrderItemId: '',
          medicineId: '',
          medicineName: '',
          batchNumber: '',
          expiryDate: new Date().toISOString().split('T')[0],
          orderedQuantity: 0,
          receivedQuantity: 0,
          rejectedQuantity: 0,
          unit: 'tablet',
          costPrice: 0,
          sellingPrice: 0,
          location: '',
          remarks: ''
        }
      ]);
      fetchGRNs();
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('grn_save_error'),
        variant: 'destructive'
      });
    }
  };

  // Handle edit GRN
  const handleEdit = async (grn: GRN) => {
    try {
      // Fetch full GRN with items
      const response = await fetch(`/api/grn?id=${grn.id}`);
      if (!response.ok) throw new Error('Failed to fetch GRN details');
      const fullGRN = await response.json();
      
      setEditingGRN(fullGRN);
      setFormData({
        purchaseOrderId: fullGRN.purchaseOrderId,
        supplierId: fullGRN.supplierId,
        supplierName: fullGRN.supplierName,
        receivedDate: fullGRN.receivedDate.split('T')[0],
        receivedBy: fullGRN.receivedBy,
        status: fullGRN.status,
        notes: fullGRN.notes,
        totalItems: fullGRN.totalItems,
        receivedItems: fullGRN.receivedItems
      });
      setItems(fullGRN.items);
      setOpen(true);
    } catch (error) {
      toast({
        title: t('error'),
        description: t('grn_fetch_error'),
        variant: 'destructive'
      });
    }
  };

  // Handle receive goods
  const handleReceiveGoods = async (id: string) => {
    try {
      const response = await fetch(`/api/grn/${id}/receive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (!response.ok) throw new Error('Failed to receive goods');
      
      toast({
        title: t('success'),
        description: t('goods_received_success')
      });
      
      fetchGRNs();
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('goods_receive_error'),
        variant: 'destructive'
      });
    }
  };

  // Reset form
  const resetForm = () => {
    setEditingGRN(null);
    setFormData({
      purchaseOrderId: '',
      supplierId: '',
      supplierName: '',
      receivedDate: new Date().toISOString().split('T')[0],
      receivedBy: '',
      status: 'pending',
      notes: '',
      totalItems: 0,
      receivedItems: 0
    });
    setItems([
      {
        id: '1',
        grnId: '',
        purchaseOrderItemId: '',
        medicineId: '',
        medicineName: '',
        batchNumber: '',
        expiryDate: new Date().toISOString().split('T')[0],
        orderedQuantity: 0,
        receivedQuantity: 0,
        rejectedQuantity: 0,
        unit: 'tablet',
        costPrice: 0,
        sellingPrice: 0,
        location: '',
        remarks: ''
      }
    ]);
  };

  // Fetch GRNs on component mount
  useEffect(() => {
    fetchGRNs();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">{t('grn_manager')}</h2>
        <Dialog open={open} onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              {t('add_grn')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingGRN ? t('edit_grn') : t('add_grn')}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="purchaseOrderId">{t('purchase_order_id')}</Label>
                  <Input
                    id="purchaseOrderId"
                    value={formData.purchaseOrderId}
                    onChange={(e) => handleInputChange('purchaseOrderId', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="supplierName">{t('supplier_name')}</Label>
                  <Input
                    id="supplierName"
                    value={formData.supplierName}
                    onChange={(e) => handleInputChange('supplierName', e.target.value)}
                    required
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="receivedDate">{t('received_date')}</Label>
                  <Input
                    id="receivedDate"
                    type="date"
                    value={formData.receivedDate}
                    onChange={(e) => handleInputChange('receivedDate', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="receivedBy">{t('received_by')}</Label>
                  <Input
                    id="receivedBy"
                    value={formData.receivedBy}
                    onChange={(e) => handleInputChange('receivedBy', e.target.value)}
                    required
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="status">{t('status')}</Label>
                  <Select 
                    value={formData.status} 
                    onValueChange={(value: any) => handleInputChange('status', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statuses.map(status => (
                        <SelectItem key={status} value={status}>
                          {t(status)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="totalItems">{t('total_items')}</Label>
                  <Input
                    id="totalItems"
                    type="number"
                    value={formData.totalItems}
                    onChange={(e) => handleInputChange('totalItems', parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="notes">{t('notes')}</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  rows={3}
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
                      <div className="md:col-span-3 space-y-2">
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
                        <Label htmlFor={`batchNumber-${index}`}>{t('batch_number')}</Label>
                        <Input
                          id={`batchNumber-${index}`}
                          value={item.batchNumber}
                          onChange={(e) => handleItemChange(index, 'batchNumber', e.target.value)}
                          placeholder={t('batch_number')}
                        />
                      </div>
                      <div className="md:col-span-2 space-y-2">
                        <Label htmlFor={`expiryDate-${index}`}>{t('expiry_date')}</Label>
                        <Input
                          id={`expiryDate-${index}`}
                          type="date"
                          value={item.expiryDate}
                          onChange={(e) => handleItemChange(index, 'expiryDate', e.target.value)}
                        />
                      </div>
                      <div className="md:col-span-2 space-y-2">
                        <Label htmlFor={`orderedQuantity-${index}`}>{t('ordered_qty')}</Label>
                        <Input
                          id={`orderedQuantity-${index}`}
                          type="number"
                          min="0"
                          value={item.orderedQuantity}
                          onChange={(e) => handleItemChange(index, 'orderedQuantity', parseInt(e.target.value) || 0)}
                        />
                      </div>
                      <div className="md:col-span-2 space-y-2">
                        <Label htmlFor={`receivedQuantity-${index}`}>{t('received_qty')}</Label>
                        <Input
                          id={`receivedQuantity-${index}`}
                          type="number"
                          min="0"
                          value={item.receivedQuantity}
                          onChange={(e) => handleItemChange(index, 'receivedQuantity', parseInt(e.target.value) || 0)}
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
                      <div className="md:col-span-4 space-y-2">
                        <Label htmlFor={`costPrice-${index}`}>{t('cost_price')}</Label>
                        <Input
                          id={`costPrice-${index}`}
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.costPrice}
                          onChange={(e) => handleItemChange(index, 'costPrice', parseFloat(e.target.value) || 0)}
                        />
                      </div>
                      <div className="md:col-span-4 space-y-2">
                        <Label htmlFor={`sellingPrice-${index}`}>{t('selling_price')}</Label>
                        <Input
                          id={`sellingPrice-${index}`}
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.sellingPrice}
                          onChange={(e) => handleItemChange(index, 'sellingPrice', parseFloat(e.target.value) || 0)}
                        />
                      </div>
                      <div className="md:col-span-4 space-y-2">
                        <Label htmlFor={`location-${index}`}>{t('location')}</Label>
                        <Input
                          id={`location-${index}`}
                          value={item.location}
                          onChange={(e) => handleItemChange(index, 'location', e.target.value)}
                          placeholder={t('location')}
                        />
                      </div>
                      <div className="md:col-span-12 space-y-2">
                        <Label htmlFor={`remarks-${index}`}>{t('remarks')}</Label>
                        <Textarea
                          id={`remarks-${index}`}
                          value={item.remarks}
                          onChange={(e) => handleItemChange(index, 'remarks', e.target.value)}
                          placeholder={t('remarks')}
                          rows={2}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  {t('cancel')}
                </Button>
                <Button type="submit">
                  {editingGRN ? t('update') : t('create')}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>{t('grns_list')}</CardTitle>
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
                  <TableHead>{t('grn_number')}</TableHead>
                  <TableHead>{t('purchase_order_id')}</TableHead>
                  <TableHead>{t('supplier_name')}</TableHead>
                  <TableHead>{t('received_date')}</TableHead>
                  <TableHead>{t('total_items')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead>{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {grns.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      {t('no_grns')}
                    </TableCell>
                  </TableRow>
                ) : (
                  grns.map((grn) => (
                    <TableRow key={grn.id}>
                      <TableCell className="font-medium">{grn.grnNumber}</TableCell>
                      <TableCell>{grn.purchaseOrderId}</TableCell>
                      <TableCell>{grn.supplierName}</TableCell>
                      <TableCell>
                        {new Date(grn.receivedDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell>{grn.totalItems}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          grn.status === 'received' 
                            ? 'bg-green-100 text-green-800' 
                            : grn.status === 'partially_received' 
                              ? 'bg-yellow-100 text-yellow-800' 
                              : grn.status === 'cancelled' 
                                ? 'bg-red-100 text-red-800' 
                                : 'bg-blue-100 text-blue-800'
                        }`}>
                          {t(grn.status)}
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
                            <DropdownMenuItem onClick={() => handleEdit(grn)}>
                              <Edit className="mr-2 h-4 w-4" />
                              {t('view_edit')}
                            </DropdownMenuItem>
                            {grn.status === 'pending' && (
                              <DropdownMenuItem 
                                onClick={() => handleReceiveGoods(grn.id)}
                                className="text-green-600"
                              >
                                <CheckCircle className="mr-2 h-4 w-4" />
                                {t('receive_goods')}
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