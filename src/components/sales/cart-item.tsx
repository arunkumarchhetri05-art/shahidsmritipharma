"use client";

import { useState, useEffect } from "react";
import { useLanguage } from "@/hooks/use-language";
import { useAppData } from "@/hooks/use-app-data";
import { format } from "date-fns";
import { TableCell, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Medicine, SaleItem } from "@/lib/types";
import { Minus, Plus, Trash2, Edit2, Check, X, Tag } from "lucide-react";

interface CartItemProps {
    index: number;
    item: SaleItem;
    medicine: Medicine;
    onUpdateQuantity: (medicineId: string, quantity: number) => void;
    onUpdateItem?: (medicineId: string, updates: { quantity: number; price: number; discount: number }) => void;
    onRemoveItem: (medicineId: string) => void;
}

export function CartItem({ 
    index, 
    item, 
    medicine, 
    onUpdateQuantity, 
    onUpdateItem,
    onRemoveItem 
}: CartItemProps) {
    const { language, t } = useLanguage();
    const { companyInfo } = useAppData();
    const curr = companyInfo?.currency || 'Rs';
    
    // Inline edit state
    const [isEditing, setIsEditing] = useState(false);
    const [editQty, setEditQty] = useState<number>(Number(item.quantity) || 1);
    const [editPrice, setEditPrice] = useState<number>(parseFloat(String(item.price ?? 0)) || 0);
    const [editDiscount, setEditDiscount] = useState<number>(parseFloat(String(item.discount ?? 0)) || 0);

    // Synchronize edit inputs when item changes externally
    useEffect(() => {
        setEditQty(item.quantity);
        setEditPrice(item.price);
        setEditDiscount(item.discount || 0);
    }, [item.quantity, item.price, item.discount]);

    const quantity = item.quantity;
    const price    = parseFloat(String(item.price   ?? 0)) || 0;
    const discount = parseFloat(String(item.discount ?? 0)) || 0;
    const netAmount = Math.max(0, (quantity * price) - discount);

    const onIncrease = () => {
        onUpdateQuantity(item.medicineId, quantity + 1);
    };

    const onDecrease = () => {
        onUpdateQuantity(item.medicineId, Math.max(1, quantity - 1));
    };

    const handleStartEdit = () => {
        setEditQty(quantity);
        setEditPrice(price);
        setEditDiscount(discount);
        setIsEditing(true);
    };

    const handleCancelEdit = () => {
        setEditQty(quantity);
        setEditPrice(price);
        setEditDiscount(discount);
        setIsEditing(false);
    };

    const handleSaveEdit = () => {
        const validQty = Math.max(1, Number(editQty) || 1);
        const validPrice = Math.max(0, Number(editPrice) || 0);
        const validDiscount = Math.max(0, Number(editDiscount) || 0);

        if (onUpdateItem) {
            onUpdateItem(item.medicineId, {
                quantity: validQty,
                price: validPrice,
                discount: validDiscount
            });
        } else {
            onUpdateQuantity(item.medicineId, validQty);
        }
        setIsEditing(false);
    };

    return (
        <TableRow className={isEditing ? "bg-amber-50/50 transition-colors" : "hover:bg-slate-50/70"}>
            {/* S.N. */}
            <TableCell className="w-[50px] font-mono text-center text-xs text-muted-foreground font-semibold">
                {index + 1}
            </TableCell>

            {/* Item Details */}
            <TableCell className="min-w-[220px]">
                <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800 text-xs sm:text-sm">
                        {language === 'np' && medicine.nepaliName ? medicine.nepaliName : medicine.name}
                    </span>
                    {medicine.itemCode && (
                        <Badge variant="outline" className="px-1.5 py-0 text-[10px] font-mono border-slate-300 bg-slate-100 text-slate-700">
                            {medicine.itemCode}
                        </Badge>
                    )}
                </div>
                <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                    {medicine.category && <span className="font-medium text-slate-600">{medicine.category}</span>}
                    {medicine.batch && <span>Batch: <span className="font-mono">{medicine.batch}</span></span>}
                    {medicine.expiryDate && <span>Exp: {format(new Date(medicine.expiryDate), 'MMM yyyy')}</span>}
                    <span className="text-emerald-700 font-medium">Stock: {medicine.stock} {medicine.unit || 'Units'}</span>
                </div>
            </TableCell>

            {/* Unit */}
            <TableCell className="w-[80px] text-center text-xs font-medium text-slate-600">
                <Badge variant="secondary" className="text-[11px] px-2 py-0.5 bg-slate-100 text-slate-700">
                    {medicine.unit || 'Pcs'}
                </Badge>
            </TableCell>

            {/* Qty Column */}
            <TableCell className="w-[140px] text-center">
                {isEditing ? (
                    <Input
                        type="number"
                        min="1"
                        value={editQty}
                        onChange={(e) => setEditQty(Math.max(1, parseInt(e.target.value) || 1))}
                        className="h-8 w-20 text-center font-mono font-bold mx-auto border-amber-300 focus-visible:ring-amber-400"
                        autoFocus
                    />
                ) : (
                    <div className="flex items-center justify-center gap-1.5">
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7 rounded border-slate-200 hover:bg-slate-100 text-slate-700"
                            onClick={onDecrease}
                            disabled={quantity <= 1}
                            title="Decrease quantity"
                        >
                            <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-9 text-center font-mono font-bold text-xs sm:text-sm text-slate-800">
                            {quantity}
                        </span>
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7 rounded border-slate-200 hover:bg-slate-100 text-slate-700"
                            onClick={onIncrease}
                            disabled={quantity >= medicine.stock}
                            title="Increase quantity"
                        >
                            <Plus className="h-3 w-3" />
                        </Button>
                    </div>
                )}
            </TableCell>

            {/* Unit Price / Rate */}
            <TableCell className="w-[110px] text-right font-mono text-xs sm:text-sm">
                {isEditing ? (
                    <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={editPrice}
                        onChange={(e) => setEditPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="h-8 w-24 text-right font-mono font-semibold ml-auto border-amber-300 focus-visible:ring-amber-400 text-xs"
                    />
                ) : (
                    <span className="text-slate-700">
                        {price.toFixed(2)}
                    </span>
                )}
            </TableCell>

            {/* Discount */}
            <TableCell className="w-[100px] text-right font-mono text-xs">
                {isEditing ? (
                    <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={editDiscount}
                        onChange={(e) => setEditDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="h-8 w-20 text-right font-mono font-semibold ml-auto border-amber-300 focus-visible:ring-amber-400 text-xs text-rose-600"
                        placeholder="0.00"
                    />
                ) : (
                    discount > 0 ? (
                        <span className="text-rose-600 font-semibold">-{discount.toFixed(2)}</span>
                    ) : (
                        <span className="text-muted-foreground">-</span>
                    )
                )}
            </TableCell>

            {/* Tax */}
            <TableCell className="w-[80px] text-center">
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-300 bg-emerald-50 text-emerald-800 font-medium">
                    0% Tax
                </Badge>
            </TableCell>

            {/* Net Amount */}
            <TableCell className="w-[120px] text-right font-mono font-bold text-xs sm:text-sm text-slate-900">
                {curr} {netAmount.toFixed(2)}
            </TableCell>

            {/* Actions: Dynamic Edit / Save / Cancel / Delete */}
            <TableCell className="w-[100px] text-center">
                {isEditing ? (
                    <div className="flex items-center justify-center gap-1">
                        <Button
                            variant="default"
                            size="icon"
                            className="h-7 w-7 bg-emerald-600 hover:bg-emerald-700 text-white rounded shadow-sm"
                            onClick={handleSaveEdit}
                            title="Save changes (Enter)"
                        >
                            <Check className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7 border-slate-300 hover:bg-slate-100 rounded text-slate-600"
                            onClick={handleCancelEdit}
                            title="Cancel edit (Esc)"
                        >
                            <X className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                ) : (
                    <div className="flex items-center justify-center gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded"
                            onClick={handleStartEdit}
                            title="Edit row"
                        >
                            <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded"
                            onClick={() => onRemoveItem(item.medicineId)}
                            title="Delete item from grid"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                )}
            </TableCell>
        </TableRow>
    );
}