'use client';

import { SupplierManagement } from '@/components/suppliers/supplier-management';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function SupplierManagementPage() {
  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Supplier Management</CardTitle>
        </CardHeader>
        <CardContent>
          <SupplierManagement />
        </CardContent>
      </Card>
    </div>
  );
}