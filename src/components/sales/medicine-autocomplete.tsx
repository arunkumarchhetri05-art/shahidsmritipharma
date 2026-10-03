"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useLanguage } from '@/hooks/use-language';
import { useAppData } from '@/hooks/use-app-data';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Medicine } from '@/lib/types';
import { Plus, X, PackagePlus, Check } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { AddItemModal } from '@/components/purchase-order/add-item-modal';

interface MedicineAutocompleteProps {
  onAdd: (medicine: Medicine, quantity: number, price: number) => void;
  addMedicine?: (medicine: Medicine) => void;
}

export function MedicineAutocomplete({ onAdd, addMedicine }: MedicineAutocompleteProps) {
  const { t, language } = useLanguage();
  const { inventory, companyInfo } = useAppData();
  
  const [query, setQuery] = useState('');
  const [quantity, setQuantity] = useState<number | string>(1);
  const [price, setPrice] = useState<number | string>(0);
  const [selected, setSelected] = useState<Medicine | null>(null);
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Input refs for keyboard navigation
  const searchInputRef = useRef<HTMLInputElement>(null);
  const qtyInputRef = useRef<HTMLInputElement>(null);
  const rateInputRef = useRef<HTMLInputElement>(null);
  const highlightedItemRef = useRef<HTMLDivElement>(null);

  const filteredMedicines = useMemo(() => {
    const lowerCaseQuery = query.toLowerCase().trim();
    if (!lowerCaseQuery) {
      // Show first 20 items when field is focused but no query typed yet
      return inventory.slice(0, 20);
    }
    return inventory.filter(
      med => (med.name && med.name.toLowerCase().includes(lowerCaseQuery)) ||
             (med.itemCode && med.itemCode.toLowerCase().includes(lowerCaseQuery)) ||
             (med.category && med.category.toLowerCase().includes(lowerCaseQuery)) ||
             (med.nepaliName && med.nepaliName.includes(lowerCaseQuery)) ||
             (med.batch && med.batch.toLowerCase().includes(lowerCaseQuery))
    ).slice(0, 25);
  }, [query, inventory]);

  // Reset highlight index when query or filtered list changes
  useEffect(() => {
    setHighlightIndex(0);
  }, [query, filteredMedicines.length]);

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightedItemRef.current) {
      highlightedItemRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [highlightIndex]);

  const handleSelect = (medicine: Medicine) => {
    setSelected(medicine);
    setQuery((language === 'np' && medicine.nepaliName) ? medicine.nepaliName : medicine.name);
    setPrice(parseFloat(String(medicine.price)) || 0);
    setQuantity(1);
    setOpen(false);

    // Auto-focus Quantity input with content selected for fast editing
    setTimeout(() => {
      if (qtyInputRef.current) {
        qtyInputRef.current.focus();
        qtyInputRef.current.select();
      }
    }, 60);
  };

  const handleAdd = () => {
    const numQty = parseFloat(String(quantity)) || 0;
    const numPrice = parseFloat(String(price)) || 0;
    
    if (selected && numQty > 0) {
      onAdd(selected, numQty, numPrice);
      
      // Reset form
      setSelected(null);
      setQuery('');
      setQuantity(1);
      setPrice(0);
      setOpen(false);
      
      // Return focus to search input for rapid entry of the next item
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 60);
    }
  };

  const handleClearSelection = () => {
    setSelected(null);
    setQuery('');
    setQuantity(1);
    setPrice(0);
    setOpen(false);
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);
  };

  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    setSelected(null);
    if (!open) {
      setOpen(true);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      }
      setHighlightIndex(prev => (prev < filteredMedicines.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      }
      setHighlightIndex(prev => (prev > 0 ? prev - 1 : filteredMedicines.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (open && filteredMedicines.length > 0) {
        const itemToSelect = filteredMedicines[highlightIndex] || filteredMedicines[0];
        if (itemToSelect) {
          handleSelect(itemToSelect);
        }
      } else if (selected) {
        qtyInputRef.current?.focus();
        qtyInputRef.current?.select();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    }
  };

  const handleQtyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (rateInputRef.current) {
        rateInputRef.current.focus();
        rateInputRef.current.select();
      }
    }
  };

  const handleRateKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  const handleItemCreated = (newMed: Medicine) => {
    if (addMedicine) {
      addMedicine(newMed);
    }
    handleSelect(newMed);
    setIsModalOpen(false);
  };

  const numQty = parseFloat(String(quantity)) || 0;
  const numPrice = parseFloat(String(price)) || 0;
  const gross = numQty * numPrice;

  return (
    <>
      <Card className="shadow-sm border-slate-200">
        <CardHeader className="py-2.5 px-4 bg-slate-50/70 border-b border-slate-100 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <PackagePlus className="h-4 w-4 text-emerald-600" />
            <CardTitle className="text-sm font-semibold tracking-wide uppercase text-slate-800">
              {t('sales_entry') || 'Sales Item Entry'}
            </CardTitle>
          </div>
          {selected ? (
            <Badge variant="outline" className="text-xs font-medium border-emerald-300 text-emerald-700 bg-emerald-50/80 flex items-center gap-1.5 py-0.5 px-2.5">
              <Check className="h-3 w-3" />
              Ready: <span className="font-bold">{selected.name}</span>
              <span className="text-[11px] text-muted-foreground ml-1">
                ({selected.stock} {selected.unit || 'Units'} in stock)
              </span>
            </Badge>
          ) : (
            <span className="text-[11px] text-muted-foreground hidden sm:inline-block">
              Type to search • Use <kbd className="px-1 py-0.5 bg-slate-200 text-slate-700 rounded text-[10px] font-mono">↑</kbd> <kbd className="px-1 py-0.5 bg-slate-200 text-slate-700 rounded text-[10px] font-mono">↓</kbd> & <kbd className="px-1 py-0.5 bg-slate-200 text-slate-700 rounded text-[10px] font-mono">Enter</kbd> to select
            </span>
          )}
        </CardHeader>
        
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {/* Item Search Field with Popover and Add Item Button */}
            <div className="md:col-span-3 space-y-1.5">
              <Label htmlFor="medicine-search" className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                <span>{t('items') || t('item_name') || 'Item Search'}</span>
                {query && (
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="text-[10px] text-slate-400 hover:text-slate-600 flex items-center gap-0.5"
                  >
                    <X className="h-3 w-3" /> Clear
                  </button>
                )}
              </Label>
              
              <div className="flex gap-1.5">
                <Popover open={open} onOpenChange={setOpen}>
                  <PopoverTrigger asChild>
                    <div className="relative flex-1">
                      <Input
                        id="medicine-search"
                        ref={searchInputRef}
                        type="text"
                        placeholder="Search item name, code, brand or type..."
                        value={query}
                        onChange={handleSearchInputChange}
                        onKeyDown={handleSearchKeyDown}
                        onFocus={() => setOpen(true)}
                        autoComplete="off"
                        className="h-9 text-xs pr-7 border-slate-300 focus-visible:ring-emerald-500"
                      />
                      {query && (
                        <button
                          type="button"
                          onClick={handleClearSelection}
                          className="absolute right-2 top-2.5 text-slate-400 hover:text-slate-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </PopoverTrigger>
                  
                  <PopoverContent 
                    className="w-[var(--radix-popover-trigger-width)] min-w-[340px] p-0 shadow-lg border-slate-200" 
                    align="start"
                    onOpenAutoFocus={(e) => e.preventDefault()}
                  >
                    <ScrollArea className="h-auto max-h-64">
                      {filteredMedicines.length === 0 ? (
                        <div className="p-4 text-xs text-center text-muted-foreground">
                          {inventory.length === 0 ? (
                            "No items in inventory. Click + to add one."
                          ) : query ? (
                            <div>
                              <p className="font-medium text-slate-600">No matching item found</p>
                              <p className="text-[11px] text-slate-400 mt-1">Click the + button to add a new item to master</p>
                            </div>
                          ) : (
                            "Start typing to search items..."
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="px-3 py-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase border-b bg-slate-50 flex justify-between items-center">
                            <span>{query ? `Matching Items (${filteredMedicines.length})` : 'All Inventory Items'}</span>
                            <span className="text-[9px] lowercase font-normal text-slate-400">↑↓ to navigate, enter to select</span>
                          </div>
                          
                          {filteredMedicines.map((med, idx) => {
                            const isHighlighted = idx === highlightIndex;
                            const isOutOfStock = med.stock <= 0;
                            
                            return (
                              <div
                                key={med.id}
                                ref={isHighlighted ? highlightedItemRef : null}
                                onClick={() => handleSelect(med)}
                                onMouseEnter={() => setHighlightIndex(idx)}
                                className={`p-2.5 cursor-pointer border-b border-slate-100 last:border-0 transition-colors ${
                                  isHighlighted 
                                    ? 'bg-emerald-50/90 text-emerald-900 border-l-4 border-l-emerald-600' 
                                    : 'hover:bg-slate-50'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <p className="font-semibold text-xs text-slate-800 flex items-center gap-1.5">
                                    {language === 'np' && med.nepaliName ? med.nepaliName : med.name}
                                    {med.category && (
                                      <span className="text-[10px] font-normal text-muted-foreground bg-slate-100 px-1.5 py-0.2 rounded">
                                        {med.category}
                                      </span>
                                    )}
                                  </p>
                                  {med.itemCode && (
                                    <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">
                                      {med.itemCode}
                                    </span>
                                  )}
                                </div>
                                
                                <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-1">
                                  <span>
                                    Stock: {' '}
                                    <span className={`font-semibold ${isOutOfStock ? 'text-red-600' : 'text-emerald-700'}`}>
                                      {med.stock} {med.unit || 'Units'}
                                    </span>
                                  </span>
                                  <span className="font-medium text-slate-700">
                                    {companyInfo?.currency || 'Rs'} {(parseFloat(String(med.price)) || 0).toFixed(2)}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </>
                      )}
                    </ScrollArea>
                  </PopoverContent>
                </Popover>

                {/* Add Item Button to match Purchase Entry Form */}
                <Button 
                  type="button" 
                  variant="outline" 
                  size="icon" 
                  onClick={() => setIsModalOpen(true)}
                  title="Add New Item to Master (AddItemModal)"
                  className="h-9 w-9 shrink-0 border-slate-300 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-400"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Product Description / Item Code */}
            <div className="md:col-span-2 space-y-1.5">
              <Label htmlFor="item-desc" className="text-xs font-semibold text-slate-700">
                {t('product_description') || 'Item Code'}
              </Label>
              <Input
                id="item-desc"
                value={selected?.itemCode || (selected ? `ITEM-${selected.id.slice(0, 6)}` : '')}
                placeholder="Product Code"
                readOnly
                disabled
                className="h-9 text-xs bg-slate-50 font-mono text-slate-600"
              />
            </div>

            {/* Unit */}
            <div className="md:col-span-1 space-y-1.5">
              <Label htmlFor="unit-input" className="text-xs font-semibold text-slate-700">
                {t('unit') || 'Unit'}
              </Label>
              <Input
                id="unit-input"
                value={selected?.unit || ''}
                placeholder={t('unit') || 'Unit'}
                readOnly
                disabled
                className="h-9 text-xs text-center bg-slate-50 capitalize"
              />
            </div>

            {/* Quantity with Enter key navigation */}
            <div className="md:col-span-1 space-y-1.5">
              <Label htmlFor="qty-input" className="text-xs font-semibold text-slate-700">
                {t('qty') || 'Qty'}
              </Label>
              <Input
                id="qty-input"
                ref={qtyInputRef}
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                onKeyDown={handleQtyKeyDown}
                className="h-9 text-xs text-center font-mono font-bold focus-visible:ring-emerald-500"
              />
            </div>

            {/* Rate / Unit Price with Enter key navigation */}
            <div className="md:col-span-2 space-y-1.5">
              <Label htmlFor="rate-input" className="text-xs font-semibold text-slate-700">
                {t('rate') || 'Rate'} ({companyInfo?.currency || 'Rs'})
              </Label>
              <Input
                id="rate-input"
                ref={rateInputRef}
                type="number"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                onKeyDown={handleRateKeyDown}
                className="h-9 text-xs text-right font-mono focus-visible:ring-emerald-500"
              />
            </div>

            {/* Gross Total */}
            <div className="md:col-span-1 space-y-1.5">
              <Label htmlFor="gross-input" className="text-xs font-semibold text-slate-700">
                {t('gross') || 'Gross'}
              </Label>
              <Input
                id="gross-input"
                value={gross.toFixed(2)}
                readOnly
                disabled
                className="h-9 text-xs text-right font-mono bg-slate-50 font-semibold text-slate-800"
              />
            </div>

            {/* Add Button */}
            <div className="md:col-span-2 space-y-1.5">
              <Label className="text-xs font-semibold invisible select-none hidden md:block">Add</Label>
              <Button
                type="button"
                onClick={handleAdd}
                disabled={!selected || numQty <= 0}
                className="w-full h-9 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:border-slate-200 text-white text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-1.5 px-2 whitespace-nowrap"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>{t('add_to_list') || 'Add To List'}</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add Item Modal to quickly create new items from Sales just like Purchase Entry */}
      <AddItemModal
        isOpen={isModalOpen}
        onOpenChange={setIsModalOpen}
        onAddItem={handleItemCreated}
      />
    </>
  );
}
