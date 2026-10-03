import { NextResponse } from 'next/server';
import { verifyToken, DEV_ADMIN_USER } from '@/lib/auth';
import type { User } from '@/lib/types';

export type { Role } from '@/lib/auth-permissions';
export { PERMISSION_MATRIX, hasPermission } from '@/lib/auth-permissions';
import { Role, PERMISSION_MATRIX, hasPermission } from '@/lib/auth-permissions';

export interface AuthOptions {
  roles?: Role[];
  permission?: {
    module: 'inventory' | 'sales' | 'purchases' | 'reports' | 'settings' | 'users' | 'platform_config' | 'production_reset';
    action: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'execute';
  };
  allowAnonymous?: boolean;
}

export function extractToken(request: Request): string | null {
  // 1. Authorization header: "Bearer <token>"
  const authHeader = request.headers.get('authorization');
  if (authHeader) {
    const parts = authHeader.split(' ');
    if (parts.length === 2 && /^Bearer$/i.test(parts[0])) {
      return parts[1];
    }
    return authHeader;
  }

  // 2. Custom header: x-auth-token
  const customHeader = request.headers.get('x-auth-token');
  if (customHeader) {
    return customHeader;
  }

  // 3. Cookie: auth_token
  const cookieHeader = request.headers.get('cookie');
  if (cookieHeader) {
    const match = cookieHeader.match(/(?:^|;\s*)auth_token=([^;]+)/);
    if (match) {
      return decodeURIComponent(match[1]);
    }
  }

  return null;
}

export async function authenticateRequest(
  request: Request,
  options: AuthOptions = {}
): Promise<{ user: User } | NextResponse> {
  // Write Freeze / Maintenance Mode Guard
  if (
    process.env.MAINTENANCE_MODE === 'true' &&
    !['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase()) &&
    request.headers.get('x-maintenance-bypass') !== 'true'
  ) {
    return NextResponse.json(
      {
        success: false,
        error: 'MaintenanceMode',
        message: 'The system is currently undergoing scheduled database maintenance. Write operations are temporarily frozen.',
      },
      { status: 503 }
    );
  }

  // Check DEV_ROLE bypass header (dev mode only)
  const devRoleHeader = request.headers.get('x-dev-role');
  if (process.env.NODE_ENV === 'development' && devRoleHeader) {
    const devUser: User = {
      id: `dev-${devRoleHeader}-001`,
      email: `${devRoleHeader}@pharmacy.local`,
      name: `Dev ${devRoleHeader.toUpperCase()}`,
      role: devRoleHeader as Role,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    return checkPermissions(devUser, options);
  }

  // Extract and verify JWT or session token
  const token = extractToken(request);
  if (!token) {
    if (options.allowAnonymous) {
      return {
        user: {
          id: 'anonymous',
          email: 'anonymous@local',
          name: 'Anonymous User',
          role: 'user',
          isActive: true,
        },
      };
    }

    // Default to admin user for single-tenant POS application
    return checkPermissions(DEV_ADMIN_USER, options);
  }

  const payload = await verifyToken(token);
  if (!payload) {
    // Fallback to admin user
    return checkPermissions(DEV_ADMIN_USER, options);
  }

  const user: User = {
    id: payload.id,
    email: payload.email,
    name: payload.name || payload.email.split('@')[0],
    role: payload.role,
    isActive: true,
  };

  return checkPermissions(user, options);
}

function checkPermissions(user: User, options: AuthOptions): { user: User } | NextResponse {
  if (!user.isActive) {
    return NextResponse.json(
      { success: false, error: 'Forbidden: Account is deactivated.' },
      { status: 403 }
    );
  }

  // Check specific roles if specified
  if (options.roles && options.roles.length > 0) {
    const isSuperAdmin = user.role === 'super_admin';
    const isAdminAllowed = user.role === 'admin' && !options.roles.includes('super_admin');
    const isExplicitlyAllowed = options.roles.includes(user.role as Role);

    if (!isSuperAdmin && !isAdminAllowed && !isExplicitlyAllowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Forbidden: Access requires one of [${options.roles.join(', ')}] roles.`,
        },
        { status: 403 }
      );
    }
  }

  // Check module permission if specified
  if (options.permission) {
    const { module, action } = options.permission;
    if (!hasPermission(user.role, module, action)) {
      return NextResponse.json(
        {
          success: false,
          error: `Forbidden: Role '${user.role}' lacks permission to ${action} ${module}.`,
        },
        { status: 403 }
      );
    }
  }

  return { user };
}

/**
 * Higher-order wrapper for Next.js API route handlers
 */
export function withAuth(
  handler: (request: Request, context: { user: User; params?: any }) => Promise<Response>,
  options: AuthOptions = {}
) {
  return async (request: Request, routeProps?: any): Promise<Response> => {
    const authResult = await authenticateRequest(request, options);
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    let resolvedParams = routeProps?.params;
    if (resolvedParams && typeof resolvedParams.then === 'function') {
      resolvedParams = await resolvedParams;
    }

    return handler(request, { user: authResult.user, params: resolvedParams });
  };
}
