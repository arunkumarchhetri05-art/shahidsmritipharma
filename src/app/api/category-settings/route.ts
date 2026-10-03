import { NextResponse } from 'next/server';
import { getAllCategorySettings, getCategorySetting, upsertCategorySetting } from '@/lib/db/items';
import { withAuth } from '@/lib/auth-middleware';

// GET /api/category-settings - Fetch all category toggles or single category
export const GET = withAuth(
  async (request: Request) => {
    try {
      const { searchParams } = new URL(request.url);
      const category = searchParams.get('category');

      if (category) {
        const setting = await getCategorySetting(category);
        if (!setting) {
          return NextResponse.json(
            { success: false, error: 'Category setting not found' },
            { status: 404 }
          );
        }
        return NextResponse.json({ success: true, data: setting });
      }

      const settings = await getAllCategorySettings();
      return NextResponse.json({ success: true, data: settings });
    } catch (error: any) {
      console.error('Error fetching category settings:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch category settings' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'inventory', action: 'view' } }
);

// POST /api/category-settings - Create or update category toggle settings
export const POST = withAuth(
  async (request: Request) => {
    try {
      const body = await request.json();
      if (!body.categoryName) {
        return NextResponse.json(
          { success: false, error: 'categoryName is required' },
          { status: 400 }
        );
      }

      const updated = await upsertCategorySetting({
        categoryName: body.categoryName,
        trackBatchExpiry: body.trackBatchExpiry,
        trackSerialNumber: body.trackSerialNumber,
        hasVariants: body.hasVariants,
        defaultMarginPercent: body.defaultMarginPercent !== undefined ? Number(body.defaultMarginPercent) : undefined,
      });

      return NextResponse.json({ success: true, data: updated }, { status: 200 });
    } catch (error: any) {
      console.error('Error updating category settings:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to update category settings' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'platform_config', action: 'edit' } }
);

// PUT /api/category-settings - Update category toggle settings
export const PUT = withAuth(
  async (request: Request) => {
    try {
      const body = await request.json();
      if (!body.categoryName) {
        return NextResponse.json(
          { success: false, error: 'categoryName is required' },
          { status: 400 }
        );
      }

      const updated = await upsertCategorySetting({
        categoryName: body.categoryName,
        trackBatchExpiry: body.trackBatchExpiry,
        trackSerialNumber: body.trackSerialNumber,
        hasVariants: body.hasVariants,
        defaultMarginPercent: body.defaultMarginPercent !== undefined ? Number(body.defaultMarginPercent) : undefined,
      });

      return NextResponse.json({ success: true, data: updated }, { status: 200 });
    } catch (error: any) {
      console.error('Error updating category settings:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to update category settings' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'platform_config', action: 'edit' } }
);
