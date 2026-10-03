import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth-middleware';
import { reopenFiscalYear } from '@/lib/db/fiscal-years';

// POST /api/fiscal-years/[id]/reopen - Reopen a closed fiscal period (Admin only)
export const POST = withAuth(
  async (request: Request, context: { user: any; params?: any }) => {
    try {
      const user = context.user;
      if (user?.role !== 'admin') {
        return NextResponse.json(
          { success: false, error: 'Forbidden: Only administrators can reopen closed fiscal periods' },
          { status: 403 }
        );
      }

      const id = context.params?.id;

      const body = await request.json();
      const reason = body.reason;

      if (!reason || reason.trim().length < 5) {
        return NextResponse.json(
          { success: false, error: 'A detailed reason (minimum 5 characters) is required to reopen a closed fiscal period' },
          { status: 400 }
        );
      }

      const reopened = await reopenFiscalYear(
        id, 
        user.id || 'admin', 
        reason.trim(),
        user.name || user.email || 'Administrator'
      );

      return NextResponse.json({
        success: true,
        data: reopened,
        message: `Fiscal period "${reopened.name}" has been reopened. Action has been recorded in the audit trail.`,
      });
    } catch (error: any) {
      console.error('Error reopening fiscal period:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to reopen fiscal period' },
        { status: 400 }
      );
    }
  },
  { permission: { module: 'settings', action: 'edit' } }
);
