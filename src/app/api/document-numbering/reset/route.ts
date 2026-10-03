import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { resetDocumentNumberingOnFiscalYear } from '@/lib/db/document-numbering';
import { getCurrentFiscalYear } from '@/lib/db/fiscal-years';

// POST /api/document-numbering/reset
async function handlePost(request: Request, user: any) {
  try {
    const body = await request.json().catch(() => ({}));
    const currentFY = await getCurrentFiscalYear();
    const fiscalYearId = body.fiscalYearId || currentFY?.id || 'manual_reset';

    const count = await resetDocumentNumberingOnFiscalYear(
      fiscalYearId,
      user?.userId || 'admin',
      user?.name || 'Administrator'
    );

    return NextResponse.json({
      success: true,
      message: `Successfully reset numbering sequence for ${count} document types configured with fiscal year reset.`,
      resetCount: count
    });
  } catch (error: any) {
    console.error('Error resetting document numbering:', error);
    return NextResponse.json({ error: error.message || 'Failed to reset numbering' }, { status: 500 });
  }
}

export const POST = withAuth(handlePost as any, { permission: { module: 'settings', action: 'edit' } });
