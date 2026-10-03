import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAllCustomersExtended, 
  getCustomerByIdExtended, 
  createCustomerExtended, 
  updateCustomerExtended 
} from '@/lib/db/customer-management';

// GET /api/customers-extended - Get all customers with extended information
async function handleGet(request: Request) {
  try {
    const customers = await getAllCustomersExtended();
    return NextResponse.json(customers);
  } catch (error) {
    console.error('Error fetching extended customers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch customers' }, 
      { status: 500 }
    );
  }
}

// POST /api/customers-extended - Create a new customer with extended information
async function handlePost(request: Request) {
  try {
    const body = await request.json();
    
    const customer = await createCustomerExtended({
      name: body.name,
      contact: body.contact,
      address: body.address,
      email: body.email,
      phone: body.phone,
      dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : new Date(),
      gender: body.gender,
      membershipType: body.membershipType || 'regular',
      loyaltyPoints: body.loyaltyPoints || 0,
      totalPurchases: body.totalPurchases || 0,
      totalSpent: body.totalSpent || 0,
      lastPurchaseDate: body.lastPurchaseDate ? new Date(body.lastPurchaseDate) : new Date(),
      creditLimit: body.creditLimit || 0,
      currentBalance: body.currentBalance || 0,
      isActive: body.isActive !== undefined ? body.isActive : true
    });
    
    return NextResponse.json(customer, { status: 201 });
  } catch (error) {
    console.error('Error creating extended customer:', error);
    return NextResponse.json(
      { error: 'Failed to create customer' }, 
      { status: 500 }
    );
  }
}

// PUT /api/customers-extended/:id - Update a customer with extended information
async function handlePut(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();
    
    if (!id) {
      return NextResponse.json(
        { error: 'Customer ID is required' }, 
        { status: 400 }
      );
    }
    
    const body = await request.json();
    
    const customer = await updateCustomerExtended(id, {
      name: body.name,
      contact: body.contact,
      address: body.address,
      email: body.email,
      phone: body.phone,
      dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined,
      gender: body.gender,
      membershipType: body.membershipType,
      loyaltyPoints: body.loyaltyPoints,
      totalPurchases: body.totalPurchases,
      totalSpent: body.totalSpent,
      lastPurchaseDate: body.lastPurchaseDate ? new Date(body.lastPurchaseDate) : undefined,
      creditLimit: body.creditLimit,
      currentBalance: body.currentBalance,
      isActive: body.isActive
    });
    
    if (!customer) {
      return NextResponse.json(
        { error: 'Customer not found' }, 
        { status: 404 }
      );
    }
    
    return NextResponse.json(customer);
  } catch (error) {
    console.error('Error updating extended customer:', error);
    return NextResponse.json(
      { error: 'Failed to update customer' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'sales', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'sales', action: 'create' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'sales', action: 'edit' } });
