import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth-middleware';
import { carryForwardOpeningBalances } from '@/lib/db/fiscal-years';

// POST /api/fiscal-years/[id]/carry-forward - Carry forward opening balances (Admin only)
export const POST = withAuth(
  async (request: Request, context: { user: any; params?: any }) => {
    try {
      const user = context.user;
      if (user?.role !== 'admin') {
        return NextResponse.json(
          { success: false, error: 'Forbidden: Only administrators can carry forward opening balances' },
          { status: 403 }
        );
      }

      const fromFiscalYearId = context.params?.id;

      const body = await request.json();
      const toFiscalYearId = body.toFiscalYearId;

      if (!toFiscalYearId) {
        return NextResponse.json(
          { success: false, error: 'Target fiscal year ID (toFiscalYearId) is required' },
          { status: 400 }
        );
      }

      const result = await carryForwardOpeningBalances(
        fromFiscalYearId,
        toFiscalYearId,
        user.id || 'admin',
        user.name || user.email || 'Administrator'
      );

      return NextResponse.json({
        success: true,
        data: result,
        message: `Successfully carried forward opening balances from ${result.fromFiscalYear} to ${result.toFiscalYear}. Created opening balance journal voucher.`,
      });
    } catch (error: any) {
      console.error('Error carrying forward opening balances:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to carry forward opening balances' },
        { status: 400 }
      );
    }
  },
  { permission: { module: 'settings', action: 'edit' } }
);
