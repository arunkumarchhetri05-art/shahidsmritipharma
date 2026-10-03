import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { getSaleById, getSaleItems } from '@/lib/db/sales';

// GET /api/sales/[id] - Get a specific sale with items
async function handleGet(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { error: 'Sale ID is required' },
        { status: 400 }
      );
    }

    const sale = await getSaleById(id);
    if (!sale) {
      return NextResponse.json(
        { error: 'Sale not found' },
        { status: 404 }
      );
    }

    const items = await getSaleItems(id);
    return NextResponse.json({ ...sale, items });
  } catch (error) {
    console.error('Error fetching sale:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sale' },
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'sales', action: 'view' } });
