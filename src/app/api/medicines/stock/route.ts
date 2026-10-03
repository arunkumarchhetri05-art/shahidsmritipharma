import { NextResponse } from 'next/server';
import { updateStock } from '@/lib/db/medicines';
import { withAuth } from '@/lib/auth-middleware';

// PATCH /api/medicines/stock - Update medicine stock
export const PATCH = withAuth(
  async (request: Request, { user }) => {
    try {
      const { medicineId, newStock, reason } = await request.json();

      if (!medicineId || newStock === undefined) {
        return NextResponse.json(
          { error: 'Medicine ID and new stock are required' },
          { status: 400 }
        );
      }

      const success = await updateStock(
        medicineId, 
        Number(newStock), 
        reason || 'Stock adjustment via /api/medicines/stock', 
        user?.name || user?.id || 'SYSTEM'
      );
      if (success) {
        return NextResponse.json({ message: 'Stock updated successfully' });
      } else {
        return NextResponse.json(
          { error: 'Medicine not found' },
          { status: 404 }
        );
      }
    } catch (error: any) {
      console.error('Error updating stock:', error);
      const isPeriodLocked = error?.code === 'PERIOD_LOCKED' || error?.message?.includes('Fiscal period is locked');
      return NextResponse.json(
        { error: error?.message || 'Failed to update stock', code: error?.code },
        { status: isPeriodLocked ? 409 : 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'edit' } }
);