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
import { Plus, Edit, Trash2 } from 'lucide-react';
import type { TaxConfiguration } from '@/lib/types';

export default function TaxConfigurationsPage() {
  const { t } = useLanguage();
  const { toast } = useToast();
  
  const [configurations, setConfigurations] = useState<TaxConfiguration[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<TaxConfiguration | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    rate: 0,
    type: 'GST',
    isActive: true
  });

  // Fetch tax configurations
  useEffect(() => {
    fetchConfigurations();
  }, []);

  const fetchConfigurations = async () => {
    try {
      setLoading(true);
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
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const method = editingConfig ? 'PUT' : 'POST';
      const url = '/api/tax/configurations';
      const body = editingConfig 
        ? { ...formData, id: editingConfig.id } 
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
          description: editingConfig 
            ? "Tax configuration updated successfully" 
            : "Tax configuration created successfully"
        });
        
        setIsDialogOpen(false);
        setEditingConfig(null);
        setFormData({ name: '', rate: 0, type: 'GST', isActive: true });
        fetchConfigurations();
      } else {
        throw new Error('Failed to save tax configuration');
      }
    } catch (error) {
      console.error('Error saving tax configuration:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save tax configuration"
      });
    }
  };

  const handleEdit = (config: TaxConfiguration) => {
    setEditingConfig(config);
    setFormData({
      name: config.name,
      rate: config.rate,
      type: config.type,
      isActive: config.isActive
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this tax configuration?')) {
      return;
    }
    
    try {
      const response = await fetch(`/api/tax/configurations`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id, isActive: false })
      });
      
      if (response.ok) {
        toast({
          title: "Success",
          description: "Tax configuration deleted successfully"
        });
        fetchConfigurations();
      } else {
        throw new Error('Failed to delete tax configuration');
      }
    } catch (error) {
      console.error('Error deleting tax configuration:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete tax configuration"
      });
    }
  };

  const openCreateDialog = () => {
    setEditingConfig(null);
    setFormData({ name: '', rate: 0, type: 'GST', isActive: true });
    setIsDialogOpen(true);
  };

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Tax Configurations</h2>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          Add Configuration
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tax Configurations</CardTitle>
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
                  <TableHead>Type</TableHead>
                  <TableHead>Rate (%)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {configurations.map((config) => (
                  <TableRow key={config.id}>
                    <TableCell>{config.name}</TableCell>
                    <TableCell>{config.type}</TableCell>
                    <TableCell>{config.rate}%</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        config.isActive 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {config.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleEdit(config)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleDelete(config.id)}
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
              {editingConfig ? 'Edit Tax Configuration' : 'Create Tax Configuration'}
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
                <Label htmlFor="type">Type</Label>
                <select
                  id="type"
                  className="w-full p-2 border rounded"
                  value={formData.type}
                  onChange={(e) => setFormData({...formData, type: e.target.value})}
                >
                  <option value="GST">GST</option>
                  <option value="VAT">VAT</option>
                  <option value="CST">CST</option>
                  <option value="Service Tax">Service Tax</option>
                </select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="rate">Rate (%)</Label>
                <Input
                  id="rate"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={formData.rate}
                  onChange={(e) => setFormData({...formData, rate: parseFloat(e.target.value) || 0})}
                  required
                />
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
                {editingConfig ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}