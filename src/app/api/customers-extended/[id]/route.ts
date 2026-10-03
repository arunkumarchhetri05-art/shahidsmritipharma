import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getCustomerByIdExtended,
  getCustomerTransactions
} from '@/lib/db/customer-management';

// GET /api/customers-extended/:id - Get a specific customer with extended information
async function handleGet(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const customer = await getCustomerByIdExtended(id);
    
    if (!customer) {
      return NextResponse.json(
        { error: 'Customer not found' }, 
        { status: 404 }
      );
    }
    
    // Get customer transactions
    const transactions = await getCustomerTransactions(id);
    
    return NextResponse.json({
      ...customer,
      transactions
    });
  } catch (error) {
    console.error('Error fetching extended customer:', error);
    return NextResponse.json(
      { error: 'Failed to fetch customer' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'sales', action: 'view' } });
