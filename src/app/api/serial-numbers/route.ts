import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  addSerialNumber,
  addSerialNumbers,
  getSerialNumbersByMedicineId,
  getSerialNumbersByStatus,
  getSerialNumberBySerial,
  updateSerialNumberStatus,
  deleteSerialNumber,
  getAvailableSerialNumbers,
  markSerialNumbersAsSold
} from '@/lib/db/serial-numbers';

// GET /api/serial-numbers - Get serial numbers
async function handleGet(request: Request) {
  const { searchParams } = new URL(request.url);
  const medicineId = searchParams.get('medicineId');
  const status = searchParams.get('status');
  const serialNumber = searchParams.get('serialNumber');
  
  try {
    if (serialNumber) {
      const serial = await getSerialNumberBySerial(serialNumber);
      if (serial) {
        return NextResponse.json(serial);
      } else {
        return NextResponse.json({ error: 'Serial number not found' }, { status: 404 });
      }
    } else if (medicineId) {
      const serials = await getSerialNumbersByMedicineId(medicineId);
      return NextResponse.json(serials);
    } else if (status) {
      const serials = await getSerialNumbersByStatus(status);
      return NextResponse.json(serials);
    } else {
      return NextResponse.json({ error: 'Missing required parameter' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error fetching serial numbers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch serial numbers' }, 
      { status: 500 }
    );
  }
}

// POST /api/serial-numbers - Add new serial number(s)
async function handlePost(request: Request) {
  try {
    const data = await request.json();
    
    // Check if it's a bulk insert
    if (Array.isArray(data)) {
      const serials = await addSerialNumbers(data);
      return NextResponse.json(serials, { status: 201 });
    } else {
      // Single serial number insert
      const serial = await addSerialNumber(data);
      return NextResponse.json(serial, { status: 201 });
    }
  } catch (error) {
    console.error('Error adding serial number:', error);
    return NextResponse.json(
      { error: 'Failed to add serial number' }, 
      { status: 500 }
    );
  }
}

// PUT /api/serial-numbers - Update serial number status
async function handlePut(request: Request) {
  try {
    const { id, status, saleId, soldDate } = await request.json();
    
    if (!id || !status) {
      return NextResponse.json({ error: 'ID and status are required' }, { status: 400 });
    }
    
    const success = await updateSerialNumberStatus(id, status, saleId, soldDate);
    if (success) {
      return NextResponse.json({ message: 'Serial number updated successfully' });
    } else {
      return NextResponse.json({ error: 'Failed to update serial number' }, { status: 404 });
    }
  } catch (error) {
    console.error('Error updating serial number:', error);
    return NextResponse.json(
      { error: 'Failed to update serial number' }, 
      { status: 500 }
    );
  }
}

// DELETE /api/serial-numbers - Delete serial number
async function handleDelete(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  
  if (!id) {
    return NextResponse.json({ error: 'ID is required' }, { status: 400 });
  }
  
  try {
    const success = await deleteSerialNumber(id);
    if (success) {
      return NextResponse.json({ message: 'Serial number deleted successfully' });
    } else {
      return NextResponse.json({ error: 'Failed to delete serial number' }, { status: 404 });
    }
  } catch (error) {
    console.error('Error deleting serial number:', error);
    return NextResponse.json(
      { error: 'Failed to delete serial number' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'inventory', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'inventory', action: 'create' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'inventory', action: 'edit' } });
export const DELETE = withAuth(handleDelete as any, { permission: { module: 'inventory', action: 'delete' } });
