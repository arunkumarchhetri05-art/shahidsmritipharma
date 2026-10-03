export type DiscountType = 'PERCENTAGE' | 'FIXED_MARKDOWN' | 'FIXED_MARKUP';
export type PromotionScope = 'ITEM' | 'CATEGORY' | 'GLOBAL';
export type PromotionDiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT';

export interface PricingTier {
  id: string;
  name: string;
  code: string;
  description?: string;
  discountPercentage: number;
  discountType: DiscountType;
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ItemTierPrice {
  id: string;
  itemId: string;
  tierId: string;
  price: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Promotion {
  id: string;
  name: string;
  code?: string;
  scope: PromotionScope;
  itemId?: string | null;
  categoryId?: string | null;
  discountType: PromotionDiscountType;
  discountValue: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface EffectivePriceBreakdown {
  basePrice: number;
  effectivePrice: number;
  appliedRule: 'PROMOTION' | 'ITEM_TIER_OVERRIDE' | 'TIER_DISCOUNT' | 'BASE_PRICE';
  ruleDescription: string;
  savings: number;
  promotionId?: string;
  tierId?: string;
}
