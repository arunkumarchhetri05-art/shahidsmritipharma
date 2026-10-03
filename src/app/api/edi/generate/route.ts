import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  generatePurchaseOrderEDI,
  generateInvoiceEDI
} from '@/lib/edi/edi-manager';
import { EDI850PurchaseOrder, EDI810Invoice } from '@/lib/edi/edi-parser';

// POST /api/edi/generate - Generate EDI document
async function handlePost(request: Request) {
  try {
    const body = await request.json();
    const { type, data } = body;
    
    if (!type || !data) {
      return NextResponse.json(
        { error: 'Type and data are required' }, 
        { status: 400 }
      );
    }
    
    let result;
    
    switch (type) {
      case '850':
        result = await generatePurchaseOrderEDI(data as EDI850PurchaseOrder);
        break;
      case '810':
        result = await generateInvoiceEDI(data as EDI810Invoice);
        break;
      default:
        return NextResponse.json(
          { error: `Unsupported EDI type: ${type}` }, 
          { status: 400 }
        );
    }
    
    if (!result.success) {
      return NextResponse.json(
        { error: result.error }, 
        { status: 400 }
      );
    }
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error generating EDI document:', error);
    return NextResponse.json(
      { error: 'Failed to generate EDI document' }, 
      { status: 500 }
    );
  }
}

export const POST = withAuth(handlePost as any, { permission: { module: 'purchases', action: 'create' } });
