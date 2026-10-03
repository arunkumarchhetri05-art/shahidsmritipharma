import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { getProfitAndLoss, initializeAccountingTables } from '@/lib/db/accounting';

async function handleGet() {
  try {
    await initializeAccountingTables();
    const pl = await getProfitAndLoss();
    return NextResponse.json(pl);
  } catch (error) {
    console.error('Failed to get profit and loss statement:', error);
    return NextResponse.json({ error: 'Failed to get profit and loss' }, { status: 500 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'reports', action: 'view' } });
