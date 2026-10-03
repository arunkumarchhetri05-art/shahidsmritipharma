import { NextResponse } from 'next/server';
import { 
  getAllMedicines, 
  getMedicineById, 
  createMedicine, 
  updateMedicine, 
  deleteMedicine, 
  updateStock
} from '@/lib/db/medicines';
import { withAuth } from '@/lib/auth-middleware';

// GET /api/medicines - Get all medicines
export const GET = withAuth(
  async () => {
    try {
      const medicines = await getAllMedicines();
      return NextResponse.json(medicines);
    } catch (error) {
      console.error('Error fetching medicines:', error);
      return NextResponse.json(
        { error: 'Failed to fetch medicines' }, 
        { status: 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'view' } }
);

// POST /api/medicines - Create a new medicine
export const POST = withAuth(
  async (request: Request) => {
    try {
      const medicineData = await request.json();
      const medicine = await createMedicine(medicineData);
      return NextResponse.json(medicine, { status: 201 });
    } catch (error) {
      console.error('Error creating medicine:', error);
      return NextResponse.json(
        { error: 'Failed to create medicine' }, 
        { status: 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'create' } }
);

// PUT /api/medicines - Update a medicine
export const PUT = withAuth(
  async (request: Request) => {
    try {
      const { searchParams } = new URL(request.url);
      const id = searchParams.get('id');
      
      if (!id) {
        return NextResponse.json(
          { error: 'Medicine ID is required' }, 
          { status: 400 }
        );
      }
      
      const medicineData = await request.json();
      const medicine = await updateMedicine({ ...medicineData, id });
      return NextResponse.json(medicine);
    } catch (error) {
      console.error('Error updating medicine:', error);
      return NextResponse.json(
        { error: 'Failed to update medicine' }, 
        { status: 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'edit' } }
);

// DELETE /api/medicines - Delete a medicine
export const DELETE = withAuth(
  async (request: Request) => {
    try {
      const { searchParams } = new URL(request.url);
      const id = searchParams.get('id');
      
      if (!id) {
        return NextResponse.json(
          { error: 'Medicine ID is required' }, 
          { status: 400 }
        );
      }
      
      const success = await deleteMedicine(id);
      if (success) {
        return NextResponse.json({ message: 'Medicine deleted successfully' });
      } else {
        return NextResponse.json(
          { error: 'Medicine not found' }, 
          { status: 404 }
        );
      }
    } catch (error) {
      console.error('Error deleting medicine:', error);
      return NextResponse.json(
        { error: 'Failed to delete medicine' }, 
        { status: 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'delete' } }
);

// PATCH /api/medicines - Update medicine stock
export const PATCH = withAuth(
  async (request: Request, { user }) => {
    try {
      const { medicineId, newStock, reason } = await request.json();
      
      if (!medicineId || newStock === undefined) {
        return NextResponse.json(
          { error: 'Medicine ID and new stock are required' }, 
          { status: 400 }
        );
      }
      
      const success = await updateStock(
        medicineId, 
        Number(newStock), 
        reason || 'Manual stock adjustment via API', 
        user?.name || user?.id || 'SYSTEM'
      );
      if (success) {
        return NextResponse.json({ message: 'Stock updated successfully' });
      } else {
        return NextResponse.json(
          { error: 'Medicine not found' }, 
          { status: 404 }
        );
      }
    } catch (error: any) {
      console.error('Error updating stock:', error);
      const isPeriodLocked = error?.code === 'PERIOD_LOCKED' || error?.message?.includes('Fiscal period is locked');
      return NextResponse.json(
        { error: error?.message || 'Failed to update stock', code: error?.code }, 
        { status: isPeriodLocked ? 409 : 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'edit' } }
);