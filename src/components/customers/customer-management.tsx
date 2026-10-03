'use client';

import { useState, useEffect, useMemo } from 'react';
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
  Users, 
  Plus, 
  Edit, 
  MoreHorizontal,
  Star,
  Calendar,
  Gift,
  ArrowUpDown,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';

type CMSortKey = 'name' | 'contact' | 'membershipType' | 'loyaltyPoints' | 'totalSpent' | 'lastPurchase' | 'isActive';
type CMSortDir = 'asc' | 'desc' | null;

function CMSortIcon({ col, sortKey, sortDir }: { col: CMSortKey; sortKey: CMSortKey | null; sortDir: CMSortDir }) {
  if (sortKey !== col) return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300 group-hover:text-slate-500 transition-colors" />;
  if (sortDir === 'asc')  return <ArrowUp   className="inline ml-1 h-3 w-3 text-blue-500" />;
  if (sortDir === 'desc') return <ArrowDown  className="inline ml-1 h-3 w-3 text-blue-500" />;
  return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300" />;
}

interface Customer {
  id: string;
  name: string;
  contact: string;
  address: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  membershipType: 'regular' | 'silver' | 'gold' | 'platinum';
  loyaltyPoints: number;
  totalPurchases: number;
  totalSpent: number;
  lastPurchaseDate: string;
  creditLimit: number;
  currentBalance: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  transactions: CustomerTransaction[];
}

interface CustomerTransaction {
  id: string;
  customerId: string;
  transactionType: 'purchase' | 'redemption' | 'adjustment';
  amount: number;
  points: number;
  balanceAfter: number;
  referenceId: string;
  notes: string;
  createdAt: string;
}

interface LoyaltyTier {
  id: string;
  name: string;
  minSpent: number;
  minPurchases: number;
  discountRate: number;
  pointsMultiplier: number;
  benefits: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const membershipTypes = ['regular', 'silver', 'gold', 'platinum'];
const genders = ['male', 'female', 'other'];

export function CustomerManagement() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loyaltyTiers, setLoyaltyTiers] = useState<LoyaltyTier[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [activeTab, setActiveTab] = useState('customers');
  const [sortKey, setSortKey] = useState<CMSortKey | null>('name');
  const [sortDir, setSortDir] = useState<CMSortDir>('asc');

  const handleSort = (key: CMSortKey) => {
    setSortKey(prev => {
      if (prev !== key) { setSortDir('asc'); return key; }
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc');
      return prev;
    });
  };

  const [formData, setFormData] = useState({
    name: '',
    contact: '',
    address: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    membershipType: 'regular' as 'regular' | 'silver' | 'gold' | 'platinum',
    loyaltyPoints: 0,
    totalPurchases: 0,
    totalSpent: 0,
    creditLimit: 0,
    currentBalance: 0,
    isActive: true
  });

  // Fetch all customers
  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/customers-extended');
      if (!response.ok) throw new Error('Failed to fetch customers');
      const data = await response.json();
      setCustomers(data);
    } catch (error) {
      toast({
        title: t('error'),
        description: t('customers_fetch_error'),
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch loyalty tiers
  const fetchLoyaltyTiers = async () => {
    try {
      const response = await fetch('/api/loyalty-tiers');
      if (!response.ok) throw new Error('Failed to fetch loyalty tiers');
      const data = await response.json();
      setLoyaltyTiers(data);
    } catch (error) {
      toast({
        title: t('error'),
        description: t('loyalty_tiers_fetch_error'),
        variant: 'destructive'
      });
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
      const url = editingCustomer 
        ? `/api/customers-extended/${editingCustomer.id}` 
        : '/api/customers-extended';
        
      const method = editingCustomer ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          dateOfBirth: formData.dateOfBirth ? new Date(formData.dateOfBirth).toISOString() : undefined
        })
      });
      
      if (!response.ok) throw new Error('Failed to save customer');
      
      toast({
        title: t('success'),
        description: editingCustomer 
          ? t('customer_updated') 
          : t('customer_created')
      });
      
      setOpen(false);
      setEditingCustomer(null);
      setFormData({
        name: '',
        contact: '',
        address: '',
        email: '',
        phone: '',
        dateOfBirth: '',
        gender: '',
        membershipType: 'regular',
        loyaltyPoints: 0,
        totalPurchases: 0,
        totalSpent: 0,
        creditLimit: 0,
        currentBalance: 0,
        isActive: true
      });
      fetchCustomers();
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('customer_save_error'),
        variant: 'destructive'
      });
    }
  };

  // Handle edit customer
  const handleEdit = async (customer: Customer) => {
    try {
      // Fetch full customer with transactions
      const response = await fetch(`/api/customers-extended/${customer.id}`);
      if (!response.ok) throw new Error('Failed to fetch customer details');
      const fullCustomer = await response.json();
      
      setEditingCustomer(fullCustomer);
      setFormData({
        name: fullCustomer.name,
        contact: fullCustomer.contact,
        address: fullCustomer.address,
        email: fullCustomer.email,
        phone: fullCustomer.phone,
        dateOfBirth: fullCustomer.dateOfBirth.split('T')[0],
        gender: fullCustomer.gender,
        membershipType: fullCustomer.membershipType,
        loyaltyPoints: fullCustomer.loyaltyPoints,
        totalPurchases: fullCustomer.totalPurchases,
        totalSpent: fullCustomer.totalSpent,
        creditLimit: fullCustomer.creditLimit,
        currentBalance: fullCustomer.currentBalance,
        isActive: fullCustomer.isActive
      });
      setOpen(true);
    } catch (error) {
      toast({
        title: t('error'),
        description: t('customer_fetch_error'),
        variant: 'destructive'
      });
    }
  };

  // Reset form
  const resetForm = () => {
    setEditingCustomer(null);
    setFormData({
      name: '',
      contact: '',
      address: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      gender: '',
      membershipType: 'regular',
      loyaltyPoints: 0,
      totalPurchases: 0,
      totalSpent: 0,
      creditLimit: 0,
      currentBalance: 0,
      isActive: true
    });
  };

  // Fetch data on component mount
  useEffect(() => {
    fetchCustomers();
    fetchLoyaltyTiers();
  }, []);

  const sortedCustomers = useMemo(() => {
    return [...customers].sort((a, b) => {
      if (!sortKey || !sortDir) return 0;
      const dir = sortDir === 'asc' ? 1 : -1;
      switch (sortKey) {
        case 'name': return dir * a.name.localeCompare(b.name);
        case 'contact': return dir * (a.phone || a.email || '').localeCompare(b.phone || b.email || '');
        case 'membershipType': return dir * a.membershipType.localeCompare(b.membershipType);
        case 'loyaltyPoints': return dir * (a.loyaltyPoints - b.loyaltyPoints);
        case 'totalSpent': return dir * (a.totalSpent - b.totalSpent);
        case 'lastPurchase': return dir * (new Date(a.lastPurchaseDate || 0).getTime() - new Date(b.lastPurchaseDate || 0).getTime());
        case 'isActive': return dir * (Number(a.isActive) - Number(b.isActive));
        default: return 0;
      }
    });
  }, [customers, sortKey, sortDir]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">{t('customer_management')}</h2>
        <Dialog open={open} onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              {t('add_customer')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingCustomer ? t('edit_customer') : t('add_customer')}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">{t('customer_name')}</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">{t('phone')}</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">{t('email')}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">{t('gender')}</Label>
                  <Select 
                    value={formData.gender} 
                    onValueChange={(value) => handleInputChange('gender', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t('select_gender')} />
                    </SelectTrigger>
                    <SelectContent>
                      {genders.map(gender => (
                        <SelectItem key={gender} value={gender}>
                          {t(gender)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="dateOfBirth">{t('date_of_birth')}</Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="address">{t('address')}</Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  rows={3}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="membershipType">{t('membership_type')}</Label>
                  <Select 
                    value={formData.membershipType} 
                    onValueChange={(value: any) => handleInputChange('membershipType', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {membershipTypes.map(type => (
                        <SelectItem key={type} value={type}>
                          {t(type)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="loyaltyPoints">{t('loyalty_points')}</Label>
                  <Input
                    id="loyaltyPoints"
                    type="number"
                    value={formData.loyaltyPoints}
                    onChange={(e) => handleInputChange('loyaltyPoints', parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="creditLimit">{t('credit_limit')}</Label>
                  <Input
                    id="creditLimit"
                    type="number"
                    step="0.01"
                    value={formData.creditLimit}
                    onChange={(e) => handleInputChange('creditLimit', parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currentBalance">{t('current_balance')}</Label>
                  <Input
                    id="currentBalance"
                    type="number"
                    step="0.01"
                    value={formData.currentBalance}
                    onChange={(e) => handleInputChange('currentBalance', parseFloat(e.target.value) || 0)}
                  />
                </div>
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
                  {editingCustomer ? t('update') : t('create')}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="customers">{t('customers')}</TabsTrigger>
          <TabsTrigger value="loyalty">{t('loyalty_program')}</TabsTrigger>
        </TabsList>
        
        <TabsContent value="customers">
          <Card>
            <CardHeader>
              <CardTitle>{t('customers_list')}</CardTitle>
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
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => handleSort('name')}
                          className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                        >
                          {t('customer_name')}
                          <CMSortIcon col="name" sortKey={sortKey} sortDir={sortDir} />
                        </button>
                      </TableHead>
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => handleSort('contact')}
                          className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                        >
                          {t('contact')}
                          <CMSortIcon col="contact" sortKey={sortKey} sortDir={sortDir} />
                        </button>
                      </TableHead>
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => handleSort('membershipType')}
                          className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                        >
                          {t('membership_type')}
                          <CMSortIcon col="membershipType" sortKey={sortKey} sortDir={sortDir} />
                        </button>
                      </TableHead>
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => handleSort('loyaltyPoints')}
                          className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                        >
                          {t('loyalty_points')}
                          <CMSortIcon col="loyaltyPoints" sortKey={sortKey} sortDir={sortDir} />
                        </button>
                      </TableHead>
                      <TableHead className="text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('totalSpent')}
                          className="group flex items-center justify-end gap-1 ml-auto hover:text-foreground transition-colors font-semibold"
                        >
                          {t('total_spent')} (Rs.)
                          <CMSortIcon col="totalSpent" sortKey={sortKey} sortDir={sortDir} />
                        </button>
                      </TableHead>
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => handleSort('lastPurchase')}
                          className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                        >
                          {t('last_purchase')}
                          <CMSortIcon col="lastPurchase" sortKey={sortKey} sortDir={sortDir} />
                        </button>
                      </TableHead>
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => handleSort('isActive')}
                          className="group flex items-center gap-1 hover:text-foreground transition-colors font-semibold"
                        >
                          {t('status')}
                          <CMSortIcon col="isActive" sortKey={sortKey} sortDir={sortDir} />
                        </button>
                      </TableHead>
                      <TableHead>{t('actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedCustomers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
                          {t('no_customers')}
                        </TableCell>
                      </TableRow>
                    ) : (
                      sortedCustomers.map((customer) => (
                        <TableRow key={customer.id}>
                          <TableCell className="font-medium">{customer.name}</TableCell>
                          <TableCell>
                            <div>{customer.phone}</div>
                            <div className="text-sm text-muted-foreground">{customer.email}</div>
                          </TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              customer.membershipType === 'platinum' 
                                ? 'bg-purple-100 text-purple-800' 
                                : customer.membershipType === 'gold' 
                                  ? 'bg-yellow-100 text-yellow-800' 
                                  : customer.membershipType === 'silver' 
                                    ? 'bg-gray-100 text-gray-800' 
                                    : 'bg-blue-100 text-blue-800'
                            }`}>
                              {t(customer.membershipType)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Star className="h-4 w-4 text-yellow-500 mr-1" />
                              {customer.loyaltyPoints}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-right">{(customer.totalSpent || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                          <TableCell>
                            {customer.lastPurchaseDate 
                              ? new Date(customer.lastPurchaseDate).toLocaleDateString() 
                              : t('no_purchases')}
                          </TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              customer.isActive 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {customer.isActive ? t('active') : t('inactive')}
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
                                <DropdownMenuItem onClick={() => handleEdit(customer)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  {t('edit')}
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
        
        <TabsContent value="loyalty">
          <Card>
            <CardHeader>
              <CardTitle>{t('loyalty_tiers')}</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('tier_name')}</TableHead>
                    <TableHead>{t('min_spent')} (Rs.)</TableHead>
                    <TableHead>{t('min_purchases')}</TableHead>
                    <TableHead>{t('discount_rate')}</TableHead>
                    <TableHead>{t('points_multiplier')}</TableHead>
                    <TableHead>{t('status')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loyaltyTiers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">
                        {t('no_loyalty_tiers')}
                      </TableCell>
                    </TableRow>
                  ) : (
                    loyaltyTiers.map((tier) => (
                      <TableRow key={tier.id}>
                        <TableCell className="font-medium">{tier.name}</TableCell>
                        <TableCell>{tier.minSpent.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                        <TableCell>{tier.minPurchases}</TableCell>
                        <TableCell>{tier.discountRate}%</TableCell>
                        <TableCell>{tier.pointsMultiplier}x</TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            tier.isActive 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {tier.isActive ? t('active') : t('inactive')}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}