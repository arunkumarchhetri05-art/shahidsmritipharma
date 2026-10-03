import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAllLocations,
  getLocationById,
  createLocation,
  updateLocation,
  deleteLocation,
  getActiveLocations,
  getStockByLocation,
  transferStock
} from '@/lib/db/locations';

// GET /api/locations - Get all locations or a specific location
async function handleGet(request: Request) {
  const { searchParams } = new URL(request.url);
  const locationId = searchParams.get('id');
  const activeOnly = searchParams.get('activeOnly') === 'true';
  const stockForLocation = searchParams.get('stockForLocation');
  
  try {
    if (locationId) {
      const location = await getLocationById(locationId);
      if (location) {
        return NextResponse.json(location);
      } else {
        return NextResponse.json({ error: 'Location not found' }, { status: 404 });
      }
    } else if (stockForLocation) {
      const stock = await getStockByLocation(stockForLocation);
      return NextResponse.json(stock);
    } else if (activeOnly) {
      const locations = await getActiveLocations();
      return NextResponse.json(locations);
    } else {
      const locations = await getAllLocations();
      return NextResponse.json(locations);
    }
  } catch (error) {
    console.error('Error fetching locations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch locations' }, 
      { status: 500 }
    );
  }
}

// POST /api/locations - Create a new location or transfer stock
async function handlePost(request: Request, { user }: { user?: any } = {}) {
  try {
    const body = await request.json();

    if (body.action === 'transfer' || (body.medicineId && body.fromLocation && body.toLocation)) {
      const success = await transferStock(
        body.medicineId,
        body.fromLocation,
        body.toLocation,
        Number(body.quantity),
        user?.name || user?.username || user?.id || 'SYSTEM'
      );
      return NextResponse.json({ success, message: 'Stock transferred successfully' });
    }

    const location = await createLocation(body);
    return NextResponse.json(location, { status: 201 });
  } catch (error: any) {
    console.error('Error in POST /api/locations:', error);
    const isPeriodLocked = error?.code === 'PERIOD_LOCKED' || error?.message?.includes('Fiscal period is locked');
    return NextResponse.json(
      { error: error?.message || 'Failed to process location request', code: error?.code }, 
      { status: isPeriodLocked ? 409 : 500 }
    );
  }
}

// PUT /api/locations - Update a location
async function handlePut(request: Request) {
  try {
    const locationData = await request.json();
    const location = await updateLocation(locationData);
    return NextResponse.json(location);
  } catch (error) {
    console.error('Error updating location:', error);
    return NextResponse.json(
      { error: 'Failed to update location' }, 
      { status: 500 }
    );
  }
}

// DELETE /api/locations - Delete a location
async function handleDelete(request: Request) {
  const { searchParams } = new URL(request.url);
  const locationId = searchParams.get('id');
  
  if (!locationId) {
    return NextResponse.json({ error: 'Location ID is required' }, { status: 400 });
  }
  
  try {
    const success = await deleteLocation(locationId);
    if (success) {
      return NextResponse.json({ message: 'Location deleted successfully' });
    } else {
      return NextResponse.json({ error: 'Failed to delete location' }, { status: 404 });
    }
  } catch (error) {
    console.error('Error deleting location:', error);
    return NextResponse.json(
      { error: 'Failed to delete location' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'inventory', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'inventory', action: 'create' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'inventory', action: 'edit' } });
export const DELETE = withAuth(handleDelete as any, { permission: { module: 'inventory', action: 'delete' } });
