import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAllStockMovementsWithDetails,
  calculateInventoryValuation,
  getExpiredBatches
} from '@/lib/db/batch-inventory';
import { 
  getSalesWithProfit,
  getSalesTrend
} from '@/lib/db/sales';
import { 
  getPurchaseOrdersWithSupplierInfo,
  getPurchaseTrend,
  getPurchaseOrderProfitAnalysis
} from '@/lib/db/purchase-orders';
import { getTopSuppliers } from '@/lib/db/suppliers';
import { getTopCustomers } from '@/lib/db/customers';
import { getAccountSummary, getReceivableAging, getPayableAging } from '@/lib/db/accounts';

// GET /api/reports - Get various reports
async function handleGet(request: Request) {
  const { searchParams } = new URL(request.url);
  const reportType = searchParams.get('type');
  
  try {
    switch (reportType) {
      case 'stock-movements':
        const movements = await getAllStockMovementsWithDetails();
        return NextResponse.json(movements);
        
      case 'inventory-valuation':
        const valuation = await calculateInventoryValuation();
        return NextResponse.json(valuation);
        
      case 'expired-batches':
        const expired = await getExpiredBatches();
        return NextResponse.json(expired);
        
      case 'sales-profit':
        const salesWithProfit = await getSalesWithProfit();
        return NextResponse.json(salesWithProfit);
        
      case 'sales-trend':
        const days = parseInt(searchParams.get('days') || '30');
        const salesTrend = await getSalesTrend(days);
        return NextResponse.json(salesTrend);
        
      case 'purchase-trend':
        const purchaseDays = parseInt(searchParams.get('days') || '30');
        const purchaseTrend = await getPurchaseTrend(purchaseDays);
        return NextResponse.json(purchaseTrend);
        
      case 'top-suppliers':
        const topSuppliers = await getTopSuppliers(10);
        return NextResponse.json(topSuppliers);
        
      case 'top-customers':
        const topCustomers = await getTopCustomers(10);
        return NextResponse.json(topCustomers);
        
      case 'account-summary':
        const accountSummary = await getAccountSummary();
        return NextResponse.json(accountSummary);
        
      case 'receivable-aging':
        const receivableAging = await getReceivableAging();
        return NextResponse.json(receivableAging);
        
      case 'payable-aging':
        const payableAging = await getPayableAging();
        return NextResponse.json(payableAging);
        
      default:
        return NextResponse.json({ error: 'Invalid report type' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error generating report:', error);
    return NextResponse.json(
      { error: 'Failed to generate report' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'reports', action: 'view' } });
