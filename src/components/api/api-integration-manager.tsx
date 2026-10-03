'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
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
import { MoreHorizontal, Play, Edit, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';

interface ApiIntegration {
  id: string;
  name: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers: Record<string, string>;
  authType: 'none' | 'basic' | 'bearer' | 'apiKey';
  authValue: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export function ApiIntegrationManager() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [integrations, setIntegrations] = useState<ApiIntegration[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingIntegration, setEditingIntegration] = useState<ApiIntegration | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    endpoint: '',
    method: 'GET' as 'GET' | 'POST' | 'PUT' | 'DELETE',
    headers: '{}',
    authType: 'none' as 'none' | 'basic' | 'bearer' | 'apiKey',
    authValue: '',
    isActive: true
  });

  // Fetch all API integrations
  const fetchIntegrations = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/integrations');
      if (!response.ok) throw new Error('Failed to fetch integrations');
      const data = await response.json();
      setIntegrations(data);
    } catch (error) {
      toast({
        title: t('error'),
        description: t('api_integrations_fetch_error'),
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle form input changes
  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      // Validate headers JSON
      let headers = {};
      if (formData.headers.trim()) {
        headers = JSON.parse(formData.headers);
      }
      
      const payload = {
        ...formData,
        headers
      };
      
      const url = editingIntegration 
        ? `/api/integrations/${editingIntegration.id}` 
        : '/api/integrations';
        
      const method = editingIntegration ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) throw new Error('Failed to save integration');
      
      toast({
        title: t('success'),
        description: editingIntegration 
          ? t('api_integration_updated') 
          : t('api_integration_created')
      });
      
      setOpen(false);
      setEditingIntegration(null);
      setFormData({
        name: '',
        endpoint: '',
        method: 'GET',
        headers: '{}',
        authType: 'none',
        authValue: '',
        isActive: true
      });
      fetchIntegrations();
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('api_integration_save_error'),
        variant: 'destructive'
      });
    }
  };

  // Handle edit integration
  const handleEdit = (integration: ApiIntegration) => {
    setEditingIntegration(integration);
    setFormData({
      name: integration.name,
      endpoint: integration.endpoint,
      method: integration.method,
      headers: JSON.stringify(integration.headers, null, 2),
      authType: integration.authType,
      authValue: integration.authValue,
      isActive: integration.isActive
    });
    setOpen(true);
  };

  // Handle delete integration
  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/integrations/${id}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) throw new Error('Failed to delete integration');
      
      toast({
        title: t('success'),
        description: t('api_integration_deleted')
      });
      
      fetchIntegrations();
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('api_integration_delete_error'),
        variant: 'destructive'
      });
    }
  };

  // Handle execute integration
  const handleExecute = async (id: string) => {
    try {
      const response = await fetch(`/api/integrations/${id}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      
      if (!response.ok) throw new Error('Failed to execute integration');
      
      toast({
        title: t('success'),
        description: t('api_integration_executed')
      });
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('api_integration_execute_error'),
        variant: 'destructive'
      });
    }
  };

  // Reset form
  const resetForm = () => {
    setEditingIntegration(null);
    setFormData({
      name: '',
      endpoint: '',
      method: 'GET',
      headers: '{}',
      authType: 'none',
      authValue: '',
      isActive: true
    });
  };

  // Fetch integrations on component mount
  useEffect(() => {
    fetchIntegrations();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">{t('api_integration_manager')}</h2>
        <Dialog open={open} onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>{t('add_api_integration')}</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingIntegration ? t('edit_api_integration') : t('add_api_integration')}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">{t('api_integration_name')}</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endpoint">{t('api_endpoint')}</Label>
                  <Input
                    id="endpoint"
                    value={formData.endpoint}
                    onChange={(e) => handleInputChange('endpoint', e.target.value)}
                    required
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="method">{t('http_method')}</Label>
                  <Select 
                    value={formData.method} 
                    onValueChange={(value) => handleInputChange('method', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GET">GET</SelectItem>
                      <SelectItem value="POST">POST</SelectItem>
                      <SelectItem value="PUT">PUT</SelectItem>
                      <SelectItem value="DELETE">DELETE</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="authType">{t('authentication')}</Label>
                  <Select 
                    value={formData.authType} 
                    onValueChange={(value) => handleInputChange('authType', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t('no_auth')}</SelectItem>
                      <SelectItem value="basic">{t('basic_auth')}</SelectItem>
                      <SelectItem value="bearer">{t('bearer_token')}</SelectItem>
                      <SelectItem value="apiKey">{t('api_key')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              {formData.authType !== 'none' && (
                <div className="space-y-2">
                  <Label htmlFor="authValue">
                    {formData.authType === 'basic' ? t('basic_auth_value') : 
                     formData.authType === 'bearer' ? t('bearer_token') : 
                     t('api_key_value')}
                  </Label>
                  <Input
                    id="authValue"
                    value={formData.authValue}
                    onChange={(e) => handleInputChange('authValue', e.target.value)}
                    placeholder={
                      formData.authType === 'basic' ? 'username:password' : 
                      formData.authType === 'bearer' ? 'token' : 
                      'key'
                    }
                  />
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="headers">{t('headers')} (JSON)</Label>
                <Textarea
                  id="headers"
                  value={formData.headers}
                  onChange={(e) => handleInputChange('headers', e.target.value)}
                  rows={4}
                  placeholder='{"Content-Type": "application/json"}'
                />
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => handleInputChange('isActive', checked)}
                />
                <Label htmlFor="isActive">{t('active')}</Label>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  {t('cancel')}
                </Button>
                <Button type="submit">
                  {editingIntegration ? t('update') : t('create')}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      
      {loading ? (
        <div className="flex justify-center items-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{t('api_integrations')}</CardTitle>
          </CardHeader>
          <CardContent>
            {integrations.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500">{t('no_api_integrations')}</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('name')}</TableHead>
                    <TableHead>{t('endpoint')}</TableHead>
                    <TableHead>{t('method')}</TableHead>
                    <TableHead>{t('status')}</TableHead>
                    <TableHead>{t('actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {integrations.map((integration) => (
                    <TableRow key={integration.id}>
                      <TableCell className="font-medium">{integration.name}</TableCell>
                      <TableCell className="max-w-xs truncate">{integration.endpoint}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          integration.method === 'GET' ? 'bg-blue-100 text-blue-800' :
                          integration.method === 'POST' ? 'bg-green-100 text-green-800' :
                          integration.method === 'PUT' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {integration.method}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          integration.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {integration.isActive ? t('active') : t('inactive')}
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
                            <DropdownMenuItem onClick={() => handleExecute(integration.id)}>
                              <Play className="mr-2 h-4 w-4" />
                              {t('execute')}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEdit(integration)}>
                              <Edit className="mr-2 h-4 w-4" />
                              {t('edit')}
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleDelete(integration.id)}
                              className="text-red-600"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              {t('delete')}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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