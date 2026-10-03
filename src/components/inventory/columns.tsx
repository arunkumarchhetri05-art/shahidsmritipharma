
"use client"

import React, { useState } from 'react'
import { ColumnDef } from "@tanstack/react-table"
import type { Medicine } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { ArrowUpDown, Edit, Trash2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useLanguage } from "@/hooks/use-language"
import { useToast } from "@/hooks/use-toast"
import { format } from 'date-fns'

const StockAdjustmentDialog = ({
  medicine,
  updateStock,
  open,
  onOpenChange,
}: {
  medicine: Medicine
  updateStock: (medicineId: string, newStock: number, reason?: string) => Promise<void> | void
  open: boolean
  onOpenChange: (open: boolean) => void
}) => {
  const { t, language } = useLanguage()
  const { toast } = useToast()
  const [newStock, setNewStock] = useState(medicine.stock)
  const [reason, setReason] = useState('Physical count discrepancy / manual audit')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    try {
      setSaving(true)
      await updateStock(medicine.id, newStock, reason);
      toast({
          title: t('stock_updated') || 'Stock Updated',
          description: t('stock_updated_success', { medicineName: (language === 'np' && medicine.nepaliName) ? medicine.nepaliName : medicine.name, newStock }) || `Stock updated to ${newStock}`,
      });
      onOpenChange(false);
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Adjustment Failed',
        description: err.message || 'Failed to adjust stock. Check if fiscal period is locked.',
      });
    } finally {
      setSaving(false)
    }
  }

  const diff = newStock - medicine.stock;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('adjust_stock_for') || 'Adjust Stock for'} {(language === 'np' && medicine.nepaliName) ? medicine.nepaliName : medicine.name}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="current-stock" className="text-right">
              {t('current_stock') || 'Current Stock'}
            </Label>
            <Input id="current-stock" value={medicine.stock} readOnly className="col-span-3 bg-muted" />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="new-stock" className="text-right">
              {t('new_stock') || 'New Stock'}
            </Label>
            <Input
              id="new-stock"
              type="number"
              value={newStock}
              onChange={(e) => setNewStock(Number(e.target.value))}
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="diff-preview" className="text-right">
              Adjustment
            </Label>
            <div className={`col-span-3 text-sm font-semibold ${diff > 0 ? 'text-green-600' : diff < 0 ? 'text-red-600' : 'text-muted-foreground'}`}>
              {diff > 0 ? `+${diff}` : diff} ({diff === 0 ? 'No change' : diff > 0 ? 'Increase' : 'Decrease'})
            </div>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="adjustment-reason" className="text-right">
              Reason
            </Label>
            <Input
              id="adjustment-reason"
              placeholder="e.g. Audit correction, expired removal"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="col-span-3"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>{t('cancel') || 'Cancel'}</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : (t('save_changes') || 'Save Changes')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface ColumnsProps {
  onRowClick: (medicine: Medicine) => void;
  onDelete: (id: string) => void;
}

export const columns = ({ onRowClick, onDelete }: ColumnsProps): ColumnDef<Medicine>[] => [
  {
    accessorKey: "name",
    header: ({ column }) => {
      const { t, language } = useLanguage()
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t('name')} ({t('nepali_name')})
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const { language } = useLanguage()
      const medicine = row.original
      return (
        <div onClick={() => onRowClick(medicine)} className="cursor-pointer">
          <div className="font-medium">{language === 'np' ? medicine.nepaliName : medicine.name}</div>
          <div className="text-sm text-muted-foreground">{medicine.manufacturer}</div>
        </div>
      )
    }
  },
  {
    accessorKey: "batch",
    header: ({ column }) => {
      const { t } = useLanguage()
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t('batch')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => (<div onClick={() => onRowClick(row.original)} className="cursor-pointer">{row.original.batch || '—'}</div>)
  },
  {
    accessorKey: "unit",
    header: ({ column }) => {
      const { t } = useLanguage()
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t('unit')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => (<div onClick={() => onRowClick(row.original)} className="cursor-pointer">{row.original.unit || 'N/A'}</div>)
  },
  {
    accessorKey: "expiryDate",
    header: ({ column }) => {
      const {t} = useLanguage();
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t('exp_date')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const date = row.original.expiryDate
      return (<div onClick={() => onRowClick(row.original)} className="cursor-pointer">
        {date ? format(new Date(date), "PP") : 'N/A'}
      </div>)
    }
  },
  {
    accessorKey: "stock",
    header: ({ column }) => {
      const { t } = useLanguage()
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t('stock')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => (<div onClick={() => onRowClick(row.original)} className="cursor-pointer">{row.original.stock}</div>)
  },
  {
    accessorKey: "price",
    header: ({ column }) => {
      const { t } = useLanguage()
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t('price')} (Rs.)
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("price")) || 0
      const formatted = amount.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
 
      return <div className="text-right font-medium cursor-pointer font-mono" onClick={() => onRowClick(row.original)}>{formatted}</div>
    },
  },
  {
    id: "actions",
    cell: function Cell({ row, table }) {
      const [dialogOpen, setDialogOpen] = React.useState(false)
      const medicine = row.original
      const { t } = useLanguage()
      // @ts-ignore
      const { updateStock } = table.options.meta || {}

      return (
        <div className="flex justify-end items-center gap-2">
            <Button variant="ghost" className="h-8 w-8 p-0" onClick={() => setDialogOpen(true)}>
                <span className="sr-only">Adjust stock</span>
                <Edit className="h-4 w-4" />
            </Button>
             <Button variant="ghost" className="h-8 w-8 p-0" onClick={() => onDelete(medicine.id)}>
                <span className="sr-only">Delete item</span>
                <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
            {dialogOpen && updateStock && (
                <StockAdjustmentDialog
                    medicine={medicine}
                    updateStock={updateStock}
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                />
            )}
        </div>
      )
    },
  },
]
