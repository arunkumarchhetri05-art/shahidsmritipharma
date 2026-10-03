export type DocumentType = 
  | 'INVOICE' 
  | 'QUOTATION' 
  | 'PURCHASE_ORDER' 
  | 'PURCHASE_RETURN'
  | 'SALES_RETURN'
  | 'GRN' 
  | 'PURCHASE_REQUISITION';

export interface DocumentNumberingConfig {
  id: string;
  branchId: string;
  documentType: DocumentType;
  prefix: string;
  startingNumber: number;
  currentNumber: number;
  paddingDigits: number;
  resetOnFiscalYear: boolean;
  fiscalYearId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Format a document number given its components
 */
export function formatDocumentNumber(prefix: string, sequence: number, padding: number): string {
  const cleanPrefix = (prefix || '').replace(/[-_]+$/, '');
  const paddedNum = String(sequence).padStart(Math.max(1, padding || 4), '0');
  return `${cleanPrefix}-${paddedNum}`;
}
