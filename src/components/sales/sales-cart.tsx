"use client";

import { useLanguage } from "@/hooks/use-language";
import { useAppData } from "@/hooks/use-app-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { CartItem } from "./cart-item";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { SaleItem, Medicine } from "@/lib/types";
import { ShoppingCart, Trash2, PackageCheck, Layers } from "lucide-react";

interface SalesCartProps {
    cart: SaleItem[];
    inventory: Medicine[];
    onUpdateQuantity: (medicineId: string, quantity: number) => void;
    onUpdateItem?: (medicineId: string, updates: { quantity: number; price: number; discount: number }) => void;
    onRemoveItem: (medicineId: string) => void;
    onClearCart?: () => void;
}

export function SalesCart({ 
    cart, 
    inventory, 
    onUpdateQuantity, 
    onUpdateItem,
    onRemoveItem,
    onClearCart 
}: SalesCartProps) {
    const { t } = useLanguage();
    const { companyInfo } = useAppData();
    const curr = companyInfo?.currency || 'Rs';

    // Summary calculations for grid footer
    const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
    const grossTotal = cart.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    const discountTotal = cart.reduce((sum, item) => sum + (item.discount || 0), 0);
    const netTotal = Math.max(0, grossTotal - discountTotal);

    return (
        <Card className="shadow-sm border-slate-200">
            {/* Grid Header Toolbar */}
            <CardHeader className="py-3 px-4 bg-slate-50/60 border-b border-slate-100 flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                        <Layers className="h-4 w-4 text-emerald-600" />
                        <CardTitle className="text-sm font-semibold tracking-wide uppercase text-slate-800">
                            Sales Line Items Grid
                        </CardTitle>
                    </div>
                    {cart.length > 0 && (
                        <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">
                                {cart.length} {cart.length === 1 ? 'Item' : 'Items'}
                            </Badge>
                            <Badge variant="secondary" className="text-xs bg-blue-50 text-blue-700 border-blue-200 font-mono">
                                Total Qty: {totalQty}
                            </Badge>
                        </div>
                    )}
                </div>

                {cart.length > 0 && onClearCart && (
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={onClearCart}
                        className="text-xs text-rose-600 hover:text-rose-800 hover:bg-rose-50 h-8 px-2.5"
                    >
                        <Trash2 className="h-3.5 w-3.5 mr-1" />
                        Clear Grid
                    </Button>
                )}
            </CardHeader>

            <CardContent className="p-0">
                <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                    <Table className="w-full">
                        <TableHeader className="sticky top-0 z-10 bg-slate-100 border-b border-slate-200 text-xs shadow-sm">
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="w-[50px] text-center font-bold text-slate-700">#</TableHead>
                                <TableHead className="min-w-[220px] font-bold text-slate-700">Item Name & Description</TableHead>
                                <TableHead className="w-[80px] text-center font-bold text-slate-700">Unit</TableHead>
                                <TableHead className="w-[140px] text-center font-bold text-slate-700">Quantity</TableHead>
                                <TableHead className="w-[110px] text-right font-bold text-slate-700">Rate ({curr})</TableHead>
                                <TableHead className="w-[100px] text-right font-bold text-slate-700">Discount ({curr})</TableHead>
                                <TableHead className="w-[80px] text-center font-bold text-slate-700">Tax (VAT)</TableHead>
                                <TableHead className="w-[120px] text-right font-bold text-slate-700">Net Total ({curr})</TableHead>
                                <TableHead className="w-[100px] text-center font-bold text-slate-700">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {cart.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={9} className="h-44 text-center">
                                        <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                                            <ShoppingCart className="h-9 w-9 text-slate-300" />
                                            <p className="text-sm font-semibold text-slate-600">POS Billing Grid is Ready</p>
                                            <p className="text-xs text-slate-400 max-w-sm">
                                                Search items above or scan a barcode to add them to this sales grid. Click <span className="font-semibold text-slate-600">Edit</span> on any row to adjust rates or discounts.
                                            </p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                cart.map((item, idx) => {
                                    const medicine = inventory.find(m => m.id === item.medicineId);
                                    if (!medicine) return null;
                                    return (
                                        <CartItem
                                            key={item.medicineId}
                                            index={idx}
                                            item={item}
                                            medicine={medicine}
                                            onUpdateQuantity={onUpdateQuantity}
                                            onUpdateItem={onUpdateItem}
                                            onRemoveItem={onRemoveItem}
                                        />
                                    );
                                })
                            )}
                        </TableBody>

                        {/* Grid Totals Summary Footer */}
                        {cart.length > 0 && (
                            <TableFooter className="bg-slate-100/90 font-semibold text-xs border-t-2 border-slate-300">
                                <TableRow>
                                    <TableCell className="text-center font-mono">{cart.length}</TableCell>
                                    <TableCell className="font-bold text-slate-800">
                                        Total ({cart.length} {cart.length === 1 ? 'item' : 'items'})
                                    </TableCell>
                                    <TableCell className="text-center">-</TableCell>
                                    <TableCell className="text-center font-mono font-bold text-emerald-800">
                                        {totalQty}
                                    </TableCell>
                                    <TableCell className="text-right font-mono text-slate-600">-</TableCell>
                                    <TableCell className="text-right font-mono text-rose-600">
                                        {discountTotal > 0 ? `-${discountTotal.toFixed(2)}` : '-'}
                                    </TableCell>
                                    <TableCell className="text-center text-[10px] text-muted-foreground">0%</TableCell>
                                    <TableCell className="text-right font-mono font-bold text-sm text-emerald-900">
                                        {curr} {netTotal.toFixed(2)}
                                    </TableCell>
                                    <TableCell className="text-center">-</TableCell>
                                </TableRow>
                            </TableFooter>
                        )}
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}