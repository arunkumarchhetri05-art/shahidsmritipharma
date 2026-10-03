'use client';

import { SeasonalAdjustments } from '@/components/inventory/seasonal-adjustments';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function SeasonalAdjustmentsPage() {
  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Seasonal Adjustments</CardTitle>
        </CardHeader>
        <CardContent>
          <SeasonalAdjustments />
        </CardContent>
      </Card>
    </div>
  );
}