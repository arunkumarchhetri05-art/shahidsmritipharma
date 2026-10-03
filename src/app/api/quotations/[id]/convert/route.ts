import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { convertQuotationToSalesOrder } from '@/lib/db/quotations';

// POST /api/quotations/:id/convert - Convert quotation to sales order
async function handlePost(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    // Convert quotation to sales order
    const success = await convertQuotationToSalesOrder(id);
    
    if (!success) {
      return NextResponse.json(
        { error: 'Failed to convert quotation to sales order' }, 
        { status: 500 }
      );
    }
    
    return NextResponse.json({ message: 'Quotation converted to sales order successfully' });
  } catch (error) {
    console.error('Error converting quotation:', error);
    return NextResponse.json(
      { error: 'Failed to convert quotation' }, 
      { status: 500 }
    );
  }
}

export const POST = withAuth(handlePost as any, { permission: { module: 'sales', action: 'create' } });
