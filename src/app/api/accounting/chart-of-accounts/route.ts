import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { getChartOfAccounts, initializeAccountingTables } from '@/lib/db/accounting';
import { pool } from '@/lib/db';

async function handleGet() {
  try {
    await initializeAccountingTables();
    const accounts = await getChartOfAccounts();
    return NextResponse.json(accounts);
  } catch (error) {
    console.error('Failed to get chart of accounts:', error);
    return NextResponse.json({ error: 'Failed to get chart of accounts' }, { status: 500 });
  }
}

async function handlePost(request: Request) {
  try {
    const data = await request.json();
    const { code, name, category, subCategory, normalBalance, description } = data;
    
    if (!code || !name || !category || !normalBalance) {
      return NextResponse.json({ error: 'Missing required account fields' }, { status: 400 });
    }

    const client = await pool.connect();
    try {
      await client.query(
        `INSERT INTO accounts_chart (code, name, category, sub_category, normal_balance, description, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, TRUE)
         ON CONFLICT (code) DO UPDATE SET
           name = EXCLUDED.name,
           category = EXCLUDED.category,
           sub_category = EXCLUDED.sub_category,
           normal_balance = EXCLUDED.normal_balance,
           description = EXCLUDED.description`,
        [code, name, category, subCategory || '', normalBalance, description || '']
      );
      return NextResponse.json({ success: true, message: 'Account saved successfully' });
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Failed to save account:', error);
    return NextResponse.json({ error: 'Failed to save account' }, { status: 500 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'reports', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'reports', action: 'create' } });
