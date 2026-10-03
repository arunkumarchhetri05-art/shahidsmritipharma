import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAllSuppliersExtended, 
  getSupplierByIdExtended, 
  createSupplierExtended, 
  updateSupplierExtended 
} from '@/lib/db/supplier-management';

// GET /api/suppliers-extended - Get all suppliers with extended information
async function handleGet(request: Request) {
  try {
    const suppliers = await getAllSuppliersExtended();
    return NextResponse.json(suppliers);
  } catch (error) {
    console.error('Error fetching extended suppliers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch suppliers' }, 
      { status: 500 }
    );
  }
}

// POST /api/suppliers-extended - Create a new supplier with extended information
async function handlePost(request: Request) {
  try {
    const body = await request.json();
    
    const supplier = await createSupplierExtended({
      name: body.name,
      pan: body.pan,
      contact: body.contact,
      address: body.address,
      email: body.email,
      phone: body.phone,
      website: body.website,
      paymentTerms: body.paymentTerms,
      creditLimit: body.creditLimit || 0,
      currentBalance: body.currentBalance || 0,
      rating: body.rating || 0,
      category: body.category,
      isActive: body.isActive !== undefined ? body.isActive : true
    });
    
    return NextResponse.json(supplier, { status: 201 });
  } catch (error) {
    console.error('Error creating extended supplier:', error);
    return NextResponse.json(
      { error: 'Failed to create supplier' }, 
      { status: 500 }
    );
  }
}

// PUT /api/suppliers-extended/:id - Update a supplier with extended information
async function handlePut(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();
    
    if (!id) {
      return NextResponse.json(
        { error: 'Supplier ID is required' }, 
        { status: 400 }
      );
    }
    
    const body = await request.json();
    
    const supplier = await updateSupplierExtended(id, {
      name: body.name,
      pan: body.pan,
      contact: body.contact,
      address: body.address,
      email: body.email,
      phone: body.phone,
      website: body.website,
      paymentTerms: body.paymentTerms,
      creditLimit: body.creditLimit,
      currentBalance: body.currentBalance,
      rating: body.rating,
      category: body.category,
      isActive: body.isActive
    });
    
    if (!supplier) {
      return NextResponse.json(
        { error: 'Supplier not found' }, 
        { status: 404 }
      );
    }
    
    return NextResponse.json(supplier);
  } catch (error) {
    console.error('Error updating extended supplier:', error);
    return NextResponse.json(
      { error: 'Failed to update supplier' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'purchases', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'purchases', action: 'create' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'purchases', action: 'edit' } });
