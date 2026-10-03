import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth-middleware';
import { closeFiscalYear } from '@/lib/db/fiscal-years';

// POST /api/fiscal-years/[id]/close - Close & lock fiscal period (Admin only)
export const POST = withAuth(
  async (request: Request, context: { user: any; params?: any }) => {
    try {
      const user = context.user;
      if (user?.role !== 'admin') {
        return NextResponse.json(
          { success: false, error: 'Forbidden: Only administrators can close and lock fiscal periods' },
          { status: 403 }
        );
      }

      const id = context.params?.id;

      const closed = await closeFiscalYear(
        id, 
        user.id || 'admin', 
        user.name || user.email || 'Administrator'
      );

      return NextResponse.json({
        success: true,
        data: closed,
        message: `Fiscal period "${closed.name}" has been closed and locked. Backdated transactions into this period are now prohibited.`,
      });
    } catch (error: any) {
      console.error('Error closing fiscal period:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to close fiscal period' },
        { status: 400 }
      );
    }
  },
  { permission: { module: 'settings', action: 'edit' } }
);
