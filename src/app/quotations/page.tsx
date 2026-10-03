'use client';

import { QuotationsManager } from '@/components/sales/quotations-manager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function QuotationsPage() {
  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Quotations Manager</CardTitle>
        </CardHeader>
        <CardContent>
          <QuotationsManager />
        </CardContent>
      </Card>
    </div>
  );
}