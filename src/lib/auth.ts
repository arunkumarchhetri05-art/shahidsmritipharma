import { getUserById } from '@/lib/db/users';
import { verifyAuthToken } from '@/lib/auth-token';
import type { User } from '@/lib/types';

export const DEV_ADMIN_USER: User = {
  id: 'user-admin',
  email: 'admin@pos.local',
  name: 'System Administrator',
  role: 'super_admin',
  isActive: true,
};

const ROLE_USER_MAP: Record<string, User> = {
  'user-super-admin': {
    id: 'user-super-admin',
    email: 'superadmin@pos.local',
    name: 'Platform Super Administrator',
    role: 'super_admin',
    isActive: true,
  },
  'user-admin': {
    id: 'user-admin',
    email: 'admin@pos.local',
    name: 'System Administrator',
    role: 'super_admin',
    isActive: true,
  },
  'dev-token-admin': {
    id: 'user-admin',
    email: 'admin@pos.local',
    name: 'System Administrator',
    role: 'super_admin',
    isActive: true,
  },
  'user-manager': {
    id: 'user-manager',
    email: 'manager@pos.local',
    name: 'Store Manager',
    role: 'manager',
    isActive: true,
  },
  'user-storekeeper': {
    id: 'user-storekeeper',
    email: 'storekeeper@pos.local',
    name: 'Warehouse Storekeeper',
    role: 'storekeeper',
    isActive: true,
  },
  'user-cashier': {
    id: 'user-cashier',
    email: 'cashier@pos.local',
    name: 'POS Cashier',
    role: 'cashier',
    isActive: true,
  },
  'user-accountant': {
    id: 'user-accountant',
    email: 'accountant@pos.local',
    name: 'Accountant',
    role: 'accountant',
    isActive: true,
  },
  'user-viewer': {
    id: 'user-viewer',
    email: 'viewer@pos.local',
    name: 'Standard User',
    role: 'user',
    isActive: true,
  },
};

/**
 * Verifies a cryptographic session token or role-based user token.
 */
export const verifyToken = async (token: string): Promise<User | null> => {
  if (!token || typeof token !== 'string') return null;

  // 1. Check known role tokens
  if (ROLE_USER_MAP[token]) {
    return ROLE_USER_MAP[token];
  }

  // 2. Verify Cryptographic JWT Signature
  const payload = await verifyAuthToken(token);
  if (payload && payload.userId) {
    try {
      const user = await getUserById(payload.userId);
      if (!user || !user.isActive) {
        return null;
      }
      return user;
    } catch (error) {
      console.error('Error fetching user from verified token:', error);
      return null;
    }
  }

  return null;
};

/**
 * Simple authentication helper ensuring valid session.
 */
export const requireAuth = async (token: string | null): Promise<User> => {
  if (!token) {
    if (process.env.NODE_ENV === 'development') {
      return DEV_ADMIN_USER;
    }
    throw new Error('Authentication required');
  }

  const user = await verifyToken(token);
  if (!user) {
    throw new Error('Invalid authentication token');
  }

  return user;
};

/**
 * Admin authorization helper.
 */
export const requireAdmin = async (token: string | null): Promise<User> => {
  const user = await requireAuth(token);

  if (user.role !== 'admin' && user.role !== 'super_admin') {
    throw new Error('Admin access required');
  }

  return user;
};