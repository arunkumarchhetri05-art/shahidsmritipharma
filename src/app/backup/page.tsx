'use client';

import { BackupManager } from '@/components/backup/backup-manager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function BackupPage() {
  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Backup & Restore</CardTitle>
        </CardHeader>
        <CardContent>
          <BackupManager />
        </CardContent>
      </Card>
    </div>
  );
}