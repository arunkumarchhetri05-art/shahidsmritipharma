import { NextResponse } from 'next/server';
import { 
  getAllSales, 
  getSaleById, 
  createSale,
  getNextBillNumber,
  getCurrentBillNumber
} from '@/lib/db/sales';
import { withAuth } from '@/lib/auth-middleware';

// GET /api/sales - Get all sales
export const GET = withAuth(
  async (request: Request) => {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const id = searchParams.get('id');
    
    // Handle bill number requests
    if (action === 'next-bill-number') {
      try {
        const type = searchParams.get('type');
        const isReturn = type === 'return' || searchParams.get('isReturn') === 'true';
        const { sequenceNumber, formattedNumber } = await getNextBillNumber(isReturn);
        return NextResponse.json({ billNumber: sequenceNumber, formattedNumber });
      } catch (error) {
        console.error('Error fetching bill number:', error);
        return NextResponse.json(
          { error: 'Failed to fetch bill number' }, 
          { status: 500 }
        );
      }
    }
    
    if (action === 'current-bill-number') {
      try {
        const type = searchParams.get('type');
        const isReturn = type === 'return' || searchParams.get('isReturn') === 'true';
        const billNumber = await getCurrentBillNumber(isReturn);
        return NextResponse.json({ billNumber });
      } catch (error) {
        console.error('Error fetching current bill number:', error);
        return NextResponse.json(
          { error: 'Failed to fetch current bill number' }, 
          { status: 500 }
        );
      }
    }

    if (id) {
      try {
        const sale = await getSaleById(id);
        if (!sale) {
          return NextResponse.json({ error: 'Sale not found' }, { status: 404 });
        }
        const { getSaleItems } = await import('@/lib/db/sales');
        const items = await getSaleItems(sale.id);
        return NextResponse.json({ ...sale, items });
      } catch (error) {
        console.error('Error fetching sale by id:', error);
        return NextResponse.json({ error: 'Failed to fetch sale' }, { status: 500 });
      }
    }
    
    // Default: Get all sales
    try {
      const sales = await getAllSales();
      return NextResponse.json(sales);
    } catch (error) {
      console.error('Error fetching sales:', error);
      return NextResponse.json(
        { error: 'Failed to fetch sales' }, 
        { status: 500 }
      );
    }
  },
  { permission: { module: 'sales', action: 'view' } }
);

// POST /api/sales - Create a new sale
export const POST = withAuth(
  async (request: Request) => {
    try {
      const saleData = await request.json();
      const sale = await createSale(saleData);
      return NextResponse.json(sale, { status: 201 });
    } catch (error: any) {
      console.error('Error creating sale:', error);
      const isValidationError = error.message?.includes('Insufficient stock') ||
                                error.message?.includes('Insufficient batch stock') ||
                                error.message?.includes('not found') ||
                                error.message?.includes('closed and locked') ||
                                error.message?.includes('Fiscal period') ||
                                error.message?.includes('violates check constraint');
      return NextResponse.json(
        { 
          success: false, 
          error: error.message?.includes('closed and locked') ? 'FiscalPeriodLocked' : (isValidationError ? 'ValidationError' : 'Failed to create sale'),
          message: error.message || 'Failed to create sale'
        }, 
        { status: isValidationError ? 400 : 500 }
      );
    }
  },
  { permission: { module: 'sales', action: 'create' } }
);