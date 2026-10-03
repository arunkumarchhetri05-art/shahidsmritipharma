import { NextResponse } from 'next/server';
import { 
  getUnitMasters, 
  createUnitMaster, 
  updateUnitMaster, 
  deleteUnitMaster 
} from '@/lib/db/business-types';
import { withAuth } from '@/lib/auth-middleware';

// GET /api/units - Retrieve unit master list
export const GET = withAuth(
  async (request: Request) => {
    try {
      const { searchParams } = new URL(request.url);
      const activeOnly = searchParams.get('activeOnly') === 'true' || searchParams.get('active') === 'true';

      const units = await getUnitMasters(activeOnly);
      return NextResponse.json({ success: true, data: units });
    } catch (error: any) {
      console.error('Error fetching units:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch units' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'view' } }
);

// POST /api/units - Create new unit (Super Admin only)
export const POST = withAuth(
  async (request: Request) => {
    try {
      const body = await request.json();
      if (!body.unitName || !body.unitName.trim()) {
        return NextResponse.json(
          { success: false, error: 'unitName is required' },
          { status: 400 }
        );
      }

      const created = await createUnitMaster({
        unitName: body.unitName,
        unitType: body.unitType || 'count',
        description: body.description,
        isActive: body.isActive !== false,
      });

      return NextResponse.json({ success: true, data: created }, { status: 201 });
    } catch (error: any) {
      console.error('Error creating unit:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to create unit' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'platform_config', action: 'create' } }
);

// PUT /api/units - Update unit (Super Admin only)
export const PUT = withAuth(
  async (request: Request) => {
    try {
      const body = await request.json();
      if (!body.id) {
        return NextResponse.json(
          { success: false, error: 'id is required' },
          { status: 400 }
        );
      }

      const updated = await updateUnitMaster(body.id, {
        unitName: body.unitName,
        unitType: body.unitType,
        description: body.description,
        isActive: body.isActive,
      });

      if (!updated) {
        return NextResponse.json(
          { success: false, error: 'Unit not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, data: updated });
    } catch (error: any) {
      console.error('Error updating unit:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to update unit' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'platform_config', action: 'edit' } }
);

// DELETE /api/units - Delete unit (Super Admin only)
export const DELETE = withAuth(
  async (request: Request) => {
    try {
      const { searchParams } = new URL(request.url);
      const id = searchParams.get('id');

      if (!id) {
        return NextResponse.json(
          { success: false, error: 'id query parameter is required' },
          { status: 400 }
        );
      }

      const deleted = await deleteUnitMaster(id);
      if (!deleted) {
        return NextResponse.json(
          { success: false, error: 'Unit not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, message: 'Unit deactivated successfully' });
    } catch (error: any) {
      console.error('Error deleting unit:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to delete unit' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'platform_config', action: 'delete' } }
);
