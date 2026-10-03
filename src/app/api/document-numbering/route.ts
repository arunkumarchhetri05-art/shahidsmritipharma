import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAllDocumentNumberingConfigs, 
  updateDocumentNumberingConfig 
} from '@/lib/db/document-numbering';

// GET /api/document-numbering?branchId=main
async function handleGet(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const branchId = searchParams.get('branchId') || 'main';
    const configs = await getAllDocumentNumberingConfigs(branchId);
    return NextResponse.json({ success: true, data: configs });
  } catch (error: any) {
    console.error('Error fetching document numbering configs:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch numbering configs' }, { status: 500 });
  }
}

// PUT /api/document-numbering
async function handlePut(request: Request, user: any) {
  try {
    const body = await request.json();
    const { id, prefix, startingNumber, paddingDigits, resetOnFiscalYear, currentNumber } = body;

    if (!id) {
      return NextResponse.json({ error: 'Configuration ID is required' }, { status: 400 });
    }

    const updated = await updateDocumentNumberingConfig(
      id,
      { prefix, startingNumber, paddingDigits, resetOnFiscalYear, currentNumber },
      user?.userId || 'admin',
      user?.name || 'Administrator'
    );

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    console.error('Error updating document numbering config:', error);
    return NextResponse.json({ error: error.message || 'Failed to update numbering config' }, { status: 500 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'settings', action: 'view' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'settings', action: 'edit' } });
