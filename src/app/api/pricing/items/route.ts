import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getItemTierPrices, 
  setItemTierPrice, 
  removeItemTierPrice 
} from '@/lib/db/pricing';

// GET /api/pricing/items?itemId=xxx
async function handleGet(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const itemId = searchParams.get('itemId');

    if (!itemId) {
      return NextResponse.json({ error: 'itemId is required' }, { status: 400 });
    }

    const prices = await getItemTierPrices(itemId);
    return NextResponse.json({ success: true, data: prices });
  } catch (error: any) {
    console.error('Error fetching item tier prices:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch item tier prices' }, { status: 500 });
  }
}

// PUT /api/pricing/items
async function handlePut(request: Request) {
  try {
    const body = await request.json();
    const { itemId, tierId, price, remove } = body;

    if (!itemId || !tierId) {
      return NextResponse.json({ error: 'itemId and tierId are required' }, { status: 400 });
    }

    if (remove) {
      await removeItemTierPrice(itemId, tierId);
      return NextResponse.json({ success: true, message: 'Item tier price removed' });
    }

    if (price === undefined || price === null || isNaN(Number(price))) {
      return NextResponse.json({ error: 'Valid price is required' }, { status: 400 });
    }

    const updated = await setItemTierPrice(itemId, tierId, Number(price));
    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    console.error('Error updating item tier price:', error);
    return NextResponse.json({ error: error.message || 'Failed to update item tier price' }, { status: 500 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'settings', action: 'view' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'settings', action: 'edit' } });
