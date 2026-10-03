import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { getTaxCategories, createTaxCategory, getTaxCategoryById, updateTaxCategory } from '@/lib/db/tax';
import { verifyToken } from '@/lib/auth';

async function handleGet(request: Request) {
  try {
    // Allow unauthenticated access to fetch categories
    const categories = await getTaxCategories();
    return NextResponse.json(categories);
  } catch (error) {
    console.error('Error fetching tax categories:', error);
    return NextResponse.json({ error: 'Failed to fetch tax categories' }, { status: 500 });
  }
}

async function handlePost(request: Request) {
  try {
    // Verify authentication
    const token = request.headers.get('authorization')?.split(' ')[1];
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await verifyToken(token);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    
    const category = await createTaxCategory({
      name: body.name,
      description: body.description,
      taxConfigId: body.taxConfigId,
      isActive: body.isActive ?? true
    });
    
    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error('Error creating tax category:', error);
    return NextResponse.json({ error: 'Failed to create tax category' }, { status: 500 });
  }
}

async function handlePut(request: Request) {
  try {
    // Verify authentication
    const token = request.headers.get('authorization')?.split(' ')[1];
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await verifyToken(token);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { id, ...updates } = body;
    
    if (!id) {
      return NextResponse.json({ error: 'Category ID is required' }, { status: 400 });
    }
    
    const category = await updateTaxCategory(id, updates);
    return NextResponse.json(category);
  } catch (error) {
    console.error('Error updating tax category:', error);
    return NextResponse.json({ error: 'Failed to update tax category' }, { status: 500 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'settings', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'settings', action: 'edit' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'settings', action: 'edit' } });
