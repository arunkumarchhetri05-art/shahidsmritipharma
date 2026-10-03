import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAllCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerSalesHistory,
  getCustomerMetrics,
  updateCustomerBalance
} from '@/lib/db/customers';

// GET /api/customers - Get all customers or a specific customer
async function handleGet(request: Request) {
  const { searchParams } = new URL(request.url);
  const customerId = searchParams.get('id');
  const action = searchParams.get('action');
  
  try {
    if (customerId) {
      if (action === 'sales-history') {
        const history = await getCustomerSalesHistory(customerId);
        return NextResponse.json(history);
      } else if (action === 'metrics') {
        const metrics = await getCustomerMetrics(customerId);
        return NextResponse.json(metrics);
      } else {
        const customer = await getCustomerById(customerId);
        if (customer) {
          return NextResponse.json(customer);
        } else {
          return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
        }
      }
    } else {
      const customers = await getAllCustomers();
      return NextResponse.json(customers);
    }
  } catch (error) {
    console.error('Error fetching customers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch customers' }, 
      { status: 500 }
    );
  }
}

// POST /api/customers - Create a new customer
async function handlePost(request: Request) {
  try {
    const customerData = await request.json();
    const customer = await createCustomer(customerData);
    return NextResponse.json(customer, { status: 201 });
  } catch (error) {
    console.error('Error creating customer:', error);
    return NextResponse.json(
      { error: 'Failed to create customer' }, 
      { status: 500 }
    );
  }
}

// PUT /api/customers - Update a customer
async function handlePut(request: Request) {
  try {
    const customerData = await request.json();
    const customer = await updateCustomer(customerData);
    return NextResponse.json(customer);
  } catch (error) {
    console.error('Error updating customer:', error);
    return NextResponse.json(
      { error: 'Failed to update customer' }, 
      { status: 500 }
    );
  }
}

// PATCH /api/customers - Update customer balance
async function handlePatch(request: Request) {
  try {
    const { customerId, amount } = await request.json();
    
    if (!customerId || amount === undefined) {
      return NextResponse.json({ error: 'Customer ID and amount are required' }, { status: 400 });
    }
    
    const success = await updateCustomerBalance(customerId, amount);
    if (success) {
      return NextResponse.json({ message: 'Customer balance updated successfully' });
    } else {
      return NextResponse.json({ error: 'Failed to update customer balance' }, { status: 404 });
    }
  } catch (error) {
    console.error('Error updating customer balance:', error);
    return NextResponse.json(
      { error: 'Failed to update customer balance' }, 
      { status: 500 }
    );
  }
}

// DELETE /api/customers - Delete a customer
async function handleDelete(request: Request) {
  const { searchParams } = new URL(request.url);
  const customerId = searchParams.get('id');
  
  if (!customerId) {
    return NextResponse.json({ error: 'Customer ID is required' }, { status: 400 });
  }
  
  try {
    const success = await deleteCustomer(customerId);
    if (success) {
      return NextResponse.json({ message: 'Customer deleted successfully' });
    } else {
      return NextResponse.json({ error: 'Failed to delete customer' }, { status: 404 });
    }
  } catch (error) {
    console.error('Error deleting customer:', error);
    return NextResponse.json(
      { error: 'Failed to delete customer' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'sales', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'sales', action: 'create' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'sales', action: 'edit' } });
export const DELETE = withAuth(handleDelete as any, { permission: { module: 'sales', action: 'delete' } });
export const PATCH = withAuth(handlePatch as any, { permission: { module: 'sales', action: 'edit' } });
