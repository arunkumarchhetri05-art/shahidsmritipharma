import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth-middleware';
import { exportDeploymentTemplate, listDeploymentTemplates } from '@/lib/db/deployment-templates';

// GET /api/admin/deployment-templates - List existing deployment template snapshots
export const GET = withAuth(
  async () => {
    try {
      const templates = await listDeploymentTemplates();
      return NextResponse.json({ success: true, data: templates });
    } catch (error: any) {
      console.error('Error listing deployment templates:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to list templates' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'production_reset', action: 'view' } }
);

// POST /api/admin/deployment-templates - Export a new deployment template snapshot
export const POST = withAuth(
  async (request: Request, { user }: { user: any }) => {
    try {
      const body = await request.json();
      const { templateName, description, mode } = body;

      if (!templateName || !templateName.trim()) {
        return NextResponse.json(
          { success: false, error: 'templateName is required' },
          { status: 400 }
        );
      }

      if (mode !== 'current_live' && mode !== 'generic_empty') {
        return NextResponse.json(
          { success: false, error: 'mode must be "current_live" or "generic_empty"' },
          { status: 400 }
        );
      }

      const result = await exportDeploymentTemplate({
        templateName: templateName.trim(),
        description: description || '',
        mode,
        performedByUserId: user.id || user.userId || 'admin',
        performedByUserName: user.name || user.username || 'System Administrator',
      });

      return NextResponse.json({
        success: true,
        message: `Deployment template "${result.manifest.templateName}" successfully exported.`,
        data: result,
      });
    } catch (error: any) {
      console.error('Error exporting deployment template:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to export deployment template' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'production_reset', action: 'execute' } }
);
