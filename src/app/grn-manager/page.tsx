'use client';

import { GRNManager } from '@/components/purchase/grn-manager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function GRNManagerPage() {
  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Goods Receipt Note (GRN) Manager</CardTitle>
        </CardHeader>
        <CardContent>
          <GRNManager />
        </CardContent>
      </Card>
    </div>
  );
}