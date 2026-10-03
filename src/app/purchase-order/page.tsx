"use client";

import { useState, useEffect } from 'react';
import { useLanguage } from "@/hooks/use-language";
import { useAppData } from '@/hooks/use-app-data';
import { StockItemsTable } from '@/components/purchase-order/stock-items-table';
import type { Medicine, SaleItem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { PurchaseHeader, type Supplier } from '@/components/purchase-order/purchase-header';
import { PurchaseItemEntry } from '@/components/purchase-order/purchase-item-entry';
import { PurchaseSummary } from '@/components/purchase-order/purchase-summary';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PurchaseOrderPreview } from '@/components/purchase-order/purchase-order-preview';
import { Printer, X, FileText, ShoppingCart, ArrowLeftRight, Scan } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { BarcodeScanner } from '@/components/barcode-scanner/barcode-scanner';

export interface PurchaseOrderItem extends SaleItem {
    costPrice: number;
    gross: number;
}

const initialSuppliers: Supplier[] = [
    { id: 'sup-1', name: 'life pharmacy', pan: '302302891', contact: '21590112' },
    { id: 'sup-2', name: 'himalayan drugs', pan: '401234567', contact: '987654321' },
    { id: 'sup-3', name: 'sun pharma', pan: '509876543', contact: '123456789' },
];


export default function PurchaseOrderPage() {
  const { t } = useLanguage();
  const { inventory, setInventory, addMedicine } = useAppData();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const directId = searchParams.get('id');
  const editParam = searchParams.get('edit');
  const editId = editParam || directId;
  const isDirectPreview = !!directId && !editParam;
  
  const [newStockItems, setNewStockItems] = useState<PurchaseOrderItem[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>(initialSuppliers);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(initialSuppliers.length > 0 ? initialSuppliers[0] : null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [summaryData, setSummaryData] = useState({ subtotal: 0, discount: 0, vat: 13, grandTotal: 0 });
  const [purchaseOrderNumber, setPurchaseOrderNumber] = useState<number>(1);
  const [returnBillFormatted, setReturnBillFormatted] = useState<string>('PR-0001');
  const [refPurchaseBillId, setRefPurchaseBillId] = useState<string | null>(null);
  const [isLoadingRefBill, setIsLoadingRefBill] = useState(false);
  const [savedPurchaseOrder, setSavedPurchaseOrder] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isPurchaseReturn, setIsPurchaseReturn] = useState(false);

  // Dynamic preview numbering for normal Purchase vs Purchase Return
  useEffect(() => {
    if (isEditing) return;
    const fetchNumber = async () => {
      try {
        const url = isPurchaseReturn
          ? '/api/purchase-orders?action=next-po-number&type=return'
          : '/api/purchase-orders?action=next-po-number';
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          if (isPurchaseReturn) {
            setReturnBillFormatted(data.formattedNumber || `PR-${data.poNumber.toString().padStart(4, '0')}`);
          } else {
            setPurchaseOrderNumber(data.poNumber);
          }
        }
      } catch (err) {
        console.error('Error fetching PO number:', err);
      }
    };
    fetchNumber();
  }, [isPurchaseReturn, isEditing]);

  // Handle loading a historical purchase order to return
  const handleLoadPurchaseBill = async (billNo: string) => {
    try {
      setIsLoadingRefBill(true);
      const res = await fetch(`/api/purchase-orders?id=${encodeURIComponent(billNo.trim())}`);
      if (!res.ok) {
        toast({
          title: "Bill Not Found",
          description: `No purchase record found matching "${billNo}".`,
          variant: "destructive"
        });
        return;
      }
      const order = await res.json();
      
      // Load supplier
      const supplier: Supplier = {
        id: order.supplierId || '',
        name: order.supplierName || '',
        pan: order.supplierPan || '',
        contact: order.supplierContact || ''
      };
      setSelectedSupplier(supplier);

      // Load items
      const loadedItems: PurchaseOrderItem[] = (order.items || []).map((it: any) => ({
        medicineId: it.medicineId,
        quantity: it.quantity,
        costPrice: parseFloat(it.costPrice) || 0,
        price: parseFloat(it.price) || 0,
        gross: parseFloat(it.gross) || 0,
        batchNumber: it.batchNumber,
        expiryDate: it.expiryDate
      }));
      setNewStockItems(loadedItems);

      // Set summary
      setSummaryData({
        subtotal: parseFloat(order.subtotal) || 0,
        discount: parseFloat(order.discount) || 0,
        vat: parseFloat(order.vat) || 0,
        grandTotal: parseFloat(order.total) || 0
      });

      setRefPurchaseBillId(order.id);
      toast({
        title: "Bill Loaded",
        description: `Loaded ${loadedItems.length} items from Purchase Bill ${order.id} (${order.supplierName}).`
      });
    } catch (err) {
      console.error('Error loading purchase bill:', err);
      toast({
        title: "Error",
        description: "Failed to load purchase bill details.",
        variant: "destructive"
      });
    } finally {
      setIsLoadingRefBill(false);
    }
  };

  const handleResetReturnBill = () => {
    setRefPurchaseBillId(null);
    setNewStockItems([]);
  };

  // Get the next purchase order number when component mounts or load existing order for editing
  useEffect(() => {
    const initializeForm = async () => {
      if (editId) {
        // Load existing purchase order for editing
        try {
          const response = await fetch(`/api/purchase-orders?id=${editId}`);
          if (response.ok) {
            const order = await response.json();
            // Set form data with existing order data
            const loadedItems: PurchaseOrderItem[] = (order.items || []).map((it: any) => ({
              medicineId: it.medicineId,
              quantity: parseFloat(String(it.quantity)) || 0,
              costPrice: parseFloat(String(it.costPrice)) || 0,
              price: parseFloat(String(it.price)) || 0,
              gross: parseFloat(String(it.gross)) || 0,
              batchNumber: it.batchNumber,
              expiryDate: it.expiryDate
            }));
            setNewStockItems(loadedItems);
            setSummaryData({
              subtotal: parseFloat(String(order.subtotal)) || 0,
              discount: parseFloat(String(order.discount)) || 0,
              vat: parseFloat(String(order.vat)) || 0,
              grandTotal: parseFloat(String(order.total ?? order.grandTotal)) || 0
            });
            
            // Find and select the supplier
            const supplier: Supplier = {
              id: order.supplierId || '',
              name: order.supplierName || '',
              pan: order.supplierPan || '',
              contact: order.supplierContact || ''
            };
            
            setSelectedSupplier(supplier);
            setPurchaseOrderNumber(parseInt(order.id.split('-')[1]) || 1);
            setIsEditing(true);
            setSavedPurchaseOrder({
              id: order.id,
              supplier,
              items: loadedItems,
              total: parseFloat(String(order.total)) || 0
            });
            if (isDirectPreview) {
              setIsPreviewOpen(true);
            }
          } else {
            console.error('Failed to fetch purchase order for editing');
          }
        } catch (error) {
          console.error('Error fetching purchase order for editing:', error);
        }
      }
    };
    
    initializeForm();
  }, [editId]);

  const handleAddSupplier = (newSupplierData: { name: string; pan: string; contactNo: string; }) => {
    const supplierWithId: Supplier = {
      id: `sup-${Date.now()}`,
      name: newSupplierData.name,
      pan: newSupplierData.pan,
      contact: newSupplierData.contactNo,
    };
    setSuppliers(prev => [...prev, supplierWithId]);
    setSelectedSupplier(supplierWithId);
    toast({
        title: "Supplier Added",
        description: `${newSupplierData.name} has been added to the suppliers list.`
    });
  };

  const handleAddItem = (item: Omit<PurchaseOrderItem, 'medicineId'>, medicine: Medicine) => {
    const newItem: PurchaseOrderItem = {
      ...item,
      medicineId: medicine.id,
    };
    
    setNewStockItems(prev => {
        const existingItemIndex = prev.findIndex(i => i.medicineId === newItem.medicineId);
        if (existingItemIndex > -1) {
            const updatedItems = [...prev];
            const existingItem = updatedItems[existingItemIndex];
            updatedItems[existingItemIndex] = {
                ...existingItem,
                quantity: existingItem.quantity + newItem.quantity,
                gross: (existingItem.quantity + newItem.quantity) * existingItem.costPrice,
            };
            return updatedItems;
        }
        return [...prev, newItem];
    });
  };

  const handleDeleteItem = (medicineId: string) => {
    setNewStockItems(prev => prev.filter(item => item.medicineId !== medicineId));
  };
  
  const handleSaveAll = async (data: { subtotal: number, discount: number, vat: number, grandTotal: number }) => {
    try {
      // Prepare the purchase order data
      let purchaseOrderData: any = {
        date: new Date().toISOString(),
        supplierId: selectedSupplier?.id || '',
        supplierName: selectedSupplier?.name || '',
        supplierPan: selectedSupplier?.pan || '',
        supplierContact: selectedSupplier?.contact || '',
        subtotal: data.subtotal,
        discount: data.discount,
        vat: data.vat,
        total: data.grandTotal,
        items: newStockItems,
        isPurchaseReturn: isPurchaseReturn,
        referenceId: isPurchaseReturn ? (refPurchaseBillId || undefined) : undefined,
      };

      let response;
      
      if (isEditing && editId) {
        // Update existing purchase order
        purchaseOrderData.id = editId;
        response = await fetch(`/api/purchase-orders`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(purchaseOrderData),
        });
      } else {
        // Create new purchase order
        response = await fetch('/api/purchase-orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(purchaseOrderData),
        });
      }

      if (!response.ok) {
        throw new Error(`Failed to ${isEditing ? 'update' : 'save'} purchase order`);
      }

      const savedOrder = await response.json();
      console.log('Purchase order saved:', savedOrder);
      
      // Store the saved purchase order for preview
      setSavedPurchaseOrder({
        ...savedOrder,
        items: newStockItems,
        supplier: selectedSupplier
      });

      // Update the main inventory state
      setInventory(prevInventory => {
        const updatedInventory = [...prevInventory];
        newStockItems.forEach(newItem => {
          const inventoryIndex = updatedInventory.findIndex(invItem => invItem.id === newItem.medicineId);
          if (inventoryIndex > -1) {
            if (isPurchaseReturn) {
              updatedInventory[inventoryIndex].stock = Math.max(0, updatedInventory[inventoryIndex].stock - newItem.quantity);
            } else {
              updatedInventory[inventoryIndex].stock += newItem.quantity;
              updatedInventory[inventoryIndex].price = newItem.price; // Update selling price
            }
          }
        });
        return updatedInventory;
      });

      // Show success message
      toast({
        title: isEditing ? "Purchase Order Updated" : t('stock_saved_title'),
        description: isEditing ? "Purchase order has been successfully updated." : t('stock_saved_description')
      });
      
      // Automatically open the preview after saving
      setSummaryData(data);
      setIsPreviewOpen(true);
      
      // Reset the form for a new purchase order if we were editing
      if (isEditing) {
        setIsEditing(false);
      } else {
        setNewStockItems([]);
        if (isPurchaseReturn) {
          setRefPurchaseBillId(null);
          const nextRes = await fetch('/api/purchase-orders?action=next-po-number&type=return');
          if (nextRes.ok) {
            const nextData = await nextRes.json();
            setReturnBillFormatted(nextData.formattedNumber || `PR-${nextData.poNumber.toString().padStart(4, '0')}`);
          }
        } else {
          // Get the next purchase order number for the new form
          const nextResponse = await fetch('/api/purchase-orders?action=next-po-number');
          if (nextResponse.ok) {
            const nextData = await nextResponse.json();
            setPurchaseOrderNumber(nextData.poNumber);
          }
        }
      }
    } catch (error) {
      console.error(`Error ${isEditing ? 'updating' : 'saving'} purchase order:`, error);
      toast({
        title: "Error",
        description: `Failed to ${isEditing ? 'update' : 'save'} purchase order. Please try again.`,
        variant: "destructive"
      });
    }
  };

  const subtotal = newStockItems.reduce((acc, item) => acc + item.gross, 0);

  const handlePrint = () => {
    window.print();
  };

  const handleBarcodeScan = (data: string) => {
    // Find medicine by item code or barcode
    const medicine = inventory.find(
      item => item.itemCode === data || item.id === data || item.batch === data
    );
    
    if (medicine) {
      // Add to cart
      const newItem: PurchaseOrderItem = {
        medicineId: medicine.id,
        quantity: 1,
        costPrice: medicine.costPrice || 0,
        price: medicine.price,
        gross: medicine.costPrice || 0
      };
      setNewStockItems([...newStockItems, newItem]);
      toast({
        title: 'Item Added',
        description: `${medicine.name} added to purchase order`
      });
    } else {
      toast({
        title: 'Item Not Found',
        description: `No item found with code: ${data}`,
        variant: 'destructive'
      });
    }
  };

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">{t('purchase_order_page_title')}</h2>
        <div className="flex gap-2">
          <p className="text-sm text-muted-foreground">{t('purchase_entry_form')}</p>
          <BarcodeScanner onScan={handleBarcodeScan}>
            <Button variant="outline" size="sm">
              <Scan className="h-4 w-4 mr-2" />
              Scan Item
            </Button>
          </BarcodeScanner>
        </div>
      </div>
      
      <PurchaseHeader 
        suppliers={suppliers}
        selectedSupplier={selectedSupplier}
        onSupplierChange={setSelectedSupplier}
        onAddSupplier={handleAddSupplier}
        invoiceNumber={isPurchaseReturn ? returnBillFormatted : purchaseOrderNumber.toString().padStart(3, '0')}
        isPurchaseReturn={isPurchaseReturn}
        onPurchaseReturnChange={setIsPurchaseReturn}
        refBillNumber={refPurchaseBillId || undefined}
        onLoadBillNumber={handleLoadPurchaseBill}
        isLoadingBill={isLoadingRefBill}
        onResetReturnBill={handleResetReturnBill}
      />
      <PurchaseItemEntry onAddItem={handleAddItem} addMedicine={addMedicine}/>

      <StockItemsTable items={newStockItems} onDeleteItem={handleDeleteItem} />

      <div className="mt-4">
        <PurchaseSummary 
          subtotal={subtotal}
          onSave={handleSaveAll}
          onCancel={() => setNewStockItems([])}
          onPreview={(data) => {
            setSummaryData(data);
            setIsPreviewOpen(true);
          }}
        />
      </div>

      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-4xl w-[96vw] max-h-[92vh] flex flex-col p-0 overflow-hidden bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl">
          {/* Print Style Injection */}
          <style dangerouslySetInnerHTML={{ __html: `
            @media print {
              body * {
                visibility: hidden !important;
              }
              #printable-po, #printable-po * {
                visibility: visible !important;
              }
              #printable-po {
                position: fixed !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                height: auto !important;
                margin: 0 !important;
                padding: 24px !important;
                background: white !important;
                color: black !important;
                box-shadow: none !important;
                border: none !important;
                z-index: 999999 !important;
              }
              .no-print {
                display: none !important;
              }
            }
          `}} />

          {/* Sticky Modal Action Header */}
          <div className="flex items-center justify-between px-6 py-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Purchase Order Preview
                  </DialogTitle>
                  <Badge variant="outline" className={`font-mono text-xs ${isPurchaseReturn ? 'border-amber-400 text-amber-700 bg-amber-50' : 'border-blue-400 text-blue-700 bg-blue-50'}`}>
                    {isPurchaseReturn ? <ArrowLeftRight className="h-3 w-3 mr-1" /> : <ShoppingCart className="h-3 w-3 mr-1" />}
                    {savedPurchaseOrder?.id || (isPurchaseReturn ? returnBillFormatted : `PO-${purchaseOrderNumber.toString().padStart(3, '0')}`)}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">Official verified purchase order item list & financial breakdown</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="h-8 text-xs font-semibold gap-1.5 border-slate-200 hover:bg-slate-100"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Bill</span>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsPreviewOpen(false)}
                className="h-8 w-8 rounded-full text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Scrollable Preview Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100 dark:bg-slate-900/50">
            <PurchaseOrderPreview 
              items={savedPurchaseOrder?.items || newStockItems}
              summary={summaryData}
              supplier={savedPurchaseOrder?.supplier || selectedSupplier}
              poNumber={savedPurchaseOrder?.id || (isPurchaseReturn ? returnBillFormatted : purchaseOrderNumber)}
              isPurchaseReturn={isPurchaseReturn}
            />
          </div>

          {/* Sticky Modal Footer */}
          <div className="flex items-center justify-between px-6 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shrink-0">
            <span className="text-xs text-slate-500 font-mono">
              Total {(savedPurchaseOrder?.items || newStockItems).length} line items
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsPreviewOpen(false)}>
                Back to Edit
              </Button>
              <Button size="sm" onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5">
                <Printer className="h-4 w-4" />
                Print Voucher
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}