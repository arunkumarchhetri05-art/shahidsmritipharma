import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth-middleware';
import { 
  DEFAULT_PERMISSION_MATRIX, 
  PERMISSION_MATRIX, 
  updateRuntimePermissions, 
  Role 
} from '@/lib/auth-permissions';
import { getSystemSetting, setSystemSetting } from '@/lib/db/settings';

// GET /api/permissions - Get active permission matrix and defaults
export const GET = withAuth(
  async () => {
    try {
      const saved = await getSystemSetting<Record<string, Record<string, Role[]>> | null>(
        'permission_matrix',
        null
      );

      if (saved) {
        updateRuntimePermissions(saved);
      }

      return NextResponse.json({
        success: true,
        data: saved || PERMISSION_MATRIX,
        defaults: DEFAULT_PERMISSION_MATRIX,
      });
    } catch (error: any) {
      console.error('Error fetching permissions matrix:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch permissions matrix' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'users', action: 'view' } }
);

// PUT /api/permissions - Update permission matrix (Admin only with self-lockout guard & audit logging)
export const PUT = withAuth(
  async (request: Request) => {
    try {
      const user = (request as any).user;
      if (user?.role !== 'admin') {
        return NextResponse.json(
          { success: false, error: 'Access denied: Only administrators can modify system permissions' },
          { status: 403 }
        );
      }

      const body = await request.json();
      const newMatrix = body.matrix;

      if (!newMatrix || typeof newMatrix !== 'object') {
        return NextResponse.json(
          { success: false, error: 'Valid matrix object is required' },
          { status: 400 }
        );
      }

      // Safeguard: Prevent Admin self-lockout
      const criticalPermissions = [
        { module: 'users', action: 'edit' },
        { module: 'users', action: 'view' },
        { module: 'settings', action: 'edit' },
        { module: 'settings', action: 'view' },
      ];

      for (const { module, action } of criticalPermissions) {
        if (!newMatrix[module]?.[action]?.includes('admin')) {
          return NextResponse.json(
            { 
              success: false, 
              error: `Self-lockout safeguard: Administrator role cannot be revoked from ${module}:${action}. Admin recovery guarantee must remain intact.` 
            },
            { status: 400 }
          );
        }
      }

      // Retrieve previous matrix for audit trail diff
      const oldMatrix = await getSystemSetting<Record<string, Record<string, Role[]>> | null>(
        'permission_matrix',
        DEFAULT_PERMISSION_MATRIX
      );

      // Save to persistent database
      await setSystemSetting('permission_matrix', newMatrix);

      // Update runtime memory
      updateRuntimePermissions(newMatrix);

      // Log to audit trail
      try {
        const { addAuditTrailEntry } = await import('@/lib/db/audit-trail');
        await addAuditTrailEntry({
          userId: user.id || 'admin',
          userName: user.name || user.email || 'Administrator',
          tableName: 'permission_matrix',
          recordId: 'permission_matrix',
          action: 'UPDATE',
          oldValue: oldMatrix,
          newValue: newMatrix,
        });
      } catch (auditErr) {
        console.error('Failed to write permission change to audit trail:', auditErr);
      }

      return NextResponse.json({
        success: true,
        data: newMatrix,
        message: 'Permission matrix updated successfully and recorded in audit trail',
      });
    } catch (error: any) {
      console.error('Error saving permission matrix:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to update permission matrix' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'users', action: 'edit' } }
);
