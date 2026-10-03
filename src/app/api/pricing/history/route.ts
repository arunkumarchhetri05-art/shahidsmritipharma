import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth-middleware';
import { getPriceHistory, getRecentPriceChanges } from '@/lib/db/price-history';

// GET /api/pricing/history - Fetch price and cost history for an item or recent changes
export const GET = withAuth(
  async (request: Request) => {
    try {
      const { searchParams } = new URL(request.url);
      const medicineId = searchParams.get('medicineId') || searchParams.get('itemId');
      const limit = parseInt(searchParams.get('limit') || '50', 10);

      if (medicineId) {
        const history = await getPriceHistory(medicineId, limit);
        return NextResponse.json({ success: true, data: history });
      }

      const recent = await getRecentPriceChanges(limit);
      return NextResponse.json({ success: true, data: recent });
    } catch (error: any) {
      console.error('Error fetching price history:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch price history' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'view' } }
);
