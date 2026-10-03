export type Role = 'super_admin' | 'admin' | 'manager' | 'cashier' | 'storekeeper' | 'accountant' | 'user';

export const DEFAULT_PERMISSION_MATRIX: Record<string, Record<string, Role[]>> = {
  platform_config: {
    view: ['super_admin'],
    create: ['super_admin'],
    edit: ['super_admin'],
    delete: ['super_admin'],
  },
  production_reset: {
    view: ['super_admin', 'admin'],
    execute: ['super_admin', 'admin'],
  },
  inventory: {
    view: ['super_admin', 'admin', 'manager', 'cashier', 'storekeeper', 'accountant', 'user'],
    create: ['super_admin', 'admin', 'manager', 'storekeeper'],
    edit: ['super_admin', 'admin', 'manager', 'storekeeper'],
    delete: ['super_admin', 'admin'],
  },
  sales: {
    view: ['super_admin', 'admin', 'manager', 'cashier', 'accountant', 'user'],
    create: ['super_admin', 'admin', 'manager', 'cashier'],
    edit: ['super_admin', 'admin', 'manager'],
    delete: ['super_admin', 'admin'],
  },
  purchases: {
    view: ['super_admin', 'admin', 'manager', 'storekeeper', 'accountant'],
    create: ['super_admin', 'admin', 'manager', 'storekeeper'],
    edit: ['super_admin', 'admin', 'manager', 'storekeeper'],
    delete: ['super_admin', 'admin'],
  },
  reports: {
    view: ['super_admin', 'admin', 'manager', 'accountant'],
    create: ['super_admin', 'admin', 'accountant'],
    edit: ['super_admin', 'admin'],
    delete: ['super_admin', 'admin'],
  },
  settings: {
    view: ['super_admin', 'admin', 'manager', 'cashier', 'storekeeper', 'accountant', 'user'],
    edit: ['super_admin', 'admin'],
    delete: ['super_admin', 'admin'],
  },
  users: {
    view: ['super_admin', 'admin'],
    create: ['super_admin', 'admin'],
    edit: ['super_admin', 'admin'],
    delete: ['super_admin', 'admin'],
  },
};

export const PERMISSION_MATRIX: Record<string, Record<string, Role[]>> = JSON.parse(
  JSON.stringify(DEFAULT_PERMISSION_MATRIX)
);

export function updateRuntimePermissions(matrix: Record<string, Record<string, Role[]>>) {
  for (const module of Object.keys(matrix)) {
    if (!PERMISSION_MATRIX[module]) {
      PERMISSION_MATRIX[module] = {};
    }
    Object.assign(PERMISSION_MATRIX[module], matrix[module]);
  }
}

export function hasPermission(role: string, module: string, action: string): boolean {
  if (role === 'super_admin') return true;
  // platform_config is restricted to super_admin only
  if (module === 'platform_config') {
    return false;
  }
  if (role === 'admin') return true;
  const modulePerms = PERMISSION_MATRIX[module];
  if (!modulePerms) return false;
  const allowedRoles = modulePerms[action];
  if (!allowedRoles) return false;
  return allowedRoles.includes(role as Role);
}
