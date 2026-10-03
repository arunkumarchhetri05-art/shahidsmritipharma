'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Download, Upload, Eye } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';

interface EDITransaction {
  id: string;
  type: string;
  direction: string;
  status: string;
  content: string;
  parsedData: any;
  error?: string;
  createdAt: string;
  processedAt?: string;
}

export function EDIManager() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [transactions, setTransactions] = useState<EDITransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewContent, setViewContent] = useState<string>('');
  const [viewTitle, setViewTitle] = useState<string>('');
  const [processType, setProcessType] = useState<string>('850');
  const [processContent, setProcessContent] = useState<string>('');
  const [generateType, setGenerateType] = useState<string>('850');
  const [generateData, setGenerateData] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Fetch all EDI transactions
  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/edi/transactions');
      if (!response.ok) throw new Error('Failed to fetch transactions');
      const data = await response.json();
      setTransactions(data);
    } catch (error) {
      toast({
        title: t('error'),
        description: t('edi_transactions_fetch_error'),
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Process EDI document
  const handleProcessEDI = async () => {
    if (!processContent.trim()) {
      toast({
        title: t('error'),
        description: t('edi_content_required'),
        variant: 'destructive'
      });
      return;
    }

    try {
      setIsProcessing(true);
      const response = await fetch('/api/edi/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: processType,
          content: processContent
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to process EDI document');
      }

      const result = await response.json();
      
      toast({
        title: t('success'),
        description: t('edi_processed_successfully', { id: result.purchaseOrderId || result.invoiceId })
      });

      setProcessContent('');
      fetchTransactions();
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('edi_process_error'),
        variant: 'destructive'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Generate EDI document
  const handleGenerateEDI = async () => {
    if (!generateData.trim()) {
      toast({
        title: t('error'),
        description: t('edi_data_required'),
        variant: 'destructive'
      });
      return;
    }

    try {
      let parsedData;
      try {
        parsedData = JSON.parse(generateData);
      } catch (e) {
        throw new Error('Invalid JSON format');
      }

      setIsGenerating(true);
      const response = await fetch('/api/edi/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: generateType,
          data: parsedData
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate EDI document');
      }

      const result = await response.json();
      
      // Show the generated EDI content
      setViewContent(result.ediContent || '');
      setViewTitle(t('generated_edi_content'));
      
      toast({
        title: t('success'),
        description: t('edi_generated_successfully')
      });

      setGenerateData('');
    } catch (error) {
      toast({
        title: t('error'),
        description: error instanceof Error ? error.message : t('edi_generate_error'),
        variant: 'destructive'
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // View transaction content
  const handleViewContent = (content: string, title: string) => {
    setViewContent(content);
    setViewTitle(title);
  };

  // Download transaction content
  const handleDownloadContent = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Fetch transactions on component mount
  useEffect(() => {
    fetchTransactions();
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">{t('edi_manager')}</h2>
      
      <Tabs defaultValue="transactions">
        <TabsList>
          <TabsTrigger value="transactions">{t('edi_transactions')}</TabsTrigger>
          <TabsTrigger value="process">{t('process_edi')}</TabsTrigger>
          <TabsTrigger value="generate">{t('generate_edi')}</TabsTrigger>
        </TabsList>
        
        <TabsContent value="transactions">
          <Card>
            <CardHeader>
              <CardTitle>{t('edi_transaction_history')}</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex justify-center items-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('type')}</TableHead>
                      <TableHead>{t('direction')}</TableHead>
                      <TableHead>{t('status')}</TableHead>
                      <TableHead>{t('created_at')}</TableHead>
                      <TableHead>{t('actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((transaction) => (
                      <TableRow key={transaction.id}>
                        <TableCell>
                          <span className="font-medium">EDI {transaction.type}</span>
                        </TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            transaction.direction === 'inbound' 
                              ? 'bg-blue-100 text-blue-800' 
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {transaction.direction === 'inbound' ? t('inbound') : t('outbound')}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            transaction.status === 'processed' 
                              ? 'bg-green-100 text-green-800' 
                              : transaction.status === 'error' 
                                ? 'bg-red-100 text-red-800' 
                                : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {transaction.status === 'processed' 
                              ? t('processed') 
                              : transaction.status === 'error' 
                                ? t('error') 
                                : t('pending')}
                          </span>
                        </TableCell>
                        <TableCell>
                          {new Date(transaction.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem 
                                onClick={() => handleViewContent(transaction.content, `${t('edi_content')} - ${transaction.id}`)}
                              >
                                <Eye className="mr-2 h-4 w-4" />
                                {t('view_content')}
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => handleDownloadContent(transaction.content, `edi-${transaction.id}.txt`)}
                              >
                                <Download className="mr-2 h-4 w-4" />
                                {t('download')}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="process">
          <Card>
            <CardHeader>
              <CardTitle>{t('process_edi_document')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="processType">{t('edi_type')}</Label>
                  <Select value={processType} onValueChange={setProcessType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="850">EDI 850 - {t('purchase_order')}</SelectItem>
                      <SelectItem value="810">EDI 810 - {t('invoice')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="processContent">{t('edi_content')}</Label>
                <Textarea
                  id="processContent"
                  value={processContent}
                  onChange={(e) => setProcessContent(e.target.value)}
                  rows={10}
                  placeholder={t('paste_edi_content_here')}
                />
              </div>
              
              <Button 
                onClick={handleProcessEDI} 
                disabled={isProcessing}
              >
                {isProcessing ? t('processing') : t('process_edi')}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="generate">
          <Card>
            <CardHeader>
              <CardTitle>{t('generate_edi_document')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="generateType">{t('edi_type')}</Label>
                  <Select value={generateType} onValueChange={setGenerateType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="850">EDI 850 - {t('purchase_order')}</SelectItem>
                      <SelectItem value="810">EDI 810 - {t('invoice')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="generateData">{t('edi_data')} (JSON)</Label>
                <Textarea
                  id="generateData"
                  value={generateData}
                  onChange={(e) => setGenerateData(e.target.value)}
                  rows={10}
                  placeholder={t('enter_edi_data_json')}
                />
              </div>
              
              <Button 
                onClick={handleGenerateEDI} 
                disabled={isGenerating}
              >
                {isGenerating ? t('generating') : t('generate_edi')}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      <Dialog 
        open={!!viewContent} 
        onOpenChange={(open) => !open && setViewContent('')}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{viewTitle}</DialogTitle>
          </DialogHeader>
          <div className="bg-gray-100 p-4 rounded-md">
            <pre className="whitespace-pre-wrap break-words text-sm">
              {viewContent}
            </pre>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}