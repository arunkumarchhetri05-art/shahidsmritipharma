'use client';

import { CustomerManagement } from '@/components/customers/customer-management';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function CustomerManagementPage() {
  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Customer Management & Loyalty Programs</CardTitle>
        </CardHeader>
        <CardContent>
          <CustomerManagement />
        </CardContent>
      </Card>
    </div>
  );
}