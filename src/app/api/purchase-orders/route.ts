import { NextResponse } from 'next/server';
import { 
  createPurchaseOrder, 
  getAllPurchaseOrders, 
  getPurchaseOrderById, 
  updatePurchaseOrder, 
  deletePurchaseOrder, 
  getNextPurchaseOrderNumber, 
  getCurrentPurchaseOrderNumber 
} from '@/lib/db/purchase-orders';
import { withAuth } from '@/lib/auth-middleware';

export const GET = withAuth(
  async (request: Request) => {
    try {
      const { searchParams } = new URL(request.url);
      const id = searchParams.get('id');
      const action = searchParams.get('action');

      // Handle purchase order number requests
      if (action === 'next-po-number') {
        try {
          const type = searchParams.get('type');
          const isReturn = type === 'return' || searchParams.get('isReturn') === 'true';
          const { sequenceNumber, formattedNumber } = await getNextPurchaseOrderNumber(isReturn);
          return NextResponse.json({ poNumber: sequenceNumber, formattedNumber });
        } catch (error) {
          console.error('Error fetching purchase order number:', error);
          return NextResponse.json(
            { error: 'Failed to fetch purchase order number' }, 
            { status: 500 }
          );
        }
      }
      
      if (action === 'current-po-number') {
        try {
          const type = searchParams.get('type');
          const isReturn = type === 'return' || searchParams.get('isReturn') === 'true';
          const poNumber = await getCurrentPurchaseOrderNumber(isReturn);
          return NextResponse.json({ poNumber });
        } catch (error) {
          console.error('Error fetching current purchase order number:', error);
          return NextResponse.json(
            { error: 'Failed to fetch current purchase order number' }, 
            { status: 500 }
          );
        }
      }

      if (id) {
        // Get specific purchase order
        const purchaseOrder = await getPurchaseOrderById(id);
        if (!purchaseOrder) {
          return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 });
        }
        return NextResponse.json(purchaseOrder);
      } else {
        // Get all purchase orders
        const purchaseOrders = await getAllPurchaseOrders();
        return NextResponse.json(purchaseOrders);
      }
    } catch (error) {
      console.error('Error fetching purchase orders:', error);
      return NextResponse.json({ error: 'Failed to fetch purchase orders' }, { status: 500 });
    }
  },
  { permission: { module: 'purchases', action: 'view' } }
);

export const POST = withAuth(
  async (request: Request) => {
    try {
      const body = await request.json();
      
      // Validate required fields
      if (!body.date || !body.supplierId || !body.supplierName || !body.items || !Array.isArray(body.items)) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
      }
      
      // Create purchase order
      const purchaseOrder = await createPurchaseOrder(body);
      return NextResponse.json(purchaseOrder, { status: 201 });
    } catch (error) {
      console.error('Error creating purchase order:', error);
      return NextResponse.json({ error: 'Failed to create purchase order' }, { status: 500 });
    }
  },
  { permission: { module: 'purchases', action: 'create' } }
);

export const PUT = withAuth(
  async (request: Request) => {
    try {
      const body = await request.json();
      
      // Validate required fields
      if (!body.id || !body.date || !body.supplierId || !body.supplierName || !body.items || !Array.isArray(body.items)) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
      }
      
      // Update purchase order
      const purchaseOrder = await updatePurchaseOrder(body);
      return NextResponse.json(purchaseOrder);
    } catch (error) {
      console.error('Error updating purchase order:', error);
      return NextResponse.json({ error: 'Failed to update purchase order' }, { status: 500 });
    }
  },
  { permission: { module: 'purchases', action: 'edit' } }
);

export const DELETE = withAuth(
  async (request: Request) => {
    try {
      const { searchParams } = new URL(request.url);
      const id = searchParams.get('id');

      if (!id) {
        return NextResponse.json({ error: 'Missing purchase order ID' }, { status: 400 });
      }
      
      // Delete purchase order
      const success = await deletePurchaseOrder(id);
      if (!success) {
        return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 });
      }
      
      return NextResponse.json({ message: 'Purchase order deleted successfully' });
    } catch (error) {
      console.error('Error deleting purchase order:', error);
      return NextResponse.json({ error: 'Failed to delete purchase order' }, { status: 500 });
    }
  },
  { permission: { module: 'purchases', action: 'delete' } }
);