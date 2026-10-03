import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { getAllVouchers, createJournalVoucher, initializeAccountingTables } from '@/lib/db/accounting';

async function handleGet(request: Request) {
  try {
    await initializeAccountingTables();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    
    let vouchers = await getAllVouchers();
    if (type && type !== 'ALL') {
      vouchers = vouchers.filter(v => v.voucherType === type);
    }
    
    return NextResponse.json(vouchers);
  } catch (error) {
    console.error('Failed to get vouchers:', error);
    return NextResponse.json({ error: 'Failed to get vouchers' }, { status: 500 });
  }
}

async function handlePost(request: Request) {
  try {
    const data = await request.json();
    const { voucherNumber, voucherType, date, narration, totalAmount, entries } = data;

    if (!voucherType || !entries || !Array.isArray(entries) || entries.length === 0) {
      return NextResponse.json({ error: 'Invalid voucher data' }, { status: 400 });
    }

    const voucher = await createJournalVoucher({
      voucherNumber: voucherNumber || `VCH-${Date.now().toString().slice(-6)}`,
      voucherType,
      date: date || new Date().toISOString(),
      narration: narration || '',
      totalAmount: Number(totalAmount) || 0,
      createdBy: 'Admin',
      entries,
    });

    return NextResponse.json({ success: true, voucherId: voucher.id });
  } catch (error) {
    console.error('Failed to create voucher:', error);
    return NextResponse.json({ error: 'Failed to create voucher' }, { status: 500 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'reports', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'reports', action: 'create' } });
