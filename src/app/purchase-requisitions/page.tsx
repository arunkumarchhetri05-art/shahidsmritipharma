'use client';

import { PurchaseRequisitions } from '@/components/purchase/purchase-requisitions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function PurchaseRequisitionsPage() {
  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Purchase Requisitions</CardTitle>
        </CardHeader>
        <CardContent>
          <PurchaseRequisitions />
        </CardContent>
      </Card>
    </div>
  );
}