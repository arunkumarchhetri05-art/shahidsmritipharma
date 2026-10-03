import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getBatchesByMedicineId,
  getBatchesByFIFO,
  getBatchesByFEFO,
  addBatchToInventory,
  updateBatchQuantity
} from '@/lib/db/batch-inventory';

// GET /api/batch-inventory - Get batches for a medicine
async function handleGet(request: Request) {
  const { searchParams } = new URL(request.url);
  const medicineId = searchParams.get('medicineId');
  const sortMethod = searchParams.get('sort') || 'fifo';
  
  if (!medicineId) {
    return NextResponse.json({ error: 'Medicine ID is required' }, { status: 400 });
  }
  
  try {
    let batches;
    switch (sortMethod) {
      case 'fifo':
        batches = await getBatchesByFIFO(medicineId);
        break;
      case 'fefo':
        batches = await getBatchesByFEFO(medicineId);
        break;
      default:
        batches = await getBatchesByMedicineId(medicineId);
    }
    
    return NextResponse.json(batches);
  } catch (error) {
    console.error('Error fetching batches:', error);
    return NextResponse.json(
      { error: 'Failed to fetch batches' }, 
      { status: 500 }
    );
  }
}

// POST /api/batch-inventory - Add a new batch
async function handlePost(request: Request) {
  try {
    const batchData = await request.json();
    const batch = await addBatchToInventory(batchData);
    return NextResponse.json(batch, { status: 201 });
  } catch (error) {
    console.error('Error adding batch:', error);
    return NextResponse.json(
      { error: 'Failed to add batch' }, 
      { status: 500 }
    );
  }
}

// PUT /api/batch-inventory - Update batch quantity
async function handlePut(request: Request) {
  try {
    const { batchId, quantity } = await request.json();
    
    if (!batchId || quantity === undefined) {
      return NextResponse.json({ error: 'Batch ID and quantity are required' }, { status: 400 });
    }
    
    const success = await updateBatchQuantity(batchId, quantity);
    if (success) {
      return NextResponse.json({ message: 'Batch updated successfully' });
    } else {
      return NextResponse.json({ error: 'Failed to update batch' }, { status: 404 });
    }
  } catch (error) {
    console.error('Error updating batch:', error);
    return NextResponse.json(
      { error: 'Failed to update batch' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'inventory', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'inventory', action: 'create' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'inventory', action: 'edit' } });
