export interface AlertSettings {
  id: string;
  globalLowStockThreshold: number;
  expiryAlertLeadDays: number;
  updatedAt?: string;
  updatedBy?: string;
}

export interface AlertSettingsResponse {
  settings: AlertSettings;
  hasExpiryTrackedCategories: boolean;
}
