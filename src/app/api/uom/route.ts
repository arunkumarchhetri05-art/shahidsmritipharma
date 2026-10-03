import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getUOMConversionsByMedicineId, 
  getAllUOMConversions, 
  createUOMConversion, 
  deleteUOMConversion,
  setMedicineUOMConversions
} from '@/lib/db/uom';

// GET /api/uom - Get all or by medicineId
async function handleGet(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const medicineId = searchParams.get('medicineId');
    
    if (medicineId) {
      const conversions = await getUOMConversionsByMedicineId(medicineId);
      return NextResponse.json(conversions);
    }
    
    const conversions = await getAllUOMConversions();
    return NextResponse.json(conversions);
  } catch (error) {
    console.error('Error fetching UOM conversions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch UOM conversions' }, 
      { status: 500 }
    );
  }
}

// POST /api/uom - Create single or bulk set for a medicine
async function handlePost(request: Request) {
  try {
    const data = await request.json();
    
    // Check if bulk set payload { medicineId, conversions }
    if (data.medicineId && Array.isArray(data.conversions)) {
      const saved = await setMedicineUOMConversions(data.medicineId, data.conversions);
      return NextResponse.json(saved, { status: 200 });
    }
    
    // Single creation { medicineId, baseUom, packageUom, conversionFactor }
    if (!data.medicineId || !data.baseUom || !data.packageUom || !data.conversionFactor) {
      return NextResponse.json(
        { error: 'medicineId, baseUom, packageUom, and conversionFactor are required' }, 
        { status: 400 }
      );
    }
    
    const created = await createUOMConversion(data);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error('Error saving UOM conversion:', error);
    return NextResponse.json(
      { error: 'Failed to save UOM conversion' }, 
      { status: 500 }
    );
  }
}

// DELETE /api/uom?id=123
async function handleDelete(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const idStr = searchParams.get('id');
    
    if (!idStr) {
      return NextResponse.json(
        { error: 'Conversion ID is required' }, 
        { status: 400 }
      );
    }
    
    const id = parseInt(idStr, 10);
    const success = await deleteUOMConversion(id);
    if (success) {
      return NextResponse.json({ message: 'UOM conversion deleted successfully' });
    }
    return NextResponse.json({ error: 'UOM conversion not found' }, { status: 404 });
  } catch (error) {
    console.error('Error deleting UOM conversion:', error);
    return NextResponse.json(
      { error: 'Failed to delete UOM conversion' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'inventory', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'inventory', action: 'create' } });
export const DELETE = withAuth(handleDelete as any, { permission: { module: 'inventory', action: 'delete' } });
