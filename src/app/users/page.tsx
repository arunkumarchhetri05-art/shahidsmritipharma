'use client';

import { UserManager } from '@/components/users/user-manager';
import { useLanguage } from '@/hooks/use-language';

export default function UsersPage() {
  const { t } = useLanguage();

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">User Management</h2>
        <p className="text-sm text-muted-foreground">Manage system users and their permissions</p>
      </div>
      
      <UserManager />
    </div>
  );
}