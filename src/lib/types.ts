export interface Medicine {
  id: string;
  name: string;
  nepaliName?: string;
  price: number;
  stock: number;
  manufacturer?: string;
  batch?: string;
  category?: string;
  expiryDate?: string;
  itemCode?: string;
  unit?: string;
  costPrice?: number;
  lastPurchaseDate?: string;
  minStockLevel?: number;
  maxStockLevel?: number;
  location?: string;
  isSerialized?: boolean;
  taxCategoryId?: string; // Add tax category ID
  genericName?: string;
  brand?: string;
  requiresPrescription?: boolean;
  isControlled?: boolean;
  mrp?: number;
  wholesalePrice?: number;
  lastPurchaseCost?: number;
  pricingMethod?: 'manual' | 'markup' | 'margin' | 'mrp';
  defaultMarkupPercent?: number;
  defaultMarginPercent?: number;
  barcode?: string;
  isActive?: boolean;
}

export interface Location {
  id: string;
  name: string;
  address?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  isActive: boolean;
  taxRate?: number;
  createdAt?: string;
}

export interface BatchInventory {
  id: number;
  medicineId: string;
  batchNumber: string;
  expiryDate?: string;
  quantity: number;
  costPrice?: number;
  receivedDate?: string;
  supplierId?: string; // Track supplier for this batch
  location?: string; // For multi-location support
}

export interface StockMovement {
  id: number;
  medicineId: string;
  batchId?: number;
  movementType: 'IN' | 'OUT' | 'ADJUSTMENT';
  quantity: number;
  referenceType?: 'SALE' | 'PURCHASE' | 'PURCHASE_RETURN' | 'SALES_RETURN' | 'OPENING_STOCK' | 'ADJUSTMENT' | 'DAMAGE' | 'TRANSFER_IN' | 'TRANSFER_OUT' | 'TRANSFER';
  referenceId?: string;
  createdAt?: string;
  createdBy?: string;
  costPrice?: number; // For costing
  sellingPrice?: number; // For profit calculation
  uom?: string;
  conversionFactor?: number;
}

export interface Supplier {
  id: string;
  name: string;
  pan?: string;
  contact?: string;
  address?: string;
  email?: string;
  createdAt?: string;
}

export interface Customer {
  id: string;
  name: string;
  contact?: string;
  address?: string;
  email?: string;
  creditLimit?: number;
  currentBalance?: number;
  pricingTierId?: string;
  createdAt?: string;
}

export interface AccountReceivable {
  id: string;
  customerId: string;
  invoiceId?: string;
  amount: number;
  dueDate?: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  createdAt?: string;
}

export interface AccountPayable {
  id: string;
  supplierId: string;
  purchaseOrderId?: string;
  amount: number;
  dueDate?: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  createdAt?: string;
}

export interface SaleItem {
  medicineId: string;
  quantity: number;
  price: number;
  batchId?: number; // Track which batch was sold (for FIFO)
  costPrice?: number; // Track cost for profit calculation
  discount?: number; // Line-item discount
}

export interface Sale {
  id: string;
  date: string;
  items: SaleItem[];
  subtotal: number;
  tax: number;
  total: number;
  customerInfo: string;
  doctorName?: string;
  profit?: number; // Add profit calculation
  isSalesReturn?: boolean;
  referenceId?: string;
}

export interface PurchaseOrderItem {
  medicineId: string;
  quantity: number;
  costPrice: number;
  price: number;
  gross: number;
  batchNumber?: string; // Track batch number for this purchase
  expiryDate?: string; // Track expiry date for this batch
}

export interface PurchaseOrder {
  id: string;
  date: string;
  supplierId: string;
  supplierName: string;
  supplierPan: string;
  supplierContact: string;
  subtotal: number;
  discount: number;
  vat: number;
  total: number;
  items: PurchaseOrderItem[];
}

export interface SerialNumber {
  id: string;
  medicineId: string;
  serialNumber: string;
  status: 'IN_STOCK' | 'SOLD' | 'RETURNED' | 'DAMAGED' | 'EXPIRED';
  purchaseOrderId?: string;
  saleId?: string;
  receivedDate?: string;
  soldDate?: string;
  warrantyExpiryDate?: string;
  supplierId?: string;
  location?: string;
}

export interface CompanyInfo {
  name: string;
  logo?: string;
  pan?: string;
  address?: string;
  currency?: string;
  registrationNumber?: string;
  fiscalYearStart?: string;
}

export interface UOMConversion {
  id?: number;
  medicineId: string;
  baseUom: string;
  packageUom: string;
  conversionFactor: number;
  createdAt?: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'super_admin' | 'admin' | 'manager' | 'cashier' | 'storekeeper' | 'accountant' | 'user';
  isActive: boolean;
  createdAt?: string;
  lastLogin?: string;
}

export interface TaxConfiguration {
  id: string;
  name: string;
  rate: number;
  type: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaxCategory {
  id: string;
  name: string;
  description: string;
  taxConfigId: string;
  isActive: boolean;
  createdAt: string;
}

export interface TaxReport {
  id: string;
  reportType: string;
  periodStart: string;
  periodEnd: string;
  totalTaxableAmount: number;
  totalTaxAmount: number;
  reportData: any;
  generatedBy: string;
  generatedAt: string;
  createdAt?: string;
  status: string;
}

export interface ItemAttributeDefinition {
  id: string;
  name: string;
  code: string;
  dataType: 'text' | 'number' | 'select' | 'boolean' | 'date';
  options?: string[];
  isRequired?: boolean;
  category?: string;
  createdAt?: string;
}

export interface ItemAttributeValue {
  id: string;
  itemId: string;
  attributeId: string;
  value: string;
  code?: string;
  name?: string;
  createdAt?: string;
}

export interface CategorySetting {
  categoryName: string;
  trackBatchExpiry: boolean;
  trackSerialNumber: boolean;
  hasVariants: boolean;
  defaultMarginPercent?: number;
  createdAt?: string;
}

export interface Item extends Medicine {
  parentItemId?: string | null;
  variantAttributes?: Record<string, any>;
  attributes?: Record<string, string>;
  attributeValues?: ItemAttributeValue[];
  variants?: Item[];
}

export interface BusinessType {
  id: string;
  name: string;
  displayName: string;
  description: string;
  icon?: string;
  requiresBatchTracking?: boolean;
  requiresExpiryTracking?: boolean;
  requiresSerialTracking?: boolean;
  createdAt?: string;
}

export interface UnitMaster {
  id: string;
  unitName: string;
  unitType?: string;
  description?: string;
  isActive: boolean;
  createdAt?: string;
}

