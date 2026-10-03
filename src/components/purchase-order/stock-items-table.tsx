"use client";

import { useLanguage } from '@/hooks/use-language';
import { useAppData } from '@/hooks/use-app-data';
import type { PurchaseOrderItem } from '@/app/purchase-order/page';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface StockItemsTableProps {
  items: PurchaseOrderItem[];
  onDeleteItem: (medicineId: string) => void;
}

export function StockItemsTable({ items, onDeleteItem }: StockItemsTableProps) {
  const { t, language } = useLanguage();
  const { inventory } = useAppData();

  return (
    <Card>
      <CardContent className="pt-0">
        <ScrollArea className="h-64">
            <Table>
            <TableHeader className="sticky top-0 bg-background z-10">
                <TableRow>
                <TableHead>{t('part_id')}</TableHead>
                <TableHead>{t('item_name')}</TableHead>
                <TableHead className="text-right">{t('qty')}</TableHead>
                <TableHead className="text-right">{t('unit_price')} (Rs.)</TableHead>
                <TableHead className="text-right">{t('gross')} (Rs.)</TableHead>
                <TableHead></TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {items.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center">
                            {t('no_items_added')}
                        </TableCell>
                    </TableRow>
                ) : (
                    items.map((item, index) => {
                        const medicine = inventory.find(m => m.id === item.medicineId);
                        const name = (language === 'np' ? medicine?.nepaliName : medicine?.name) || (item as any)?.name;
                        const unit = medicine?.unit || (item as any)?.unit || 'N/A';
                        const code = medicine?.itemCode || (item.medicineId ? String(item.medicineId).slice(-6).toUpperCase() : `ITM-${index + 1}`);
                        return (
                            <TableRow key={`${item.medicineId || 'item'}-${index}`}>
                                <TableCell>{code}</TableCell>
                                <TableCell>
                                  <div>{name || 'Unknown Item'}</div>
                                  <div className="text-xs text-muted-foreground">{unit}</div>
                                </TableCell>
                                <TableCell className="text-right">{item.quantity}</TableCell>
                                <TableCell className="text-right">{(parseFloat(String(item.costPrice)) || 0).toFixed(2)}</TableCell>
                                <TableCell className="text-right">{(parseFloat(String(item.gross)) || 0).toFixed(2)}</TableCell>
                                <TableCell>
                                    <Button variant="ghost" size="sm" onClick={() => onDeleteItem(item.medicineId)}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </TableCell>

                            </TableRow>
                        );
                    })
                )}

            </TableBody>
            </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
