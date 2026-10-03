import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getSupplierByIdExtended
} from '@/lib/db/supplier-management';

// GET /api/suppliers-extended/:id - Get a specific supplier with extended information
async function handleGet(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supplier = await getSupplierByIdExtended(id);
    
    if (!supplier) {
      return NextResponse.json(
        { error: 'Supplier not found' }, 
        { status: 404 }
      );
    }
    
    return NextResponse.json(supplier);
  } catch (error) {
    console.error('Error fetching extended supplier:', error);
    return NextResponse.json(
      { error: 'Failed to fetch supplier' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'purchases', action: 'view' } });
