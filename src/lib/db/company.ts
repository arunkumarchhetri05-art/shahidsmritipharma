// This file should only be imported in API routes (server-side)
// Do not import this file in client components

import { pool } from '../db';
import type { CompanyInfo } from '@/lib/types';

export const getCompanyInfo = async (): Promise<CompanyInfo | null> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT name, logo, pan, address, COALESCE(currency, 'Rs') as currency, 
              registration_number as "registrationNumber", 
              TO_CHAR(fiscal_year_start, 'YYYY-MM-DD') as "fiscalYearStart" 
       FROM company_info LIMIT 1`
    );
    return result.rows.length > 0 ? result.rows[0] : null;
  } finally {
    client.release();
  }
};

export const updateCompanyInfo = async (info: CompanyInfo): Promise<CompanyInfo> => {
  const client = await pool.connect();
  try {
    // Check if company info exists
    const existing = await client.query('SELECT id FROM company_info LIMIT 1');
    
    let result;
    if (existing.rows.length > 0) {
      // Update existing
      result = await client.query(
        `UPDATE company_info SET 
           name = $1, logo = $2, pan = $3, address = $4,
           currency = COALESCE($5, currency, 'Rs'),
           registration_number = $6,
           fiscal_year_start = $7
         RETURNING name, logo, pan, address, currency, 
                   registration_number as "registrationNumber", 
                   TO_CHAR(fiscal_year_start, 'YYYY-MM-DD') as "fiscalYearStart"`,
        [
          info.name,
          info.logo,
          info.pan,
          info.address,
          info.currency || 'Rs',
          info.registrationNumber || null,
          info.fiscalYearStart || null
        ]
      );
    } else {
      // Insert new
      result = await client.query(
        `INSERT INTO company_info (name, logo, pan, address, currency, registration_number, fiscal_year_start)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING name, logo, pan, address, currency, 
                   registration_number as "registrationNumber", 
                   TO_CHAR(fiscal_year_start, 'YYYY-MM-DD') as "fiscalYearStart"`,
        [
          info.name,
          info.logo,
          info.pan,
          info.address,
          info.currency || 'Rs',
          info.registrationNumber || null,
          info.fiscalYearStart || null
        ]
      );
    }
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

// Initialize with default company info if table is empty
export const initializeCompanyInfo = async (): Promise<void> => {
  const companyInfo = await getCompanyInfo();
  if (!companyInfo) {
    await updateCompanyInfo({
      name: 'MediTrack Run',
      logo: '',
      pan: '',
      address: '',
      currency: 'Rs',
      registrationNumber: '',
      fiscalYearStart: '2024-07-16'
    });
    console.log('Default company info initialized');
  }
};