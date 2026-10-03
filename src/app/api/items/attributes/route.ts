import { NextResponse } from 'next/server';
import { 
  createAttributeDefinition, 
  getAttributeDefinitions, 
  deleteAttributeDefinition 
} from '@/lib/db/items';
import { withAuth } from '@/lib/auth-middleware';

// GET /api/items/attributes - List attribute definitions
export const GET = withAuth(
  async (request: Request) => {
    try {
      const { searchParams } = new URL(request.url);
      const category = searchParams.get('category') || undefined;

      const attributes = await getAttributeDefinitions(category);
      return NextResponse.json({ success: true, data: attributes });
    } catch (error: any) {
      console.error('Error fetching attribute definitions:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch attribute definitions' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'view' } }
);

// POST /api/items/attributes - Create or update attribute definition
export const POST = withAuth(
  async (request: Request) => {
    try {
      const body = await request.json();
      if (!body.name || !body.code || !body.dataType) {
        return NextResponse.json(
          { success: false, error: 'name, code, and dataType are required' },
          { status: 400 }
        );
      }

      const validTypes = ['text', 'number', 'select', 'boolean', 'date'];
      if (!validTypes.includes(body.dataType)) {
        return NextResponse.json(
          { success: false, error: `dataType must be one of: ${validTypes.join(', ')}` },
          { status: 400 }
        );
      }

      const created = await createAttributeDefinition({
        id: body.id,
        name: body.name,
        code: body.code,
        dataType: body.dataType,
        options: body.options,
        isRequired: body.isRequired,
        category: body.category,
      });

      return NextResponse.json({ success: true, data: created }, { status: 201 });
    } catch (error: any) {
      console.error('Error creating attribute definition:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to create attribute definition' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'platform_config', action: 'create' } }
);

// DELETE /api/items/attributes - Delete attribute definition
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

      const deleted = await deleteAttributeDefinition(id);
      if (!deleted) {
        return NextResponse.json(
          { success: false, error: 'Attribute definition not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, message: 'Attribute definition deleted successfully' });
    } catch (error: any) {
      console.error('Error deleting attribute definition:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to delete attribute definition' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'platform_config', action: 'delete' } }
);
