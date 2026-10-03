import { NextResponse } from 'next/server';
import { getResetDryRun, executeProductionReset, getActiveStoreName } from '@/lib/db/reset-data';
import { authenticateRequest } from '@/lib/auth-middleware';

export async function GET(request: Request) {
  // Authorization check for dry-run inspection
  const authResult = await authenticateRequest(request, {
    permission: { module: 'production_reset', action: 'view' },
  });

  if (!('user' in authResult) || !authResult.user) {
    // Check dev token
    const isDev = process.env.NODE_ENV === 'development';
    const configuredToken = process.env.ADMIN_RESET_TOKEN;
    const providedToken =
      request.headers.get('x-admin-reset-token') ||
      request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');

    if (!isDev || !configuredToken || providedToken !== configuredToken) {
      return NextResponse.json(
        {
          success: false,
          error: 'Forbidden: Requires admin or super_admin role with production_reset view permission.',
        },
        { status: 403 }
      );
    }
  }

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('mode') === 'clean_slate' ? 'clean_slate' : 'operational_flush';
  const resetBusinessConfig = searchParams.get('resetBusinessConfig') === 'true';

  try {
    const report = await getResetDryRun(mode, resetBusinessConfig);
    return NextResponse.json({
      success: true,
      dryRun: true,
      report,
    });
  } catch (error: any) {
    console.error('Error generating dry run report:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to generate dry run report' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let performedByUserId = 'dev-admin-token';
  let performedByUserName = 'Dev Admin (Token)';
  let userRole = 'admin';
  let isAuthorized = false;

  // Path A: Authenticated Admin or Super Admin with production_reset.execute permission
  const authResult = await authenticateRequest(request, {
    permission: { module: 'production_reset', action: 'execute' },
  });

  if ('user' in authResult && authResult.user) {
    isAuthorized = true;
    performedByUserId = authResult.user.id;
    performedByUserName = authResult.user.name || authResult.user.email;
    userRole = authResult.user.role;
  } else {
    // Path B: Development-only secret token bypass
    const isDev = process.env.NODE_ENV === 'development';
    const configuredToken = process.env.ADMIN_RESET_TOKEN;
    const providedToken =
      request.headers.get('x-admin-reset-token') ||
      request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');

    if (isDev && configuredToken && providedToken === configuredToken) {
      isAuthorized = true;
      performedByUserId = 'dev-admin-token';
      performedByUserName = 'Dev Admin (Secret Token)';
      userRole = 'super_admin';
    }
  }

  if (!isAuthorized) {
    return NextResponse.json(
      {
        success: false,
        error:
          'Forbidden: Execution requires admin or super_admin role with production_reset execute permission.',
      },
      { status: 403 }
    );
  }

  const ipAddress =
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    request.headers.get('x-real-ip') ||
    '127.0.0.1';

  let body: any = {};
  try {
    body = await request.json();
  } catch (_) {
    body = {};
  }

  const { searchParams } = new URL(request.url);
  const isDryRun = searchParams.get('dryRun') === 'true' || body.dryRun === true;
  const mode = (body.mode === 'clean_slate' || body.action === 'purge_catalog') ? 'clean_slate' : 'operational_flush';
  const resetBusinessConfig = body.resetBusinessConfig === true;

  try {
    // Dry-run mode: report only, no mutation
    if (isDryRun) {
      const report = await getResetDryRun(mode, resetBusinessConfig);
      return NextResponse.json({
        success: true,
        dryRun: true,
        message: 'DRY-RUN INSPECTION: No records have been deleted or modified.',
        report,
      });
    }

    // Real Execution mode: Requires exact store name confirmation
    const confirmationStoreName = (body.confirmationPhrase || body.storeName || '').trim();
    if (!confirmationStoreName) {
      const activeName = await getActiveStoreName();
      return NextResponse.json(
        {
          success: false,
          error: `Missing confirmation store name. You must enter the exact store name: "${activeName}".`,
        },
        { status: 400 }
      );
    }

    const result = await executeProductionReset({
      mode,
      confirmationStoreName,
      resetBusinessConfig,
      performedByUserId,
      performedByUserName,
      role: userRole,
      ipAddress,
    });

    return NextResponse.json({
      success: true,
      dryRun: false,
      message:
        mode === 'clean_slate'
          ? 'Production Clean Slate complete: All operational records and test catalog purged.'
          : 'Operational Flush complete: All test transactions cleared and sequences restarted from 1. Master catalog preserved.',
      result,
    });
  } catch (error: any) {
    console.error('Error in POST /api/admin/reset-data:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to execute reset operation',
      },
      { status: 500 }
    );
  }
}
