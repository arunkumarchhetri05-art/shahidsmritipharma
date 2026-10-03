import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getSeasonalAdjustments, 
  createSeasonalAdjustment, 
  updateSeasonalAdjustment, 
  deleteSeasonalAdjustment,
  getSeasonalDemandForecast,
  getHistoricalSeasonalPatterns
} from '@/lib/db/seasonal-adjustments';
import { v4 as uuidv4 } from 'uuid';

// GET /api/seasonal-adjustments - Get seasonal adjustments
async function handleGet(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action') || 'list';
    const category = searchParams.get('category') || undefined;
    
    switch (action) {
      case 'list':
        const adjustments = await getSeasonalAdjustments(category);
        return NextResponse.json(adjustments);
      
      case 'forecast':
        const forecast = await getSeasonalDemandForecast(category);
        return NextResponse.json(forecast);
      
      case 'patterns':
        const patterns = await getHistoricalSeasonalPatterns();
        return NextResponse.json(patterns);
      
      default:
        return NextResponse.json(
          { error: 'Invalid action' }, 
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Error fetching seasonal adjustments:', error);
    return NextResponse.json(
      { error: 'Failed to fetch seasonal adjustments' }, 
      { status: 500 }
    );
  }
}

// POST /api/seasonal-adjustments - Create a new seasonal adjustment
async function handlePost(request: Request) {
  try {
    const body = await request.json();
    
    const adjustment = await createSeasonalAdjustment({
      category: body.category,
      month: body.month,
      adjustmentFactor: body.adjustmentFactor,
      isActive: body.isActive !== undefined ? body.isActive : true
    });
    
    return NextResponse.json(adjustment, { status: 201 });
  } catch (error) {
    console.error('Error creating seasonal adjustment:', error);
    return NextResponse.json(
      { error: 'Failed to create seasonal adjustment' }, 
      { status: 500 }
    );
  }
}

// PUT /api/seasonal-adjustments/:id - Update a seasonal adjustment
async function handlePut(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();
    
    if (!id) {
      return NextResponse.json(
        { error: 'Adjustment ID is required' }, 
        { status: 400 }
      );
    }
    
    const body = await request.json();
    
    const adjustment = await updateSeasonalAdjustment(id, {
      category: body.category,
      month: body.month,
      adjustmentFactor: body.adjustmentFactor,
      isActive: body.isActive
    });
    
    if (!adjustment) {
      return NextResponse.json(
        { error: 'Seasonal adjustment not found' }, 
        { status: 404 }
      );
    }
    
    return NextResponse.json(adjustment);
  } catch (error) {
    console.error('Error updating seasonal adjustment:', error);
    return NextResponse.json(
      { error: 'Failed to update seasonal adjustment' }, 
      { status: 500 }
    );
  }
}

// DELETE /api/seasonal-adjustments/:id - Delete a seasonal adjustment
async function handleDelete(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();
    
    if (!id) {
      return NextResponse.json(
        { error: 'Adjustment ID is required' }, 
        { status: 400 }
      );
    }
    
    const deleted = await deleteSeasonalAdjustment(id);
    
    if (!deleted) {
      return NextResponse.json(
        { error: 'Seasonal adjustment not found' }, 
        { status: 404 }
      );
    }
    
    return NextResponse.json({ message: 'Seasonal adjustment deleted successfully' });
  } catch (error) {
    console.error('Error deleting seasonal adjustment:', error);
    return NextResponse.json(
      { error: 'Failed to delete seasonal adjustment' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'inventory', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'inventory', action: 'edit' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'inventory', action: 'edit' } });
export const DELETE = withAuth(handleDelete as any, { permission: { module: 'inventory', action: 'delete' } });
