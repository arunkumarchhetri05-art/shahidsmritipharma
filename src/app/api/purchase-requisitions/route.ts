import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAllPurchaseRequisitions, 
  getPurchaseRequisitionById, 
  createPurchaseRequisition, 
  updatePurchaseRequisition,
  getPurchaseRequisitionItems,
  addPurchaseRequisitionItem
} from '@/lib/db/supplier-management';
import { v4 as uuidv4 } from 'uuid';

// GET /api/purchase-requisitions - Get all purchase requisitions
async function handleGet(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (id) {
      // Get specific requisition with items
      const requisition = await getPurchaseRequisitionById(id);
      if (!requisition) {
        return NextResponse.json(
          { error: 'Purchase requisition not found' }, 
          { status: 404 }
        );
      }
      
      const items = await getPurchaseRequisitionItems(id);
      
      return NextResponse.json({
        ...requisition,
        items
      });
    } else {
      // Get all requisitions
      const requisitions = await getAllPurchaseRequisitions();
      return NextResponse.json(requisitions);
    }
  } catch (error) {
    console.error('Error fetching purchase requisitions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch purchase requisitions' }, 
      { status: 500 }
    );
  }
}

// POST /api/purchase-requisitions - Create a new purchase requisition
async function handlePost(request: Request) {
  try {
    const body = await request.json();
    
    const requisition = await createPurchaseRequisition({
      requisitionNumber: body.requisitionNumber,
      requestedBy: body.requestedBy,
      department: body.department,
      status: body.status || 'pending',
      priority: body.priority || 'medium',
      requiredByDate: body.requiredByDate ? new Date(body.requiredByDate) : new Date(),
      notes: body.notes,
      approvedBy: body.approvedBy,
      approvedAt: body.approvedAt ? new Date(body.approvedAt) : undefined
    });
    
    // Add items if provided
    if (body.items && Array.isArray(body.items)) {
      for (const item of body.items) {
        await addPurchaseRequisitionItem({
          requisitionId: requisition.id,
          medicineId: item.medicineId,
          medicineName: item.medicineName,
          quantity: item.quantity,
          unit: item.unit,
          estimatedPrice: item.estimatedPrice || 0,
          purpose: item.purpose
        });
      }
      
      // Fetch items to return with the response
      const items = await getPurchaseRequisitionItems(requisition.id);
      
      return NextResponse.json({
        ...requisition,
        items
      }, { status: 201 });
    }
    
    return NextResponse.json(requisition, { status: 201 });
  } catch (error) {
    console.error('Error creating purchase requisition:', error);
    return NextResponse.json(
      { error: 'Failed to create purchase requisition' }, 
      { status: 500 }
    );
  }
}

// PUT /api/purchase-requisitions/:id - Update a purchase requisition
async function handlePut(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();
    
    if (!id) {
      return NextResponse.json(
        { error: 'Requisition ID is required' }, 
        { status: 400 }
      );
    }
    
    const body = await request.json();
    
    const requisition = await updatePurchaseRequisition(id, {
      requisitionNumber: body.requisitionNumber,
      requestedBy: body.requestedBy,
      department: body.department,
      status: body.status,
      priority: body.priority,
      requiredByDate: body.requiredByDate ? new Date(body.requiredByDate) : undefined,
      notes: body.notes,
      approvedBy: body.approvedBy,
      approvedAt: body.approvedAt ? new Date(body.approvedAt) : undefined
    });
    
    if (!requisition) {
      return NextResponse.json(
        { error: 'Purchase requisition not found' }, 
        { status: 404 }
      );
    }
    
    return NextResponse.json(requisition);
  } catch (error) {
    console.error('Error updating purchase requisition:', error);
    return NextResponse.json(
      { error: 'Failed to update purchase requisition' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'purchases', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'purchases', action: 'create' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'purchases', action: 'edit' } });
