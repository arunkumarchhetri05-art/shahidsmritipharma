import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { getTrialBalance, initializeAccountingTables } from '@/lib/db/accounting';

async function handleGet() {
  try {
    await initializeAccountingTables();
    const trialBalance = await getTrialBalance();
    return NextResponse.json(trialBalance);
  } catch (error) {
    console.error('Failed to get trial balance:', error);
    return NextResponse.json({ error: 'Failed to get trial balance' }, { status: 500 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'reports', action: 'view' } });
