'use client';

import { InventoryAnalysis } from '@/components/inventory/inventory-analysis';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function InventoryAnalysisPage() {
  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Inventory Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <InventoryAnalysis />
        </CardContent>
      </Card>
    </div>
  );
}