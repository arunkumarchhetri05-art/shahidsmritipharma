'use client';

import { ApiIntegrationManager } from '@/components/api/api-integration-manager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function ApiIntegrationsPage() {
  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>API Integrations</CardTitle>
        </CardHeader>
        <CardContent>
          <ApiIntegrationManager />
        </CardContent>
      </Card>
    </div>
  );
}