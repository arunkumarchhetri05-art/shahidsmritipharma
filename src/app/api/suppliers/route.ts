import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAllSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierPurchaseHistory,
  getSupplierPerformance
} from '@/lib/db/suppliers';

// GET /api/suppliers - Get all suppliers or a specific supplier
async function handleGet(request: Request) {
  const { searchParams } = new URL(request.url);
  const supplierId = searchParams.get('id');
  const action = searchParams.get('action');
  
  try {
    if (supplierId) {
      if (action === 'purchase-history') {
        const history = await getSupplierPurchaseHistory(supplierId);
        return NextResponse.json(history);
      } else if (action === 'performance') {
        const performance = await getSupplierPerformance(supplierId);
        return NextResponse.json(performance);
      } else {
        const supplier = await getSupplierById(supplierId);
        if (supplier) {
          return NextResponse.json(supplier);
        } else {
          return NextResponse.json({ error: 'Supplier not found' }, { status: 404 });
        }
      }
    } else {
      const suppliers = await getAllSuppliers();
      return NextResponse.json(suppliers);
    }
  } catch (error) {
    console.error('Error fetching suppliers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch suppliers' }, 
      { status: 500 }
    );
  }
}

// POST /api/suppliers - Create a new supplier
async function handlePost(request: Request) {
  try {
    const supplierData = await request.json();
    const supplier = await createSupplier(supplierData);
    return NextResponse.json(supplier, { status: 201 });
  } catch (error) {
    console.error('Error creating supplier:', error);
    return NextResponse.json(
      { error: 'Failed to create supplier' }, 
      { status: 500 }
    );
  }
}

// PUT /api/suppliers - Update a supplier
async function handlePut(request: Request) {
  try {
    const supplierData = await request.json();
    const supplier = await updateSupplier(supplierData);
    return NextResponse.json(supplier);
  } catch (error) {
    console.error('Error updating supplier:', error);
    return NextResponse.json(
      { error: 'Failed to update supplier' }, 
      { status: 500 }
    );
  }
}

// DELETE /api/suppliers - Delete a supplier
async function handleDelete(request: Request) {
  const { searchParams } = new URL(request.url);
  const supplierId = searchParams.get('id');
  
  if (!supplierId) {
    return NextResponse.json({ error: 'Supplier ID is required' }, { status: 400 });
  }
  
  try {
    const success = await deleteSupplier(supplierId);
    if (success) {
      return NextResponse.json({ message: 'Supplier deleted successfully' });
    } else {
      return NextResponse.json({ error: 'Failed to delete supplier' }, { status: 404 });
    }
  } catch (error) {
    console.error('Error deleting supplier:', error);
    return NextResponse.json(
      { error: 'Failed to delete supplier' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'purchases', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'purchases', action: 'create' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'purchases', action: 'edit' } });
export const DELETE = withAuth(handleDelete as any, { permission: { module: 'purchases', action: 'delete' } });
