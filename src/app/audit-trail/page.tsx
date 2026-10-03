'use client';

import { AuditTrailList } from '@/components/audit-trail/audit-trail-list';
import { useLanguage } from '@/hooks/use-language';

export default function AuditTrailPage() {
  const { t } = useLanguage();

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Audit Trail</h2>
        <p className="text-sm text-muted-foreground">Track all user activities and system changes</p>
      </div>
      
      <AuditTrailList />
    </div>
  );
}