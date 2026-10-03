import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { getAccountLedger, initializeAccountingTables } from '@/lib/db/accounting';

async function handleGet(request: Request) {
  try {
    await initializeAccountingTables();
    const { searchParams } = new URL(request.url);
    const accountCode = searchParams.get('accountCode');

    if (!accountCode) {
      return NextResponse.json({ error: 'accountCode parameter is required' }, { status: 400 });
    }

    const ledger = await getAccountLedger(accountCode);
    return NextResponse.json(ledger);
  } catch (error) {
    console.error('Failed to get ledger:', error);
    return NextResponse.json({ error: 'Failed to get ledger' }, { status: 500 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'reports', action: 'view' } });
