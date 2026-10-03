import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  createQuotation, 
  getQuotationById, 
  getAllQuotations, 
  updateQuotation,
  addQuotationItem,
  getQuotationItems,
  deleteQuotationItems,
  convertQuotationToSalesOrder
} from '@/lib/db/quotations';

// GET /api/quotations - Get quotations
async function handleGet(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (id) {
      // Get specific quotation with items
      const quotation = await getQuotationById(id);
      if (!quotation) {
        return NextResponse.json(
          { error: 'Quotation not found' }, 
          { status: 404 }
        );
      }
      
      const items = await getQuotationItems(id);
      
      return NextResponse.json({
        ...quotation,
        items
      });
    } else {
      // Get all quotations
      const quotations = await getAllQuotations();
      return NextResponse.json(quotations);
    }
  } catch (error) {
    console.error('Error fetching quotations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch quotations' }, 
      { status: 500 }
    );
  }
}

// POST /api/quotations - Create a new quotation
async function handlePost(request: Request) {
  try {
    const body = await request.json();
    
    const quotation = await createQuotation({
      quotationNumber: body.quotationNumber,
      customerId: body.customerId,
      customerName: body.customerName,
      customerContact: body.customerContact,
      customerAddress: body.customerAddress,
      date: body.date ? new Date(body.date) : new Date(),
      validUntil: body.validUntil ? new Date(body.validUntil) : new Date(),
      status: body.status || 'draft',
      subtotal: body.subtotal || 0,
      discount: body.discount || 0,
      tax: body.tax || 0,
      total: body.total || 0,
      notes: body.notes,
      terms: body.terms,
      preparedBy: body.preparedBy,
      approvedBy: body.approvedBy
    });
    
    // Add items if provided
    if (body.items && Array.isArray(body.items)) {
      for (const item of body.items) {
        await addQuotationItem({
          quotationId: quotation.id,
          medicineId: item.medicineId,
          medicineName: item.medicineName,
          quantity: item.quantity,
          unit: item.unit,
          unitPrice: item.unitPrice || 0,
          discount: item.discount || 0,
          tax: item.tax || 0,
          total: item.total || 0
        });
      }
      
      // Fetch items to return with the response
      const items = await getQuotationItems(quotation.id);
      
      return NextResponse.json({
        ...quotation,
        items
      }, { status: 201 });
    }
    
    return NextResponse.json(quotation, { status: 201 });
  } catch (error) {
    console.error('Error creating quotation:', error);
    return NextResponse.json(
      { error: 'Failed to create quotation' }, 
      { status: 500 }
    );
  }
}

// PUT /api/quotations/:id - Update a quotation
async function handlePut(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();
    
    if (!id) {
      return NextResponse.json(
        { error: 'Quotation ID is required' }, 
        { status: 400 }
      );
    }
    
    const body = await request.json();
    
    // Delete existing items if new items are provided
    if (body.items && Array.isArray(body.items)) {
      await deleteQuotationItems(id);
    }
    
    const quotation = await updateQuotation(id, {
      quotationNumber: body.quotationNumber,
      customerId: body.customerId,
      customerName: body.customerName,
      customerContact: body.customerContact,
      customerAddress: body.customerAddress,
      date: body.date ? new Date(body.date) : undefined,
      validUntil: body.validUntil ? new Date(body.validUntil) : undefined,
      status: body.status,
      subtotal: body.subtotal,
      discount: body.discount,
      tax: body.tax,
      total: body.total,
      notes: body.notes,
      terms: body.terms,
      preparedBy: body.preparedBy,
      approvedBy: body.approvedBy
    });
    
    if (!quotation) {
      return NextResponse.json(
        { error: 'Quotation not found' }, 
        { status: 404 }
      );
    }
    
    // Add items if provided
    if (body.items && Array.isArray(body.items)) {
      for (const item of body.items) {
        await addQuotationItem({
          quotationId: id,
          medicineId: item.medicineId,
          medicineName: item.medicineName,
          quantity: item.quantity,
          unit: item.unit,
          unitPrice: item.unitPrice || 0,
          discount: item.discount || 0,
          tax: item.tax || 0,
          total: item.total || 0
        });
      }
      
      // Fetch items to return with the response
      const items = await getQuotationItems(id);
      
      return NextResponse.json({
        ...quotation,
        items
      });
    }
    
    return NextResponse.json(quotation);
  } catch (error) {
    console.error('Error updating quotation:', error);
    return NextResponse.json(
      { error: 'Failed to update quotation' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'sales', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'sales', action: 'create' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'sales', action: 'edit' } });
