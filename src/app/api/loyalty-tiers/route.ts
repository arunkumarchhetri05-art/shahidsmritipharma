import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAllLoyaltyTiers, 
  getLoyaltyTierById, 
  createLoyaltyTier, 
  updateLoyaltyTier 
} from '@/lib/db/customer-management';

// GET /api/loyalty-tiers - Get all loyalty tiers
async function handleGet(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (id) {
      const tier = await getLoyaltyTierById(id);
      if (!tier) {
        return NextResponse.json(
          { error: 'Loyalty tier not found' }, 
          { status: 404 }
        );
      }
      return NextResponse.json(tier);
    } else {
      const tiers = await getAllLoyaltyTiers();
      return NextResponse.json(tiers);
    }
  } catch (error) {
    console.error('Error fetching loyalty tiers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch loyalty tiers' }, 
      { status: 500 }
    );
  }
}

// POST /api/loyalty-tiers - Create a new loyalty tier
async function handlePost(request: Request) {
  try {
    const body = await request.json();
    
    const tier = await createLoyaltyTier({
      name: body.name,
      minSpent: body.minSpent || 0,
      minPurchases: body.minPurchases || 0,
      discountRate: body.discountRate || 0,
      pointsMultiplier: body.pointsMultiplier || 1,
      benefits: body.benefits,
      isActive: body.isActive !== undefined ? body.isActive : true
    });
    
    return NextResponse.json(tier, { status: 201 });
  } catch (error) {
    console.error('Error creating loyalty tier:', error);
    return NextResponse.json(
      { error: 'Failed to create loyalty tier' }, 
      { status: 500 }
    );
  }
}

// PUT /api/loyalty-tiers/:id - Update a loyalty tier
async function handlePut(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();
    
    if (!id) {
      return NextResponse.json(
        { error: 'Loyalty tier ID is required' }, 
        { status: 400 }
      );
    }
    
    const body = await request.json();
    
    const tier = await updateLoyaltyTier(id, {
      name: body.name,
      minSpent: body.minSpent,
      minPurchases: body.minPurchases,
      discountRate: body.discountRate,
      pointsMultiplier: body.pointsMultiplier,
      benefits: body.benefits,
      isActive: body.isActive
    });
    
    if (!tier) {
      return NextResponse.json(
        { error: 'Loyalty tier not found' }, 
        { status: 404 }
      );
    }
    
    return NextResponse.json(tier);
  } catch (error) {
    console.error('Error updating loyalty tier:', error);
    return NextResponse.json(
      { error: 'Failed to update loyalty tier' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'sales', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'sales', action: 'edit' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'sales', action: 'edit' } });
