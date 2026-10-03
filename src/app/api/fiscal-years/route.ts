import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth-middleware';
import { 
  getAllFiscalYears, 
  createFiscalYear, 
  updateFiscalYear 
} from '@/lib/db/fiscal-years';

// GET /api/fiscal-years - List all fiscal years
export const GET = withAuth(
  async () => {
    try {
      const fiscalYears = await getAllFiscalYears();
      return NextResponse.json({
        success: true,
        data: fiscalYears,
      });
    } catch (error: any) {
      console.error('Error fetching fiscal years:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch fiscal years' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'settings', action: 'view' } }
);

// POST /api/fiscal-years - Create a new fiscal year
export const POST = withAuth(
  async (request: Request) => {
    try {
      const body = await request.json();
      if (!body.name || !body.startDate || !body.endDate) {
        return NextResponse.json(
          { success: false, error: 'Name, startDate, and endDate are required' },
          { status: 400 }
        );
      }

      if (new Date(body.startDate) >= new Date(body.endDate)) {
        return NextResponse.json(
          { success: false, error: 'Start date must be before end date' },
          { status: 400 }
        );
      }

      const created = await createFiscalYear({
        name: body.name.trim(),
        startDate: body.startDate,
        endDate: body.endDate,
        isCurrent: Boolean(body.isCurrent),
      });

      return NextResponse.json(
        { success: true, data: created, message: 'Fiscal year created successfully' },
        { status: 201 }
      );
    } catch (error: any) {
      console.error('Error creating fiscal year:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to create fiscal year' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'settings', action: 'edit' } }
);

// PUT /api/fiscal-years - Update a fiscal year
export const PUT = withAuth(
  async (request: Request) => {
    try {
      const body = await request.json();
      if (!body.id) {
        return NextResponse.json(
          { success: false, error: 'Fiscal year ID is required' },
          { status: 400 }
        );
      }

      const updated = await updateFiscalYear(body.id, {
        name: body.name?.trim(),
        startDate: body.startDate,
        endDate: body.endDate,
        isCurrent: body.isCurrent,
      });

      return NextResponse.json({
        success: true,
        data: updated,
        message: 'Fiscal year updated successfully',
      });
    } catch (error: any) {
      console.error('Error updating fiscal year:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to update fiscal year' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'settings', action: 'edit' } }
);
