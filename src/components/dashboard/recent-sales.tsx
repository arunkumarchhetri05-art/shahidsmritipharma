import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Sale } from "@/lib/types";
import { useAppData } from "@/hooks/use-app-data";

interface RecentSalesProps {
    sales: Sale[];
    currency?: string;
}

export function RecentSales({ sales, currency }: RecentSalesProps) {
  const { companyInfo } = useAppData();
  const curr = currency || companyInfo?.currency || 'Rs';

  return (
    <div className="space-y-8">
        {sales.map((sale) => {
            const customerName = sale.customerInfo.split(',')[0].trim() || 'Guest';
            const fallback = customerName.charAt(0).toUpperCase();

            return (
                <div className="flex items-center" key={sale.id}>
                    <Avatar className="h-9 w-9">
                        <AvatarFallback>{fallback}</AvatarFallback>
                    </Avatar>
                    <div className="ml-4 space-y-1">
                        <p className="text-sm font-medium leading-none">{customerName}</p>
                        <p className="text-sm text-muted-foreground">
                            {new Date(sale.date).toLocaleTimeString()}
                        </p>
                    </div>
                    <div className="ml-auto font-medium">+{curr} {typeof sale.total === 'number' ? sale.total.toFixed(2) : sale.total}</div>
                </div>
            );
        })}
    </div>
  );
}
