import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAllAccountsReceivable,
  getAccountReceivableById,
  getAccountsReceivableByCustomer,
  createAccountReceivable,
  updateAccountReceivable,
  deleteAccountReceivable,
  getOverdueAccountsReceivable
} from '@/lib/db/accounts';
import { 
  getAllAccountsPayable,
  getAccountPayableById,
  getAccountsPayableBySupplier,
  createAccountPayable,
  updateAccountPayable,
  deleteAccountPayable,
  getOverdueAccountsPayable
} from '@/lib/db/accounts';

// GET /api/accounts - Get accounts receivable or payable
async function handleGet(request: Request) {
  const { searchParams } = new URL(request.url);
  const accountType = searchParams.get('type'); // 'receivable' or 'payable'
  const accountId = searchParams.get('id');
  const customerId = searchParams.get('customerId');
  const supplierId = searchParams.get('supplierId');
  const action = searchParams.get('action');
  
  try {
    if (accountType === 'receivable') {
      if (accountId) {
        const account = await getAccountReceivableById(accountId);
        if (account) {
          return NextResponse.json(account);
        } else {
          return NextResponse.json({ error: 'Account not found' }, { status: 404 });
        }
      } else if (customerId) {
        const accounts = await getAccountsReceivableByCustomer(customerId);
        return NextResponse.json(accounts);
      } else if (action === 'overdue') {
        const accounts = await getOverdueAccountsReceivable();
        return NextResponse.json(accounts);
      } else {
        const accounts = await getAllAccountsReceivable();
        return NextResponse.json(accounts);
      }
    } else if (accountType === 'payable') {
      if (accountId) {
        const account = await getAccountPayableById(accountId);
        if (account) {
          return NextResponse.json(account);
        } else {
          return NextResponse.json({ error: 'Account not found' }, { status: 404 });
        }
      } else if (supplierId) {
        const accounts = await getAccountsPayableBySupplier(supplierId);
        return NextResponse.json(accounts);
      } else if (action === 'overdue') {
        const accounts = await getOverdueAccountsPayable();
        return NextResponse.json(accounts);
      } else {
        const accounts = await getAllAccountsPayable();
        return NextResponse.json(accounts);
      }
    } else {
      return NextResponse.json({ error: 'Account type is required' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error fetching accounts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch accounts' }, 
      { status: 500 }
    );
  }
}

// POST /api/accounts - Create a new account
async function handlePost(request: Request) {
  try {
    const accountData = await request.json();
    const { type } = accountData;
    
    if (type === 'receivable') {
      const account = await createAccountReceivable(accountData);
      return NextResponse.json(account, { status: 201 });
    } else if (type === 'payable') {
      const account = await createAccountPayable(accountData);
      return NextResponse.json(account, { status: 201 });
    } else {
      return NextResponse.json({ error: 'Invalid account type' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error creating account:', error);
    return NextResponse.json(
      { error: 'Failed to create account' }, 
      { status: 500 }
    );
  }
}

// PUT /api/accounts - Update an account
async function handlePut(request: Request) {
  try {
    const accountData = await request.json();
    const { type } = accountData;
    
    if (type === 'receivable') {
      const account = await updateAccountReceivable(accountData);
      return NextResponse.json(account);
    } else if (type === 'payable') {
      const account = await updateAccountPayable(accountData);
      return NextResponse.json(account);
    } else {
      return NextResponse.json({ error: 'Invalid account type' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error updating account:', error);
    return NextResponse.json(
      { error: 'Failed to update account' }, 
      { status: 500 }
    );
  }
}

// DELETE /api/accounts - Delete an account
async function handleDelete(request: Request) {
  const { searchParams } = new URL(request.url);
  const accountId = searchParams.get('id');
  const type = searchParams.get('type');
  
  if (!accountId || !type) {
    return NextResponse.json({ error: 'Account ID and type are required' }, { status: 400 });
  }
  
  try {
    let success;
    if (type === 'receivable') {
      success = await deleteAccountReceivable(accountId);
    } else if (type === 'payable') {
      success = await deleteAccountPayable(accountId);
    } else {
      return NextResponse.json({ error: 'Invalid account type' }, { status: 400 });
    }
    
    if (success) {
      return NextResponse.json({ message: 'Account deleted successfully' });
    } else {
      return NextResponse.json({ error: 'Failed to delete account' }, { status: 404 });
    }
  } catch (error) {
    console.error('Error deleting account:', error);
    return NextResponse.json(
      { error: 'Failed to delete account' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'reports', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'reports', action: 'create' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'reports', action: 'edit' } });
export const DELETE = withAuth(handleDelete as any, { permission: { module: 'reports', action: 'delete' } });
