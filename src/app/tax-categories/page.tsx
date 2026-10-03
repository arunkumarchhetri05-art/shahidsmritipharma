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
import { Plus, Edit, Trash2 } from 'lucide-react';
import type { TaxCategory, TaxConfiguration } from '@/lib/types';

export default function TaxCategoriesPage() {
  const { t } = useLanguage();
  const { toast } = useToast();
  
  const [categories, setCategories] = useState<TaxCategory[]>([]);
  const [configurations, setConfigurations] = useState<TaxConfiguration[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<TaxCategory | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    taxConfigId: '',
    isActive: true
  });

  // Fetch tax categories and configurations
  useEffect(() => {
    fetchCategories();
    fetchConfigurations();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/tax/categories');
      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      } else {
        throw new Error('Failed to fetch tax categories');
      }
    } catch (error) {
      console.error('Error fetching tax categories:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch tax categories"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchConfigurations = async () => {
    try {
      const response = await fetch('/api/tax/configurations');
      if (response.ok) {
        const data = await response.json();
        setConfigurations(data);
      } else {
        throw new Error('Failed to fetch tax configurations');
      }
    } catch (error) {
      console.error('Error fetching tax configurations:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch tax configurations"
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const method = editingCategory ? 'PUT' : 'POST';
      const url = '/api/tax/categories';
      const body = editingCategory 
        ? { ...formData, id: editingCategory.id } 
        : formData;
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body)
      });
      
      if (response.ok) {
        toast({
          title: "Success",
          description: editingCategory 
            ? "Tax category updated successfully" 
            : "Tax category created successfully"
        });
        
        setIsDialogOpen(false);
        setEditingCategory(null);
        setFormData({ name: '', description: '', taxConfigId: '', isActive: true });
        fetchCategories();
      } else {
        throw new Error('Failed to save tax category');
      }
    } catch (error) {
      console.error('Error saving tax category:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save tax category"
      });
    }
  };

  const handleEdit = (category: TaxCategory) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || '',
      taxConfigId: category.taxConfigId,
      isActive: category.isActive
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this tax category?')) {
      return;
    }
    
    try {
      const response = await fetch(`/api/tax/categories`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id, isActive: false })
      });
      
      if (response.ok) {
        toast({
          title: "Success",
          description: "Tax category deleted successfully"
        });
        fetchCategories();
      } else {
        throw new Error('Failed to delete tax category');
      }
    } catch (error) {
      console.error('Error deleting tax category:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete tax category"
      });
    }
  };

  const openCreateDialog = () => {
    setEditingCategory(null);
    setFormData({ name: '', description: '', taxConfigId: '', isActive: true });
    setIsDialogOpen(true);
  };

  // Get tax configuration name by ID
  const getTaxConfigName = (id: string) => {
    const config = configurations.find(c => c.id === id);
    return config ? `${config.name} (${config.rate}%)` : 'N/A';
  };

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Tax Categories</h2>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          Add Category
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tax Categories</CardTitle>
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
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Tax Configuration</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell>{category.name}</TableCell>
                    <TableCell>{category.description || 'N/A'}</TableCell>
                    <TableCell>{getTaxConfigName(category.taxConfigId)}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        category.isActive 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {category.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleEdit(category)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleDelete(category.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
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
            <DialogTitle>
              {editingCategory ? 'Edit Tax Category' : 'Create Tax Category'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="taxConfigId">Tax Configuration</Label>
                <Select 
                  value={formData.taxConfigId} 
                  onValueChange={(value) => setFormData({...formData, taxConfigId: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select tax configuration" />
                  </SelectTrigger>
                  <SelectContent>
                    {configurations.map((config) => (
                      <SelectItem key={config.id} value={config.id}>
                        {config.name} ({config.rate}%)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-center space-x-2">
                <input
                  id="isActive"
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                  className="h-4 w-4"
                />
                <Label htmlFor="isActive">Active</Label>
              </div>
            </div>
            
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {editingCategory ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}