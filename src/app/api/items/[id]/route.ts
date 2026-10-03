import { NextResponse } from 'next/server';
import { getItemById, deleteItem, updateItem } from '@/lib/db/items';
import { withAuth } from '@/lib/auth-middleware';

// GET /api/items/[id] - Get single item with dynamic attributes and variants
export const GET = withAuth(
  async (request: Request, context: { user?: any; params?: any }) => {
    try {
      const id = context.params?.id;
      if (!id) {
        return NextResponse.json(
          { success: false, error: 'Item ID is required' },
          { status: 400 }
        );
      }
      const item = await getItemById(id, true);

      if (!item) {
        return NextResponse.json(
          { success: false, error: 'Item not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, data: item });
    } catch (error: any) {
      console.error('Error fetching item:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch item' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'view' } }
);

// PUT /api/items/[id] - Update item with dynamic attributes and category toggle validation
export const PUT = withAuth(
  async (request: Request, context: { user?: any; params?: any }) => {
    try {
      const id = context.params?.id;
      if (!id) {
        return NextResponse.json(
          { success: false, error: 'Item ID is required' },
          { status: 400 }
        );
      }

      const body = await request.json();
      const updated = await updateItem(id, body);

      if (!updated) {
        return NextResponse.json(
          { success: false, error: 'Item not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, data: updated });
    } catch (error: any) {
      console.error('Error updating item:', error);
      const isValidationError = error.message?.includes('requires Batch') || 
                                error.message?.includes('does not support variants');
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to update item' },
        { status: isValidationError ? 400 : 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'edit' } }
);

// DELETE /api/items/[id] - Delete item
export const DELETE = withAuth(
  async (request: Request, context: { user?: any; params?: any }) => {
    try {
      const id = context.params?.id;
      if (!id) {
        return NextResponse.json(
          { success: false, error: 'Item ID is required' },
          { status: 400 }
        );
      }
      const deleted = await deleteItem(id);

      if (!deleted) {
        return NextResponse.json(
          { success: false, error: 'Item not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, message: 'Item deleted successfully' });
    } catch (error: any) {
      console.error('Error deleting item:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to delete item' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'delete' } }
);
