'use client';

import { EDIManager } from '@/components/edi/edi-manager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function EDIManagerPage() {
  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>EDI Manager</CardTitle>
        </CardHeader>
        <CardContent>
          <EDIManager />
        </CardContent>
      </Card>
    </div>
  );
}