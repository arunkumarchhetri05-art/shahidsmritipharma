import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { 
  getAlertSettingsWithCategoryStatus, 
  updateAlertSettings 
} from '@/lib/db/alerts';

// GET /api/alerts - Get alert settings and whether any category tracks expiry
async function handleGet() {
  try {
    const data = await getAlertSettingsWithCategoryStatus();
    return NextResponse.json({ success: true, ...data });
  } catch (error: any) {
    console.error('Error fetching alert settings:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch alert settings' }, 
      { status: 500 }
    );
  }
}

// PUT /api/alerts - Update alert thresholds
async function handlePut(request: Request, user: any) {
  try {
    const body = await request.json();
    const { globalLowStockThreshold, expiryAlertLeadDays } = body;

    const updated = await updateAlertSettings(
      {
        globalLowStockThreshold: globalLowStockThreshold !== undefined ? Number(globalLowStockThreshold) : undefined,
        expiryAlertLeadDays: expiryAlertLeadDays !== undefined ? Number(expiryAlertLeadDays) : undefined,
      },
      user?.userId || 'admin',
      user?.name || 'Administrator'
    );

    return NextResponse.json({ success: true, settings: updated });
  } catch (error: any) {
    console.error('Error updating alert settings:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update alert settings' }, 
      { status: 400 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'settings', action: 'view' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'settings', action: 'edit' } });
