import { NextResponse } from 'next/server';
import { getAllItems, createItem } from '@/lib/db/items';
import { withAuth } from '@/lib/auth-middleware';

// GET /api/items - Get items with variant & category filtering
export const GET = withAuth(
  async (request: Request) => {
    try {
      const { searchParams } = new URL(request.url);
      const category = searchParams.get('category') || undefined;
      const parentIdParam = searchParams.get('parentId');
      const includeVariants = searchParams.get('includeVariants') === 'true';

      let parentId: string | null | undefined = undefined;
      if (parentIdParam === 'null' || parentIdParam === 'root') {
        parentId = null;
      } else if (parentIdParam) {
        parentId = parentIdParam;
      }

      const items = await getAllItems({
        category,
        parentId,
        includeVariants,
      });

      return NextResponse.json({ success: true, data: items });
    } catch (error: any) {
      console.error('Error fetching items:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch items' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'view' } }
);

// POST /api/items - Create item or variant with category toggle validation
export const POST = withAuth(
  async (request: Request) => {
    try {
      const body = await request.json();

      if (!body.name) {
        return NextResponse.json(
          { success: false, error: 'Item name is required' },
          { status: 400 }
        );
      }

      const item = await createItem({
        id: body.id,
        name: body.name,
        nepaliName: body.nepaliName,
        price: body.price !== undefined ? parseFloat(body.price) : 0,
        costPrice: body.costPrice !== undefined ? parseFloat(body.costPrice) : (body.cost_price ? parseFloat(body.cost_price) : 0),
        stock: body.stock !== undefined ? parseInt(body.stock, 10) : 0,
        category: body.category || 'General',
        unit: body.unit || 'piece',
        itemCode: body.itemCode || body.item_code || body.sku,
        batch: body.batch,
        expiryDate: body.expiryDate || body.expiry_date,
        minStockLevel: body.minStockLevel || body.min_stock_level,
        maxStockLevel: body.maxStockLevel || body.max_stock_level,
        location: body.location,
        isSerialized: body.isSerialized || body.is_serialized,
        parentItemId: body.parentItemId || body.parent_item_id,
        variantAttributes: body.variantAttributes || body.variant_attributes,
        attributes: body.attributes,
      });

      return NextResponse.json({ success: true, data: item }, { status: 201 });
    } catch (error: any) {
      console.error('Error creating item:', error);
      const isValidationError = error.message.includes('requires Batch') || 
                                error.message.includes('does not support variants');
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to create item' },
        { status: isValidationError ? 400 : 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'create' } }
);
