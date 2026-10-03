'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Search, 
  Plus, 
  Minus, 
  ShoppingCart,
  QrCode,
  Package
} from 'lucide-react';
import { useLanguage } from '@/hooks/use-language';
import { useToast } from '@/hooks/use-toast';

interface Medicine {
  id: string;
  name: string;
  price: number;
  stock: number;
  unit: string;
}

interface CartItem {
  medicine: Medicine;
  quantity: number;
}

export default function MobileSalesPage() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [customerInfo, setCustomerInfo] = useState('');

  // Mock data for demonstration
  useEffect(() => {
    setMedicines([
      { id: '1', name: 'Paracetamol 500mg', price: 5.5, stock: 100, unit: 'tablet' },
      { id: '2', name: 'Amoxicillin 250mg', price: 12.0, stock: 50, unit: 'capsule' },
      { id: '3', name: 'Cough Syrup', price: 8.75, stock: 30, unit: 'bottle' },
      { id: '4', name: 'Bandage Roll', price: 3.25, stock: 200, unit: 'piece' },
      { id: '5', name: 'Vitamin C', price: 15.0, stock: 75, unit: 'tablet' },
    ]);
  }, []);

  const filteredMedicines = medicines.filter(medicine => 
    medicine.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const addToCart = (medicine: Medicine) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.medicine.id === medicine.id);
      if (existingItem) {
        return prevCart.map(item => 
          item.medicine.id === medicine.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      } else {
        return [...prevCart, { medicine, quantity: 1 }];
      }
    });
    
    toast({
      title: t('item_added_title'),
      description: t('item_added_desc', { itemName: medicine.name }),
    });
  };

  const updateQuantity = (medicineId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(medicineId);
      return;
    }
    
    setCart(prevCart => 
      prevCart.map(item => 
        item.medicine.id === medicineId 
          ? { ...item, quantity: newQuantity } 
          : item
      )
    );
  };

  const removeFromCart = (medicineId: string) => {
    setCart(prevCart => prevCart.filter(item => item.medicine.id !== medicineId));
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.medicine.price * item.quantity), 0);
  const tax = subtotal * 0.13; // 13% tax
  const total = subtotal + tax;

  const handleCheckout = () => {
    if (cart.length === 0) {
      toast({
        title: t('empty_cart_error_title'),
        description: t('empty_cart_error_desc'),
        variant: 'destructive',
      });
      return;
    }
    
    // Here you would implement the actual checkout logic
    toast({
      title: t('sale_complete'),
      description: t('sale_complete_success'),
    });
    
    // Clear cart after successful checkout
    setCart([]);
    setCustomerInfo('');
  };

  return (
    <div className="space-y-4 pb-20">
      <div className="text-center py-4">
        <h1 className="text-2xl font-bold">{t('sales_page_title')}</h1>
      </div>
      
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder={t('search_medicine')}
          className="pl-10"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <Button 
          variant="ghost" 
          size="icon" 
          className="absolute right-2 top-1/2 transform -translate-y-1/2"
          onClick={() => console.log('Scan QR code')}
        >
          <QrCode className="h-4 w-4" />
        </Button>
      </div>
      
      {/* Medicine List */}
      <div className="space-y-2">
        {filteredMedicines.map(medicine => (
          <Card key={medicine.id} className="cursor-pointer" onClick={() => addToCart(medicine)}>
            <CardContent className="p-3">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-medium">{medicine.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {t('stock')}: {medicine.stock} {medicine.unit}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium">Rs. {medicine.price.toFixed(2)}</p>
                  <Button size="sm" variant="ghost" onClick={(e) => {
                    e.stopPropagation();
                    addToCart(medicine);
                  }}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      {/* Cart */}
      {cart.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>{t('items_in_cart')}</span>
              <span className="text-lg">Rs. {total.toFixed(2)}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {cart.map(item => (
              <div key={item.medicine.id} className="flex items-center justify-between">
                <div className="flex-1">
                  <h4 className="font-medium">{item.medicine.name}</h4>
                  <p className="text-sm text-muted-foreground">
                    Rs. {item.medicine.price.toFixed(2)} × {item.quantity}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <Button 
                    size="icon" 
                    variant="outline" 
                    className="h-8 w-8"
                    onClick={() => updateQuantity(item.medicine.id, item.quantity - 1)}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-8 text-center">{item.quantity}</span>
                  <Button 
                    size="icon" 
                    variant="outline" 
                    className="h-8 w-8"
                    onClick={() => updateQuantity(item.medicine.id, item.quantity + 1)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            
            {/* Customer Info */}
            <div className="pt-2">
              <Label htmlFor="customerInfo">{t('customer_info')}</Label>
              <Input
                id="customerInfo"
                placeholder={t('customer_info_placeholder')}
                value={customerInfo}
                onChange={(e) => setCustomerInfo(e.target.value)}
              />
            </div>
            
            {/* Summary */}
            <div className="space-y-1 pt-2">
              <div className="flex justify-between">
                <span>{t('subtotal')}:</span>
                <span>Rs. {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>{t('tax_amount')}:</span>
                <span>Rs. {tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg pt-1 border-t">
                <span>{t('grand_total')}:</span>
                <span>Rs. {total.toFixed(2)}</span>
              </div>
            </div>
            
            {/* Checkout Button */}
            <Button className="w-full mt-4" onClick={handleCheckout}>
              <ShoppingCart className="mr-2 h-4 w-4" />
              {t('complete_sale')}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}