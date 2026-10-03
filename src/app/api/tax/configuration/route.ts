import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth-middleware';
import { getSystemSetting, setSystemSetting } from '@/lib/db/settings';
import { getTaxConfigurations } from '@/lib/db/tax';
import { getCompanyInfo, updateCompanyInfo } from '@/lib/db/company';
import { pool } from '@/lib/db';

export interface GlobalTaxConfig {
  isVatRegistered: boolean;
  pricesInclusive: boolean;
  defaultRate: number;
  taxNumber: string;
}

const DEFAULT_TAX_CONFIG: GlobalTaxConfig = {
  isVatRegistered: true,
  pricesInclusive: true,
  defaultRate: 13,
  taxNumber: '102938475',
};

// GET /api/tax/configuration - Get global Tax/VAT configuration + rates
export const GET = withAuth(
  async () => {
    try {
      const config = await getSystemSetting<GlobalTaxConfig>('tax_configuration', DEFAULT_TAX_CONFIG);
      const company = await getCompanyInfo();
      if (company?.pan) {
        config.taxNumber = company.pan;
      }

      const rates = await getTaxConfigurations();

      // Query categories with their assigned tax configuration
      const client = await pool.connect();
      let categories: any[] = [];
      try {
        const catRes = await client.query(`
          SELECT c.id, c.name, c.description, c.tax_config_id as "taxConfigId", 
                 c.is_active as "isActive", tc.name as "rateName", tc.rate
          FROM tax_categories c
          LEFT JOIN tax_configurations tc ON c.tax_config_id = tc.id
          WHERE c.is_active = true
          ORDER BY c.name ASC
        `);
        categories = catRes.rows;
      } finally {
        client.release();
      }

      return NextResponse.json({
        success: true,
        data: {
          ...config,
          rates,
          categories,
        }
      });
    } catch (error: any) {
      console.error('Error fetching tax configuration:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch tax configuration' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'settings', action: 'view' } }
);

// PUT /api/tax/configuration - Update global Tax/VAT configuration
export const PUT = withAuth(
  async (request: Request) => {
    try {
      const body = await request.json();
      const current = await getSystemSetting<GlobalTaxConfig>('tax_configuration', DEFAULT_TAX_CONFIG);

      const updated: GlobalTaxConfig = {
        isVatRegistered: body.isVatRegistered !== undefined ? !!body.isVatRegistered : current.isVatRegistered,
        pricesInclusive: body.pricesInclusive !== undefined ? !!body.pricesInclusive : current.pricesInclusive,
        defaultRate: body.defaultRate !== undefined ? parseFloat(body.defaultRate) : current.defaultRate,
        taxNumber: body.taxNumber !== undefined ? String(body.taxNumber) : current.taxNumber,
      };

      await setSystemSetting('tax_configuration', updated);

      // Sync taxNumber with company PAN if provided
      if (body.taxNumber !== undefined) {
        const company = await getCompanyInfo();
        if (company) {
          await updateCompanyInfo({
            ...company,
            pan: updated.taxNumber,
          });
        }
      }

      return NextResponse.json({ success: true, data: updated });
    } catch (error: any) {
      console.error('Error updating tax configuration:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to update tax configuration' },
        { status: 500 }
      );
    }
  },
  { permission: { module: 'settings', action: 'edit' } }
);
