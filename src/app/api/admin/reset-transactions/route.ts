import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth-middleware';
import { getTransactionCounts, resetTransactions } from '@/lib/db/reset-transactions';

const PERMISSION = { permission: { module: 'production_reset', action: 'execute' } } as const;

// GET → how many transactions would be removed (preview)
export async function GET(request: Request) {
  const auth = await authenticateRequest(request, PERMISSION);
  if (!('user' in auth)) return auth;
  try {
    return NextResponse.json({ success: true, data: await getTransactionCounts() });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}

// POST { confirm: "RESET" } → delete all transactions, restore opening stock, restart numbering
export async function POST(request: Request) {
  const auth = await authenticateRequest(request, PERMISSION);
  if (!('user' in auth)) return auth;

  const body = await request.json().catch(() => ({}));
  if (body?.confirm !== 'RESET') {
    return NextResponse.json({ success: false, error: 'Type RESET to confirm.' }, { status: 400 });
  }

  try {
    const result = await resetTransactions({
      id: auth.user.id,
      name: auth.user.name || auth.user.email,
    });
    return NextResponse.json({ success: true, data: result });
  } catch (e: any) {
    console.error('Reset transactions failed (rolled back):', e);
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}
