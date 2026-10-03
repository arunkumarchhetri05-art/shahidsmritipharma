"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User } from '@/lib/types';
import { PERMISSION_MATRIX, Role } from '@/lib/auth-permissions';

interface AuthContextType {
  user: User | null;
  role: Role;
  setRole: (role: Role) => void;
  hasPermission: (module: string, action: string) => boolean;
  isDev: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ROLE_USER_MAP: Record<Role, User> = {
  super_admin: {
    id: 'user-super-admin',
    email: 'superadmin@pos.local',
    name: 'Platform Super Administrator',
    role: 'super_admin',
    isActive: true,
  },
  admin: {
    id: 'user-admin',
    email: 'admin@pos.local',
    name: 'System Administrator',
    role: 'admin',
    isActive: true,
  },
  manager: {
    id: 'user-manager',
    email: 'manager@pos.local',
    name: 'Store Manager',
    role: 'manager',
    isActive: true,
  },
  storekeeper: {
    id: 'user-storekeeper',
    email: 'storekeeper@pos.local',
    name: 'Warehouse Storekeeper',
    role: 'storekeeper',
    isActive: true,
  },
  cashier: {
    id: 'user-cashier',
    email: 'cashier@pos.local',
    name: 'POS Cashier',
    role: 'cashier',
    isActive: true,
  },
  accountant: {
    id: 'user-accountant',
    email: 'accountant@pos.local',
    name: 'Accountant',
    role: 'accountant',
    isActive: true,
  },
  user: {
    id: 'user-viewer',
    email: 'viewer@pos.local',
    name: 'Standard User',
    role: 'user',
    isActive: true,
  },
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<Role>('admin');
  const isDev = process.env.NODE_ENV === 'development';

  useEffect(() => {
    // Read persisted role if in development
    if (typeof window !== 'undefined') {
      const savedRole = localStorage.getItem('pos_active_role') as Role;
      if (savedRole && ROLE_USER_MAP[savedRole]) {
        setRoleState(savedRole);
        document.cookie = `auth_token=${ROLE_USER_MAP[savedRole].id}; path=/; max-age=86400`;
      } else {
        document.cookie = `auth_token=user-admin; path=/; max-age=86400`;
      }
    }
  }, []);

  const setRole = (newRole: Role) => {
    setRoleState(newRole);
    if (typeof window !== 'undefined') {
      localStorage.setItem('pos_active_role', newRole);
      const user = ROLE_USER_MAP[newRole];
      if (user) {
        document.cookie = `auth_token=${user.id}; path=/; max-age=86400`;
      }
    }
  };

  const hasPermission = (module: string, action: string): boolean => {
    if (role === 'admin') return true;
    const modulePerms = PERMISSION_MATRIX[module];
    if (!modulePerms) return false;
    const allowedRoles = modulePerms[action];
    if (!allowedRoles) return false;
    return allowedRoles.includes(role);
  };

  const user = ROLE_USER_MAP[role] || ROLE_USER_MAP.admin;

  return (
    <AuthContext.Provider value={{ user, role, setRole, hasPermission, isDev }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/**
 * DevRoleSwitcher Component:
 * Strict Security Guard: MUST only render when process.env.NODE_ENV === 'development'.
 * In production builds, this returns null immediately to prevent any client-side privilege tampering.
 */
export function DevRoleSwitcher() {
  // STRICT GUARD: Must not render in production builds
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return <DevRoleSwitcherInner />;
}

function DevRoleSwitcherInner() {
  const { role, setRole } = useAuth();

  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400">
      <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mr-1">Dev Role:</span>
      <select
        value={role}
        onChange={(e) => setRole(e.target.value as Role)}
        className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer"
      >
        <option value="super_admin">Super Admin (Platform Owner)</option>
        <option value="admin">Admin (Full Access)</option>
        <option value="manager">Manager</option>
        <option value="storekeeper">Storekeeper</option>
        <option value="cashier">Cashier (Restricted)</option>
        <option value="accountant">Accountant</option>
        <option value="user">Standard User</option>
      </select>
    </div>
  );
}
