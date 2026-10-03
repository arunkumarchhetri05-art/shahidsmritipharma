"use client"

import { ColumnDef } from "@tanstack/react-table"
import type { Medicine } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { ArrowUpDown, Edit, Trash2 } from "lucide-react"
import { useLanguage } from "@/hooks/use-language"
import { format } from "date-fns"

import { Badge } from "@/components/ui/badge"

interface ColumnsProps {
  onRowClick: (medicine: Medicine) => void;
  onDelete: (id: string) => void;
  currency?: string;
}

export const columns = ({ onRowClick, onDelete, currency = 'Rs' }: ColumnsProps): ColumnDef<Medicine>[] => [
    {
        accessorKey: "itemCode",
        header: ({ column }) => {
        const {t} = useLanguage();
        return (
            <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            >
            {t('item_code')}
            <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
        )
        },
        cell: ({ row }) => {
            const medicine = row.original
            return (
                <div onClick={() => onRowClick(row.original)} className="cursor-pointer font-mono text-xs">
                    {medicine.itemCode || medicine.id.slice(-6).toUpperCase()}
                </div>
            )
        }
    },
    {
        accessorKey: "name",
        header: ({ column }) => {
        const {t} = useLanguage();
        return (
            <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            >
            {t('item_name')}
            <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
        )
        },
        cell: ({ row }) => {
        const { language } = useLanguage()
        const medicine = row.original
        return (
            <div onClick={() => onRowClick(row.original)} className="cursor-pointer space-y-1">
                <div className="font-medium flex items-center gap-1.5 flex-wrap">
                    <span>{language === 'np' ? medicine.nepaliName || medicine.name : medicine.name}</span>
                    {medicine.requiresPrescription && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-500 text-amber-600 bg-amber-50 dark:bg-amber-950/40">
                            Rx
                        </Badge>
                    )}
                    {medicine.isControlled && (
                        <Badge variant="destructive" className="text-[10px] px-1.5 py-0 bg-red-600">
                            Narcotic
                        </Badge>
                    )}
                </div>
                {(medicine.genericName || medicine.brand) && (
                    <div className="text-xs text-muted-foreground flex gap-2">
                        {medicine.genericName && <span><span className="font-semibold">Gen:</span> {medicine.genericName}</span>}
                        {medicine.brand && <span><span className="font-semibold">Brand:</span> {medicine.brand}</span>}
                    </div>
                )}
            </div>
        )
        }
    },
    {
        accessorKey: "batch",
        header: () => {
            const { t } = useLanguage()
            return <div>{t('batch')}</div>
        },
        cell: ({ row }) => (<div onClick={() => onRowClick(row.original)} className="cursor-pointer">{row.original.batch}</div>)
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
        accessorKey: "unit",
        header: () => {
            const { t } = useLanguage()
            return <div>{t('unit')}</div>
        },
        cell: ({ row }) => (<div onClick={() => onRowClick(row.original)} className="cursor-pointer">{row.original.unit || 'N/A'}</div>)
    },
    {
        accessorKey: "category",
        header: () => {
            const { t } = useLanguage()
            return <div>{t('category')}</div>
        },
        cell: ({ row }) => (<div onClick={() => onRowClick(row.original)} className="cursor-pointer">{row.original.category}</div>)
    },
    {
        accessorKey: "costPrice",
        header: () => <div className="text-right">Cost (Avg/Last)</div>,
        cell: ({ row }) => {
            const med = row.original;
            const avgCost = med.costPrice !== undefined && med.costPrice !== null ? Number(med.costPrice).toFixed(2) : '-';
            const lastCost = (med as any).lastPurchaseCost !== undefined && (med as any).lastPurchaseCost !== null ? Number((med as any).lastPurchaseCost).toFixed(2) : '-';
            return (
                <div className="text-right cursor-pointer text-xs" onClick={() => onRowClick(med)}>
                    <div className="font-mono">Avg: {currency} {avgCost}</div>
                    <div className="text-[10px] text-muted-foreground font-mono">Last: {currency} {lastCost}</div>
                </div>
            );
        }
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
            {t('unit_price')}
            <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
        )
        },
        cell: ({ row }) => {
            const med = row.original;
            const amount = parseFloat(row.getValue("price")) || 0;
            return (
                <div className="text-right cursor-pointer" onClick={() => onRowClick(med)}>
                    <div className="font-semibold">{currency} {amount.toFixed(2)}</div>
                    {(med.mrp || med.wholesalePrice) && (
                        <div className="text-[11px] text-muted-foreground">
                            {med.mrp ? `MRP: ${currency} ${Number(med.mrp).toFixed(2)}` : ''}
                            {med.mrp && med.wholesalePrice ? ' | ' : ''}
                            {med.wholesalePrice ? `Whsl: ${currency} ${Number(med.wholesalePrice).toFixed(2)}` : ''}
                        </div>
                    )}
                </div>
            )
        },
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
        cell: ({ row }) => (<div onClick={() => onRowClick(row.original)} className="cursor-pointer text-center">{row.original.stock}</div>)
    },
    {
        id: "actions",
        cell: function Cell({ row }) {
          const medicine = row.original
          return (
            <div className="flex justify-end items-center gap-2">
                <Button variant="ghost" className="h-8 w-8 p-0" onClick={() => onRowClick(medicine)}>
                    <span className="sr-only">Edit item</span>
                    <Edit className="h-4 w-4" />
                </Button>
                 <Button variant="ghost" className="h-8 w-8 p-0" onClick={() => onDelete(medicine.id)}>
                    <span className="sr-only">Delete item</span>
                    <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
            </div>
          )
        },
    },
]