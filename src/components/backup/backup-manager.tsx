'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Download, Upload, Database, HardDrive } from 'lucide-react';
import { ResetDataDialog } from '@/components/dashboard/reset-data-dialog';

export function BackupManager() {
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleBackup = async (type: string) => {
    try {
      setIsBackingUp(true);
      
      const response = await fetch(`/api/backup?type=${type}`);
      
      if (!response.ok) {
        throw new Error('Failed to create backup');
      }
      
      // Get the filename from the Content-Disposition header
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'epharma-backup.json';
      
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }
      
      // Create a download link
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: 'Backup Created',
        description: `Backup file "${filename}" has been downloaded successfully.`
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create backup',
        variant: 'destructive'
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleRestore = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    
    if (!file) return;
    
    try {
      setIsRestoring(true);
      
      const formData = new FormData();
      formData.append('backupFile', file);
      
      const response = await fetch('/api/backup', {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) {
        throw new Error('Failed to restore backup');
      }
      
      const result = await response.json();
      
      toast({
        title: 'Backup Restored',
        description: `Successfully restored: ${result.restoredData.join(', ')}`
      });
      
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to restore backup',
        variant: 'destructive'
      });
    } finally {
      setIsRestoring(false);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Backup & Restore
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Create Backup</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <Button 
              onClick={() => handleBackup('full')} 
              disabled={isBackingUp}
              className="h-16 flex flex-col gap-1"
            >
              <HardDrive className="h-5 w-5" />
              <span>Full Backup</span>
            </Button>
            <Button 
              onClick={() => handleBackup('medicines')} 
              disabled={isBackingUp}
              variant="outline"
              className="h-16 flex flex-col gap-1"
            >
              <Database className="h-5 w-5" />
              <span>Medicines</span>
            </Button>
            <Button 
              onClick={() => handleBackup('sales')} 
              disabled={isBackingUp}
              variant="outline"
              className="h-16 flex flex-col gap-1"
            >
              <Database className="h-5 w-5" />
              <span>Sales</span>
            </Button>
            <Button 
              onClick={() => handleBackup('purchase-orders')} 
              disabled={isBackingUp}
              variant="outline"
              className="h-16 flex flex-col gap-1"
            >
              <Database className="h-5 w-5" />
              <span>Purchase Orders</span>
            </Button>
          </div>
        </div>
        
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Restore Backup</h3>
          <div className="flex flex-col gap-3">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleRestore}
              accept=".json"
              className="hidden"
            />
            <Button 
              onClick={triggerFileSelect} 
              disabled={isRestoring}
              className="h-16 flex flex-col gap-1"
            >
              <Upload className="h-5 w-5" />
              <span>Select Backup File</span>
            </Button>
            <p className="text-sm text-muted-foreground">
              Upload a previously created backup file to restore your data.
            </p>
          </div>
        </div>
        
        <div className="space-y-4 pt-4 border-t border-destructive/20">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-destructive">Flush Operational / Test Data</h3>
              <p className="text-sm text-muted-foreground">
                Delete all sales, purchases, stock movements, and journal records while preserving your item list and company setup. Resets bill numbers and serial counters to 1.
              </p>
            </div>
            <ResetDataDialog variant="button" />
          </div>
        </div>

        <div className="rounded-lg border bg-muted p-4">
          <h4 className="font-semibold mb-2">Important Notes</h4>
          <ul className="text-sm space-y-1 text-muted-foreground">
            <li>• Full backups include all data in the system</li>
            <li>• Backup files are in JSON format</li>
            <li>• Restoring will overwrite existing data</li>
            <li>• Always backup before making major changes</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}