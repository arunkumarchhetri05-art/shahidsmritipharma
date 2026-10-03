import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  processEDI850, 
  processEDI810
} from '@/lib/edi/edi-manager';

// POST /api/edi/process - Process incoming EDI document
async function handlePost(request: Request) {
  try {
    const body = await request.json();
    const { type, content } = body;
    
    if (!type || !content) {
      return NextResponse.json(
        { error: 'Type and content are required' }, 
        { status: 400 }
      );
    }
    
    let result;
    
    switch (type) {
      case '850':
        result = await processEDI850(content);
        break;
      case '810':
        result = await processEDI810(content);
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
    console.error('Error processing EDI document:', error);
    return NextResponse.json(
      { error: 'Failed to process EDI document' }, 
      { status: 500 }
    );
  }
}

export const POST = withAuth(handlePost as any, { permission: { module: 'purchases', action: 'edit' } });
