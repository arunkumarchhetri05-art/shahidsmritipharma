import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { getBalanceSheet, initializeAccountingTables } from '@/lib/db/accounting';

async function handleGet() {
  try {
    await initializeAccountingTables();
    const balanceSheet = await getBalanceSheet();
    return NextResponse.json(balanceSheet);
  } catch (error) {
    console.error('Failed to get balance sheet:', error);
    return NextResponse.json({ error: 'Failed to get balance sheet' }, { status: 500 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'reports', action: 'view' } });
