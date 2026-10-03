import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getEDITransactions, 
  getEDITransactionById
} from '@/lib/edi/edi-manager';

// GET /api/edi/transactions - Get all EDI transactions
async function handleGet() {
  try {
    const transactions = await getEDITransactions();
    return NextResponse.json(transactions);
  } catch (error) {
    console.error('Error fetching EDI transactions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch EDI transactions' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'purchases', action: 'view' } });
