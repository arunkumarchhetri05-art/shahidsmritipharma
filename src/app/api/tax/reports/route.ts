import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { getTaxReports, createTaxReport, getTaxReportById, updateTaxReportStatus } from '@/lib/db/tax';
import { verifyToken } from '@/lib/auth';

async function handleGet(request: Request) {
  try {
    // Allow unauthenticated access to fetch reports
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit') || '50');
    
    const reports = await getTaxReports(limit);
    return NextResponse.json(reports);
  } catch (error) {
    console.error('Error fetching tax reports:', error);
    return NextResponse.json({ error: 'Failed to fetch tax reports' }, { status: 500 });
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
    
    const report = await createTaxReport({
      reportType: body.reportType,
      periodStart: body.periodStart,
      periodEnd: body.periodEnd,
      totalTaxableAmount: body.totalTaxableAmount,
      totalTaxAmount: body.totalTaxAmount,
      reportData: body.reportData,
      generatedBy: user.id,
      status: body.status || 'generated'
    });
    
    return NextResponse.json(report, { status: 201 });
  } catch (error) {
    console.error('Error creating tax report:', error);
    return NextResponse.json({ error: 'Failed to create tax report' }, { status: 500 });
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
    const { id, status } = body;
    
    if (!id || !status) {
      return NextResponse.json({ error: 'Report ID and status are required' }, { status: 400 });
    }
    
    const report = await updateTaxReportStatus(id, status);
    return NextResponse.json(report);
  } catch (error) {
    console.error('Error updating tax report status:', error);
    return NextResponse.json({ error: 'Failed to update tax report status' }, { status: 500 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'reports', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'reports', action: 'create' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'reports', action: 'edit' } });
