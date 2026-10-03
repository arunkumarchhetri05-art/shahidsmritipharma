import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getLowStockItems, 
  getABCAnalysis, 
  getInventoryTurnover 
} from '@/lib/db/inventory-analysis';

// GET /api/inventory-analysis/low-stock - Get items below minimum stock level
async function handleGet(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'low-stock';
    
    switch (type) {
      case 'low-stock':
        const lowStockItems = await getLowStockItems();
        return NextResponse.json(lowStockItems);
      
      case 'abc':
        const abcAnalysis = await getABCAnalysis();
        return NextResponse.json(abcAnalysis);
      
      case 'turnover':
        const turnoverData = await getInventoryTurnover();
        return NextResponse.json(turnoverData);
      
      default:
        return NextResponse.json(
          { error: 'Invalid analysis type' }, 
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Error fetching inventory analysis:', error);
    return NextResponse.json(
      { error: 'Failed to fetch inventory analysis' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'inventory', action: 'view' } });
