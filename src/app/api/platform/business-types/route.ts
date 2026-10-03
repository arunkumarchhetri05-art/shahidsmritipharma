import { NextResponse } from 'next/server';
import { 
  getBusinessTypes, 
  getActiveBusinessType, 
  setActiveBusinessType,
  BUSINESS_TYPE_TEMPLATES 
} from '@/lib/db/business-types';
import { withAuth } from '@/lib/auth-middleware';

// GET /api/platform/business-types - Retrieve vertical templates and current active type
export const GET = withAuth(
  async () => {
    try {
      const [businessTypes, active] = await Promise.all([
        getBusinessTypes(),
        getActiveBusinessType(),
      ]);

      return NextResponse.json({
        success: true,
        data: {
          businessTypes,
          activeTypeId: active.typeId,
          activeTemplate: active.template,
          isConfigured: active.isConfigured,
          configuredAt: active.configuredAt,
          configuredBy: active.configuredBy,
          availableTemplates: BUSINESS_TYPE_TEMPLATES,
        },
      });
    } catch (error: any) {
      console.error('Error fetching business types:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch business types' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'settings', action: 'view' } }
);

// POST /api/platform/business-types - Deploy or switch active business vertical (Super Admin only)
export const POST = withAuth(
  async (request: Request, { user }: { user: any }) => {
    try {
      const body = await request.json();
      const { typeId } = body;

      if (!typeId) {
        return NextResponse.json(
          { success: false, error: 'typeId is required' },
          { status: 400 }
        );
      }

      if (!BUSINESS_TYPE_TEMPLATES[typeId]) {
        return NextResponse.json(
          { 
            success: false, 
            error: `Invalid business type "${typeId}". Supported types: ${Object.keys(BUSINESS_TYPE_TEMPLATES).join(', ')}` 
          },
          { status: 400 }
        );
      }

      const result = await setActiveBusinessType(typeId, user.username || user.email || 'SUPER_ADMIN');

      return NextResponse.json({
        success: true,
        message: `Deployment successfully updated to vertical: ${result.template.displayName}`,
        data: result,
      });
    } catch (error: any) {
      console.error('Error updating deployment business type:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to switch business type' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'platform_config', action: 'edit' } }
);
