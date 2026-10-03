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
  Check,
  X,
  Clock
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';

interface PurchaseRequisition {
  id: string;
  requisitionNumber: string;
  requestedBy: string;
  department: string;
  status: 'pending' | 'approved' | 'rejected' | 'ordered';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  requiredByDate: string;
  notes: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
  items: PurchaseRequisitionItem[];
}

interface PurchaseRequisitionItem {
  id: string;
  requisitionId: string;
  medicineId: string;
  medicineName: string;
  quantity: number;
  unit: string;
  estimatedPrice: number;
  purpose: string;
}

const priorities = ['low', 'medium', 'high', 'urgent'];
const statuses = ['pending', 'approved', 'rejected', 'ordered'];
const departments = ['Pharmacy', 'Store', 'Administration', 'Laboratory'];

export function PurchaseRequisitions() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [requisitions, setRequisitions] = useState<PurchaseRequisition[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editingRequisition, setEditingRequisition] = useState<PurchaseRequisition | null>(null);
  const [formData, setFormData] = useState({
    requestedBy: '',
    department: 'Pharmacy',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
    requiredByDate: new Date().toISOString().split('T')[0],
    notes: ''
  });
  const [items, setItems] = useState<PurchaseRequisitionItem[]>([
    {
      id: '1',
      requisitionId: '',
      medicineId: '',
      medicineName: '',
      quantity: 1,
      unit: 'tablet',
      estimatedPrice: 0,
      purpose: ''
    }
  ]);

  // Fetch all purchase requisitions
  const fetchRequisitions = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/purchase-requisitions');
      if (!response.ok) throw new Error('Failed to fetch requisitions');
      const data = await response.json();
      setRequisitions(data);
    } catch (error) {
      toast({
        title: t('error'),
        description: t('requisitions_fetch_error'),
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
      return newItems;
    });
  };

  // Add new item
  const addItem = () => {
    setItems(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        requisitionId: '',
        medicineId: '',
        medicineName: '',
        quantity: 1,
        unit: 'tablet',
        estimatedPrice: 0,
        purpose: ''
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
        requiredByDate: new Date(formData.requiredByDate).toISOString(),
        items: items.map(item => ({
          ...item,
          estimatedPrice: parseFloat(item.estimatedPrice as any) || 0
        }))
      };
      
      const url = editingRequisition 
        ? `/api/purchase-requisitions/${editingRequisition.id}` 
        : '/api/purchase-requisitions';
        
      const method = editingRequisition ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) throw new Error('Failed to save requisition');
      
      toast({
        title: t('success'),
        description: editingRequisition 
          ? t('requisition_updated') 
          : t('requisition_created')
      });
      
      setOpen(false);
      setEditingRequisition(null);
      setFormData({
        requestedBy: '',
        department: 'Pharmacy',
        priority: 'medium',
        requiredByDate: new Date().toISOString().split('T')[0],
        notes: ''
      });
      setItems([
        {
          id: '1',
          requisitionId: '',
          medicineId: '',
          medicineName: '',
          quantity: 1,
          unit: 'tablet',
          estimatedPrice: 0,
          purpose: ''
        }
      ]);
      fetchRequisitions();
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('requisition_save_error'),
        variant: 'destructive'
      });
    }
  };

  // Handle edit requisition
  const handleEdit = async (requisition: PurchaseRequisition) => {
    try {
      // Fetch full requisition with items
      const response = await fetch(`/api/purchase-requisitions?id=${requisition.id}`);
      if (!response.ok) throw new Error('Failed to fetch requisition details');
      const fullRequisition = await response.json();
      
      setEditingRequisition(fullRequisition);
      setFormData({
        requestedBy: fullRequisition.requestedBy,
        department: fullRequisition.department,
        priority: fullRequisition.priority,
        requiredByDate: fullRequisition.requiredByDate.split('T')[0],
        notes: fullRequisition.notes
      });
      setItems(fullRequisition.items);
      setOpen(true);
    } catch (error) {
      toast({
        title: t('error'),
        description: t('requisition_fetch_error'),
        variant: 'destructive'
      });
    }
  };

  // Handle approve/reject requisition
  const handleStatusChange = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const response = await fetch(`/api/purchase-requisitions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          approvedBy: 'Admin', // In a real app, this would be the current user
          approvedAt: new Date().toISOString()
        })
      });
      
      if (!response.ok) throw new Error('Failed to update requisition status');
      
      toast({
        title: t('success'),
        description: status === 'approved' 
          ? t('requisition_approved') 
          : t('requisition_rejected')
      });
      
      fetchRequisitions();
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('requisition_status_error'),
        variant: 'destructive'
      });
    }
  };

  // Reset form
  const resetForm = () => {
    setEditingRequisition(null);
    setFormData({
      requestedBy: '',
      department: 'Pharmacy',
      priority: 'medium',
      requiredByDate: new Date().toISOString().split('T')[0],
      notes: ''
    });
    setItems([
      {
        id: '1',
        requisitionId: '',
        medicineId: '',
        medicineName: '',
        quantity: 1,
        unit: 'tablet',
        estimatedPrice: 0,
        purpose: ''
      }
    ]);
  };

  // Fetch requisitions on component mount
  useEffect(() => {
    fetchRequisitions();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">{t('purchase_requisitions')}</h2>
        <Dialog open={open} onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              {t('add_requisition')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingRequisition ? t('edit_requisition') : t('add_requisition')}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="requestedBy">{t('requested_by')}</Label>
                  <Input
                    id="requestedBy"
                    value={formData.requestedBy}
                    onChange={(e) => handleInputChange('requestedBy', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">{t('department')}</Label>
                  <Select 
                    value={formData.department} 
                    onValueChange={(value) => handleInputChange('department', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map(dept => (
                        <SelectItem key={dept} value={dept}>
                          {dept}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="priority">{t('priority')}</Label>
                  <Select 
                    value={formData.priority} 
                    onValueChange={(value: any) => handleInputChange('priority', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {priorities.map(priority => (
                        <SelectItem key={priority} value={priority}>
                          {t(priority)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="requiredByDate">{t('required_by_date')}</Label>
                  <Input
                    id="requiredByDate"
                    type="date"
                    value={formData.requiredByDate}
                    onChange={(e) => handleInputChange('requiredByDate', e.target.value)}
                    required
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
                      <div className="md:col-span-4 space-y-2">
                        <Label htmlFor={`itemName-${index}`}>{t('item_name')}</Label>
                        <Input
                          id={`itemName-${index}`}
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
                        <Label htmlFor={`price-${index}`}>{t('estimated_price')}</Label>
                        <Input
                          id={`price-${index}`}
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.estimatedPrice}
                          onChange={(e) => handleItemChange(index, 'estimatedPrice', parseFloat(e.target.value) || 0)}
                        />
                      </div>
                      <div className="md:col-span-2 flex items-end">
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
                        <Label htmlFor={`purpose-${index}`}>{t('purpose')}</Label>
                        <Textarea
                          id={`purpose-${index}`}
                          value={item.purpose}
                          onChange={(e) => handleItemChange(index, 'purpose', e.target.value)}
                          placeholder={t('purpose_placeholder')}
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
                  {editingRequisition ? t('update') : t('create')}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>{t('requisitions_list')}</CardTitle>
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
                  <TableHead>{t('requisition_number')}</TableHead>
                  <TableHead>{t('requested_by')}</TableHead>
                  <TableHead>{t('department')}</TableHead>
                  <TableHead>{t('priority')}</TableHead>
                  <TableHead>{t('required_by_date')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead>{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requisitions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      {t('no_requisitions')}
                    </TableCell>
                  </TableRow>
                ) : (
                  requisitions.map((requisition) => (
                    <TableRow key={requisition.id}>
                      <TableCell className="font-medium">{requisition.requisitionNumber}</TableCell>
                      <TableCell>{requisition.requestedBy}</TableCell>
                      <TableCell>{requisition.department}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          requisition.priority === 'urgent' 
                            ? 'bg-red-100 text-red-800' 
                            : requisition.priority === 'high' 
                              ? 'bg-orange-100 text-orange-800' 
                              : requisition.priority === 'medium' 
                                ? 'bg-yellow-100 text-yellow-800' 
                                : 'bg-green-100 text-green-800'
                        }`}>
                          {t(requisition.priority)}
                        </span>
                      </TableCell>
                      <TableCell>
                        {new Date(requisition.requiredByDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          requisition.status === 'approved' 
                            ? 'bg-green-100 text-green-800' 
                            : requisition.status === 'rejected' 
                              ? 'bg-red-100 text-red-800' 
                              : requisition.status === 'ordered' 
                                ? 'bg-blue-100 text-blue-800' 
                                : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {t(requisition.status)}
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
                            <DropdownMenuItem onClick={() => handleEdit(requisition)}>
                              <Edit className="mr-2 h-4 w-4" />
                              {t('view_edit')}
                            </DropdownMenuItem>
                            {requisition.status === 'pending' && (
                              <>
                                <DropdownMenuItem 
                                  onClick={() => handleStatusChange(requisition.id, 'approved')}
                                  className="text-green-600"
                                >
                                  <Check className="mr-2 h-4 w-4" />
                                  {t('approve')}
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => handleStatusChange(requisition.id, 'rejected')}
                                  className="text-red-600"
                                >
                                  <X className="mr-2 h-4 w-4" />
                                  {t('reject')}
                                </DropdownMenuItem>
                              </>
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