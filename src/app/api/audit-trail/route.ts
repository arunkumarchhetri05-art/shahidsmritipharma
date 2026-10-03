import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAuditTrailEntries, 
  getAuditTrailEntriesByUser, 
  getAuditTrailEntriesByTable, 
  getAuditTrailEntriesByRecord,
  getAuditTrailSummary
} from '@/lib/db/audit-trail';

// GET /api/audit-trail - Get audit trail entries
async function handleGet(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');
  const tableName = searchParams.get('tableName');
  const recordId = searchParams.get('recordId');
  const action = searchParams.get('action');
  const limit = parseInt(searchParams.get('limit') || '100');
  const offset = parseInt(searchParams.get('offset') || '0');
  
  try {
    if (action === 'summary') {
      const summary = await getAuditTrailSummary();
      return NextResponse.json(summary);
    } else if (userId) {
      const entries = await getAuditTrailEntriesByUser(userId, limit, offset);
      return NextResponse.json(entries);
    } else if (tableName && recordId) {
      const entries = await getAuditTrailEntriesByRecord(tableName, recordId);
      return NextResponse.json(entries);
    } else if (tableName) {
      const entries = await getAuditTrailEntriesByTable(tableName, limit, offset);
      return NextResponse.json(entries);
    } else {
      const entries = await getAuditTrailEntries(limit, offset);
      return NextResponse.json(entries);
    }
  } catch (error) {
    console.error('Error fetching audit trail entries:', error);
    return NextResponse.json(
      { error: 'Failed to fetch audit trail entries' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'reports', action: 'view' } });
