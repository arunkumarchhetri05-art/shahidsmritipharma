import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAllPricingTiers, 
  createPricingTier, 
  updatePricingTier, 
  deletePricingTier 
} from '@/lib/db/pricing';

// GET /api/pricing/tiers
async function handleGet() {
  try {
    const tiers = await getAllPricingTiers();
    return NextResponse.json({ success: true, data: tiers });
  } catch (error: any) {
    console.error('Error fetching pricing tiers:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch pricing tiers' }, { status: 500 });
  }
}

// POST /api/pricing/tiers
async function handlePost(request: Request, user: any) {
  try {
    const body = await request.json();
    const { name, code, description, discountPercentage, discountType, isDefault } = body;

    if (!name || !code) {
      return NextResponse.json({ error: 'Tier name and code are required' }, { status: 400 });
    }

    const created = await createPricingTier(
      { name, code, description, discountPercentage: Number(discountPercentage) || 0, discountType, isDefault },
      user?.userId || 'admin',
      user?.name || 'Administrator'
    );

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating pricing tier:', error);
    return NextResponse.json({ error: error.message || 'Failed to create pricing tier' }, { status: 500 });
  }
}

// PUT /api/pricing/tiers
async function handlePut(request: Request, user: any) {
  try {
    const body = await request.json();
    const { id, name, code, description, discountPercentage, discountType, isDefault } = body;

    if (!id) {
      return NextResponse.json({ error: 'Tier ID is required' }, { status: 400 });
    }

    const updated = await updatePricingTier(
      id,
      { name, code, description, discountPercentage, discountType, isDefault },
      user?.userId || 'admin',
      user?.name || 'Administrator'
    );

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    console.error('Error updating pricing tier:', error);
    return NextResponse.json({ error: error.message || 'Failed to update pricing tier' }, { status: 500 });
  }
}

// DELETE /api/pricing/tiers?id=xxx
async function handleDelete(request: Request, user: any) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Tier ID is required' }, { status: 400 });
    }

    const deleted = await deletePricingTier(
      id,
      user?.userId || 'admin',
      user?.name || 'Administrator'
    );

    if (!deleted) {
      return NextResponse.json({ error: 'Pricing tier not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Pricing tier deleted' });
  } catch (error: any) {
    console.error('Error deleting pricing tier:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete pricing tier' }, { status: 400 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'settings', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'settings', action: 'edit' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'settings', action: 'edit' } });
export const DELETE = withAuth(handleDelete as any, { permission: { module: 'settings', action: 'edit' } });
