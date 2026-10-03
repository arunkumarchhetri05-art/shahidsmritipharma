"use client";

import { useState, useEffect } from "react";
import { useAppData } from "@/hooks/use-app-data";
import { useLanguage } from "@/hooks/use-language";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { BatchList } from "@/components/batch-inventory/batch-list";
import { StockMovementHistory } from "@/components/batch-inventory/stock-movement-history";
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";

type SortKey = 'itemCode' | 'name' | 'stock';
type SortDir = 'asc' | 'desc' | null;

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey | null; sortDir: SortDir }) {
  if (sortKey !== col) return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300 group-hover:text-slate-500 transition-colors" />;
  if (sortDir === 'asc')  return <ArrowUp   className="inline ml-1 h-3 w-3 text-blue-500" />;
  if (sortDir === 'desc') return <ArrowDown  className="inline ml-1 h-3 w-3 text-blue-500" />;
  return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300" />;
}

export default function BatchInventoryPage() {
  const { t } = useLanguage();
  const { inventory } = useAppData();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMedicine, setSelectedMedicine] = useState<{id: string, name: string} | null>(null);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>(null);
  const { toast } = useToast();

  const handleSort = (key: SortKey) => {
    setSortKey(prev => {
      if (prev !== key) { setSortDir('asc'); return key; }
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc');
      return prev;
    });
  };

  // Filter medicines based on search term
  const filteredMedicines = inventory
    .filter(medicine => 
      medicine.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      medicine.nepaliName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      medicine.itemCode?.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (!sortKey || !sortDir) return 0;
      const dir = sortDir === 'asc' ? 1 : -1;
      switch (sortKey) {
        case 'itemCode': return dir * (a.itemCode || '').localeCompare(b.itemCode || '');
        case 'name': return dir * a.name.localeCompare(b.name);
        case 'stock': return dir * ((a.stock || 0) - (b.stock || 0));
        default: return 0;
      }
    });

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">{t('batch_inventory')}</h2>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t('medicine')}</CardTitle>
            <div className="pt-2">
              <Input
                placeholder={t('filter_medicines')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50 border-b border-slate-100">
                  <TableHead
                    onClick={() => handleSort('itemCode')}
                    className={`group cursor-pointer select-none whitespace-nowrap hover:text-blue-600 transition-colors ${
                      sortKey === 'itemCode' ? 'text-blue-600 bg-blue-50/60 font-bold' : ''
                    }`}
                  >
                    {t('item_code')}
                    <SortIcon col="itemCode" sortKey={sortKey} sortDir={sortDir} />
                  </TableHead>
                  <TableHead
                    onClick={() => handleSort('name')}
                    className={`group cursor-pointer select-none whitespace-nowrap hover:text-blue-600 transition-colors ${
                      sortKey === 'name' ? 'text-blue-600 bg-blue-50/60 font-bold' : ''
                    }`}
                  >
                    {t('item_name')}
                    <SortIcon col="name" sortKey={sortKey} sortDir={sortDir} />
                  </TableHead>
                  <TableHead
                    onClick={() => handleSort('stock')}
                    className={`group cursor-pointer select-none whitespace-nowrap hover:text-blue-600 transition-colors ${
                      sortKey === 'stock' ? 'text-blue-600 bg-blue-50/60 font-bold' : ''
                    }`}
                  >
                    {t('stock')}
                    <SortIcon col="stock" sortKey={sortKey} sortDir={sortDir} />
                  </TableHead>
                  <TableHead>{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMedicines.map((medicine) => (
                  <TableRow key={medicine.id}>
                    <TableCell>{medicine.itemCode || 'N/A'}</TableCell>
                    <TableCell>
                      <div>{medicine.name}</div>
                      <div className="text-sm text-muted-foreground">{medicine.nepaliName}</div>
                    </TableCell>
                    <TableCell>{medicine.stock}</TableCell>
                    <TableCell>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setSelectedMedicine({id: medicine.id, name: medicine.name})}
                      >
                        {t('view_batches')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        
        <div className="space-y-6">
          {selectedMedicine ? (
            <BatchList 
              medicineId={selectedMedicine.id} 
              medicineName={selectedMedicine.name} 
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>{t('select_medicine')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p>{t('select_medicine_batch_message')}</p>
              </CardContent>
            </Card>
          )}
          
          <StockMovementHistory />
        </div>
      </div>
    </div>
  );
}