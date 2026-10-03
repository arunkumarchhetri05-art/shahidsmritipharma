import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  createGRN, 
  getGRNById, 
  getAllGRNs, 
  updateGRN,
  addGRNItem,
  getGRNItems,
  getGRNByPurchaseOrderId,
  updateInventoryFromGRN
} from '@/lib/db/grn';
import { v4 as uuidv4 } from 'uuid';

// GET /api/grn - Get GRNs
async function handleGet(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const purchaseOrderId = searchParams.get('purchaseOrderId');
    
    if (id) {
      // Get specific GRN with items
      const grn = await getGRNById(id);
      if (!grn) {
        return NextResponse.json(
          { error: 'GRN not found' }, 
          { status: 404 }
        );
      }
      
      const items = await getGRNItems(id);
      
      return NextResponse.json({
        ...grn,
        items
      });
    } else if (purchaseOrderId) {
      // Get GRNs by purchase order ID
      const grns = await getGRNByPurchaseOrderId(purchaseOrderId);
      return NextResponse.json(grns);
    } else {
      // Get all GRNs
      const grns = await getAllGRNs();
      return NextResponse.json(grns);
    }
  } catch (error) {
    console.error('Error fetching GRNs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch GRNs' }, 
      { status: 500 }
    );
  }
}

// POST /api/grn - Create a new GRN
async function handlePost(request: Request) {
  try {
    const body = await request.json();
    
    const grn = await createGRN({
      grnNumber: body.grnNumber,
      purchaseOrderId: body.purchaseOrderId,
      supplierId: body.supplierId,
      supplierName: body.supplierName,
      receivedDate: body.receivedDate ? new Date(body.receivedDate) : new Date(),
      receivedBy: body.receivedBy,
      status: body.status || 'pending',
      notes: body.notes,
      totalItems: body.totalItems || 0,
      receivedItems: body.receivedItems || 0
    });
    
    // Add items if provided
    if (body.items && Array.isArray(body.items)) {
      for (const item of body.items) {
        await addGRNItem({
          grnId: grn.id,
          purchaseOrderItemId: item.purchaseOrderItemId,
          medicineId: item.medicineId,
          medicineName: item.medicineName,
          batchNumber: item.batchNumber,
          expiryDate: item.expiryDate ? new Date(item.expiryDate) : new Date(),
          orderedQuantity: item.orderedQuantity,
          receivedQuantity: item.receivedQuantity || 0,
          rejectedQuantity: item.rejectedQuantity || 0,
          unit: item.unit,
          costPrice: item.costPrice || 0,
          sellingPrice: item.sellingPrice || 0,
          location: item.location,
          remarks: item.remarks
        });
      }
      
      // Fetch items to return with the response
      const items = await getGRNItems(grn.id);
      
      return NextResponse.json({
        ...grn,
        items
      }, { status: 201 });
    }
    
    return NextResponse.json(grn, { status: 201 });
  } catch (error) {
    console.error('Error creating GRN:', error);
    return NextResponse.json(
      { error: 'Failed to create GRN' }, 
      { status: 500 }
    );
  }
}

// PUT /api/grn/:id - Update a GRN
async function handlePut(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();
    
    if (!id) {
      return NextResponse.json(
        { error: 'GRN ID is required' }, 
        { status: 400 }
      );
    }
    
    const body = await request.json();
    
    const grn = await updateGRN(id, {
      grnNumber: body.grnNumber,
      purchaseOrderId: body.purchaseOrderId,
      supplierId: body.supplierId,
      supplierName: body.supplierName,
      receivedDate: body.receivedDate ? new Date(body.receivedDate) : undefined,
      receivedBy: body.receivedBy,
      status: body.status,
      notes: body.notes,
      totalItems: body.totalItems,
      receivedItems: body.receivedItems
    });
    
    if (!grn) {
      return NextResponse.json(
        { error: 'GRN not found' }, 
        { status: 404 }
      );
    }
    
    // If items are provided, add them
    if (body.items && Array.isArray(body.items)) {
      for (const item of body.items) {
        await addGRNItem({
          grnId: id,
          purchaseOrderItemId: item.purchaseOrderItemId,
          medicineId: item.medicineId,
          medicineName: item.medicineName,
          batchNumber: item.batchNumber,
          expiryDate: item.expiryDate ? new Date(item.expiryDate) : new Date(),
          orderedQuantity: item.orderedQuantity,
          receivedQuantity: item.receivedQuantity || 0,
          rejectedQuantity: item.rejectedQuantity || 0,
          unit: item.unit,
          costPrice: item.costPrice || 0,
          sellingPrice: item.sellingPrice || 0,
          location: item.location,
          remarks: item.remarks
        });
      }
      
      // Fetch items to return with the response
      const items = await getGRNItems(id);
      
      return NextResponse.json({
        ...grn,
        items
      });
    }
    
    return NextResponse.json(grn);
  } catch (error) {
    console.error('Error updating GRN:', error);
    return NextResponse.json(
      { error: 'Failed to update GRN' }, 
      { status: 500 }
    );
  }
}

// PATCH /api/grn/:id/receive - Receive goods and update inventory
async function handlePatch(request: Request) {
  try {
    const url = new URL(request.url);
    const pathParts = url.pathname.split('/');
    const id = pathParts[pathParts.length - 2]; // Get the ID before /receive
    
    if (!id) {
      return NextResponse.json(
        { error: 'GRN ID is required' }, 
        { status: 400 }
      );
    }
    
    // Update inventory from GRN
    const success = await updateInventoryFromGRN(id);
    
    if (!success) {
      return NextResponse.json(
        { error: 'Failed to update inventory from GRN' }, 
        { status: 500 }
      );
    }
    
    return NextResponse.json({ message: 'Inventory updated successfully' });
  } catch (error) {
    console.error('Error receiving goods:', error);
    return NextResponse.json(
      { error: 'Failed to receive goods' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'purchases', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'purchases', action: 'create' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'purchases', action: 'edit' } });
export const PATCH = withAuth(handlePatch as any, { permission: { module: 'purchases', action: 'edit' } });
