import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { calculateEffectivePrice } from '@/lib/db/pricing';
import { getCustomerById } from '@/lib/db/customers';
import { getMedicineById } from '@/lib/db/medicines';

// POST /api/pricing/calculate
// Body: { item?: { id, price, category? }, itemId?: string, customerId?: string, tierId?: string, transactionDate?: string }
async function handlePost(request: Request) {
  try {
    const body = await request.json();
    const { item, itemId, customerId, tierId, transactionDate } = body;

    let targetItem = item;
    if (!targetItem && itemId) {
      const med = await getMedicineById(itemId);
      if (med) {
        targetItem = {
          id: med.id,
          name: med.name,
          price: med.price,
          category: med.category
        };
      }
    }

    if (!targetItem || !targetItem.id || targetItem.price === undefined) {
      return NextResponse.json({ error: 'Valid item or itemId with price is required' }, { status: 400 });
    }

    let resolvedTierId = tierId;
    if (!resolvedTierId && customerId) {
      const customer = await getCustomerById(customerId);
      if (customer?.pricingTierId) {
        resolvedTierId = customer.pricingTierId;
      }
    }

    const breakdown = await calculateEffectivePrice(
      targetItem,
      resolvedTierId || null,
      transactionDate || new Date()
    );

    return NextResponse.json({ success: true, data: breakdown, breakdown });
  } catch (error: any) {
    console.error('Error calculating effective price:', error);
    return NextResponse.json({ error: error.message || 'Failed to calculate price' }, { status: 500 });
  }
}

export const POST = withAuth(handlePost as any, { permission: { module: 'sales', action: 'view' } });
