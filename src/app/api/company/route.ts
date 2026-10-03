import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getCompanyInfo, 
  updateCompanyInfo
} from '@/lib/db/company';

// GET /api/company - Get company info
async function handleGet() {
  try {
    const companyInfo = await getCompanyInfo();
    return NextResponse.json(companyInfo || {});
  } catch (error) {
    console.error('Error fetching company info:', error);
    return NextResponse.json(
      { error: 'Failed to fetch company info' }, 
      { status: 500 }
    );
  }
}

// PUT /api/company - Update company info
async function handlePut(request: Request) {
  try {
    const companyData = await request.json();
    const companyInfo = await updateCompanyInfo(companyData);
    return NextResponse.json(companyInfo);
  } catch (error) {
    console.error('Error updating company info:', error);
    return NextResponse.json(
      { error: 'Failed to update company info' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'settings', action: 'view' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'settings', action: 'edit' } });
