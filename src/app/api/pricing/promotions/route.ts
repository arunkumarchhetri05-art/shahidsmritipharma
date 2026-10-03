import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAllPromotions, 
  createPromotion, 
  updatePromotion, 
  deletePromotion 
} from '@/lib/db/pricing';

// GET /api/pricing/promotions
async function handleGet() {
  try {
    const promotions = await getAllPromotions();
    return NextResponse.json({ success: true, data: promotions });
  } catch (error: any) {
    console.error('Error fetching promotions:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch promotions' }, { status: 500 });
  }
}

// POST /api/pricing/promotions
async function handlePost(request: Request, user: any) {
  try {
    const body = await request.json();
    const { name, code, scope, itemId, categoryId, discountType, discountValue, startDate, endDate, isActive } = body;

    if (!name || !startDate || !endDate || discountValue === undefined) {
      return NextResponse.json({ error: 'Name, start date, end date, and discount value are required' }, { status: 400 });
    }

    const created = await createPromotion(
      {
        name,
        code,
        scope: scope || 'ITEM',
        itemId,
        categoryId,
        discountType: discountType || 'PERCENTAGE',
        discountValue: Number(discountValue),
        startDate,
        endDate,
        isActive: isActive ?? true
      },
      user?.userId || 'admin',
      user?.name || 'Administrator'
    );

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating promotion:', error);
    return NextResponse.json({ error: error.message || 'Failed to create promotion' }, { status: 500 });
  }
}

// PUT /api/pricing/promotions
async function handlePut(request: Request, user: any) {
  try {
    const body = await request.json();
    const { id, name, code, scope, itemId, categoryId, discountType, discountValue, startDate, endDate, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: 'Promotion ID is required' }, { status: 400 });
    }

    const updated = await updatePromotion(
      id,
      {
        name,
        code,
        scope,
        itemId,
        categoryId,
        discountType,
        discountValue: discountValue !== undefined ? Number(discountValue) : undefined,
        startDate,
        endDate,
        isActive
      },
      user?.userId || 'admin',
      user?.name || 'Administrator'
    );

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    console.error('Error updating promotion:', error);
    return NextResponse.json({ error: error.message || 'Failed to update promotion' }, { status: 500 });
  }
}

// DELETE /api/pricing/promotions?id=xxx
async function handleDelete(request: Request, user: any) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Promotion ID is required' }, { status: 400 });
    }

    const deleted = await deletePromotion(
      id,
      user?.userId || 'admin',
      user?.name || 'Administrator'
    );

    if (!deleted) {
      return NextResponse.json({ error: 'Promotion not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Promotion deleted' });
  } catch (error: any) {
    console.error('Error deleting promotion:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete promotion' }, { status: 400 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'settings', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'settings', action: 'edit' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'settings', action: 'edit' } });
export const DELETE = withAuth(handleDelete as any, { permission: { module: 'settings', action: 'edit' } });
