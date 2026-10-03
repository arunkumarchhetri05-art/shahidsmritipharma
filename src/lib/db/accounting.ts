import { pool } from '../db';

export interface AccountChart {
  code: string;
  name: string;
  category: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
  subCategory?: string;
  normalBalance: 'DEBIT' | 'CREDIT';
  description?: string;
  isActive: boolean;
}

export interface JournalEntry {
  id?: number;
  voucherId?: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  description?: string;
}

export interface JournalVoucher {
  id: string;
  voucherNumber: string;
  voucherType: 'PURCHASE' | 'PURCHASE_RETURN' | 'SALES' | 'SALES_RETURN' | 'PAYMENT' | 'RECEIPT' | 'JOURNAL' | 'CONTRA';
  date: string;
  referenceId?: string;
  narration?: string;
  totalAmount: number;
  createdBy?: string;
  entries?: JournalEntry[];
}

// Standard Chart of Accounts for Pharmacy
export const DEFAULT_CHART_OF_ACCOUNTS: Omit<AccountChart, 'isActive'>[] = [
  // Assets
  { code: '1010', name: 'Cash in Hand', category: 'ASSET', subCategory: 'Current Asset', normalBalance: 'DEBIT', description: 'Liquid cash in pharmacy cash register' },
  { code: '1020', name: 'Bank Account', category: 'ASSET', subCategory: 'Current Asset', normalBalance: 'DEBIT', description: 'Main operating bank account' },
  { code: '1030', name: 'Merchandise Inventory', category: 'ASSET', subCategory: 'Current Asset', normalBalance: 'DEBIT', description: 'Medicines & pharmaceutical stock value' },
  { code: '1040', name: 'Accounts Receivable (Debtors)', category: 'ASSET', subCategory: 'Current Asset', normalBalance: 'DEBIT', description: 'Amounts due from customers and patients' },
  
  // Liabilities
  { code: '2010', name: 'Accounts Payable (Creditors)', category: 'LIABILITY', subCategory: 'Current Liability', normalBalance: 'CREDIT', description: 'Amounts owed to pharmaceutical suppliers' },
  { code: '2020', name: 'VAT / Tax Payable', category: 'LIABILITY', subCategory: 'Current Liability', normalBalance: 'CREDIT', description: '13% VAT collected on taxable sales' },
  
  // Equity
  { code: '3010', name: 'Owner\'s Capital', category: 'EQUITY', subCategory: 'Equity', normalBalance: 'CREDIT', description: 'Capital invested in pharmacy' },
  { code: '3020', name: 'Retained Earnings', category: 'EQUITY', subCategory: 'Equity', normalBalance: 'CREDIT', description: 'Accumulated net profit/loss' },
  
  // Revenue
  { code: '4010', name: 'Sales Revenue', category: 'REVENUE', subCategory: 'Operating Revenue', normalBalance: 'CREDIT', description: 'Gross revenue from medicine sales' },
  { code: '4020', name: 'Sales Returns & Allowances', category: 'REVENUE', subCategory: 'Contra Revenue', normalBalance: 'DEBIT', description: 'Customer sales returns and refunds' },
  
  // Expenses / COGS
  { code: '5010', name: 'Cost of Goods Sold (Purchases)', category: 'EXPENSE', subCategory: 'Cost of Sales', normalBalance: 'DEBIT', description: 'Direct purchase cost of medicines' },
  { code: '5020', name: 'Purchase Returns & Allowances', category: 'EXPENSE', subCategory: 'Contra Expense', normalBalance: 'CREDIT', description: 'Medicines returned to vendors' },
  { code: '5030', name: 'VAT Receivable (Input Tax)', category: 'ASSET', subCategory: 'Current Asset', normalBalance: 'DEBIT', description: 'VAT paid on inventory purchases' },
  { code: '6010', name: 'Pharmacy Operating Expenses', category: 'EXPENSE', subCategory: 'Operating Expense', normalBalance: 'DEBIT', description: 'Rent, electricity, packaging and general operations' }
];

// Initialize Accounting Tables
export async function initializeAccountingTables() {
  const client = await pool.connect();
  try {
    // 1. Chart of Accounts table
    await client.query(`
      CREATE TABLE IF NOT EXISTS accounts_chart (
        code TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        sub_category TEXT,
        normal_balance TEXT NOT NULL,
        description TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. Journal Vouchers table
    await client.query(`
      CREATE TABLE IF NOT EXISTS journal_vouchers (
        id TEXT PRIMARY KEY,
        voucher_number TEXT NOT NULL UNIQUE,
        voucher_type TEXT NOT NULL,
        date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        reference_id TEXT,
        narration TEXT,
        total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
        created_by TEXT DEFAULT 'System',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 3. Journal Entries table
    await client.query(`
      CREATE TABLE IF NOT EXISTS journal_entries (
        id SERIAL PRIMARY KEY,
        voucher_id TEXT NOT NULL REFERENCES journal_vouchers(id) ON DELETE CASCADE,
        account_code TEXT NOT NULL REFERENCES accounts_chart(code),
        account_name TEXT NOT NULL,
        debit DECIMAL(12, 2) NOT NULL DEFAULT 0,
        credit DECIMAL(12, 2) NOT NULL DEFAULT 0,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Seed default chart of accounts
    for (const acc of DEFAULT_CHART_OF_ACCOUNTS) {
      await client.query(`
        INSERT INTO accounts_chart (code, name, category, sub_category, normal_balance, description, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, TRUE)
        ON CONFLICT (code) DO UPDATE 
        SET name = $2, category = $3, sub_category = $4, normal_balance = $5, description = $6
      `, [acc.code, acc.name, acc.category, acc.subCategory, acc.normalBalance, acc.description]);
    }

    console.log('Accounting tables & chart of accounts initialized successfully.');
  } finally {
    client.release();
  }
}

// Create a double-entry journal voucher
export async function createJournalVoucher(
  voucher: Omit<JournalVoucher, 'id' | 'voucherNumber'> & { id?: string; voucherNumber?: string }
): Promise<JournalVoucher> {
  // Period lock guard: block backdating into closed fiscal period (unless opening balance carry-forward)
  if (!voucher.voucherNumber?.startsWith('OB-')) {
    const { assertPeriodOpen } = await import('./fiscal-years');
    await assertPeriodOpen(voucher.date);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Generate unique voucher ID & Number if not provided
    const id = voucher.id || `vouch-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    let voucherNumber = voucher.voucherNumber;
    
    if (!voucherNumber) {
      const prefixMap: Record<string, string> = {
        'PURCHASE': 'PV',
        'PURCHASE_RETURN': 'PRV',
        'SALES': 'SV',
        'SALES_RETURN': 'SRV',
        'PAYMENT': 'PMT',
        'RECEIPT': 'RCT',
        'JOURNAL': 'JV',
        'CONTRA': 'CV'
      };
      const prefix = prefixMap[voucher.voucherType] || 'JV';
      const countRes = await client.query('SELECT COUNT(*) as count FROM journal_vouchers WHERE voucher_type = $1', [voucher.voucherType]);
      const nextNum = parseInt(countRes.rows[0].count) + 1;
      voucherNumber = `${prefix}-${String(nextNum).padStart(4, '0')}`;
    }

    // Insert voucher header
    await client.query(`
      INSERT INTO journal_vouchers (id, voucher_number, voucher_type, date, reference_id, narration, total_amount, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      id,
      voucherNumber,
      voucher.voucherType,
      voucher.date || new Date().toISOString(),
      voucher.referenceId || null,
      voucher.narration || '',
      voucher.totalAmount || 0,
      voucher.createdBy || 'System'
    ]);

    // Insert entries
    if (voucher.entries && voucher.entries.length > 0) {
      for (const entry of voucher.entries) {
        await client.query(`
          INSERT INTO journal_entries (voucher_id, account_code, account_name, debit, credit, description)
          VALUES ($1, $2, $3, $4, $5, $6)
        `, [
          id,
          entry.accountCode,
          entry.accountName,
          entry.debit || 0,
          entry.credit || 0,
          entry.description || ''
        ]);
      }
    }

    await client.query('COMMIT');

    return {
      id,
      voucherNumber,
      voucherType: voucher.voucherType,
      date: voucher.date,
      referenceId: voucher.referenceId,
      narration: voucher.narration,
      totalAmount: voucher.totalAmount,
      createdBy: voucher.createdBy,
      entries: voucher.entries
    };
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error creating journal voucher:', err);
    throw err;
  } finally {
    client.release();
  }
}

// Get all vouchers with entries
export async function getAllVouchers(): Promise<JournalVoucher[]> {
  const client = await pool.connect();
  try {
    const vouchersRes = await client.query(`
      SELECT id, voucher_number as "voucherNumber", voucher_type as "voucherType", 
             date, reference_id as "referenceId", narration, total_amount as "totalAmount", 
             created_by as "createdBy", created_at as "createdAt"
      FROM journal_vouchers
      ORDER BY date DESC, created_at DESC
    `);

    const vouchers: JournalVoucher[] = vouchersRes.rows;

    // Fetch entries for all vouchers
    const entriesRes = await client.query(`
      SELECT id, voucher_id as "voucherId", account_code as "accountCode", 
             account_name as "accountName", debit, credit, description
      FROM journal_entries
      ORDER BY id ASC
    `);

    const entriesByVoucher = new Map<string, JournalEntry[]>();
    entriesRes.rows.forEach(entry => {
      if (!entriesByVoucher.has(entry.voucherId)) {
        entriesByVoucher.set(entry.voucherId, []);
      }
      entriesByVoucher.get(entry.voucherId)!.push({
        id: entry.id,
        voucherId: entry.voucherId,
        accountCode: entry.accountCode,
        accountName: entry.accountName,
        debit: parseFloat(entry.debit) || 0,
        credit: parseFloat(entry.credit) || 0,
        description: entry.description
      });
    });

    vouchers.forEach(v => {
      v.totalAmount = parseFloat(v.totalAmount as any) || 0;
      v.entries = entriesByVoucher.get(v.id) || [];
    });

    return vouchers;
  } finally {
    client.release();
  }
}

// Get Chart of Accounts
export async function getChartOfAccounts(): Promise<AccountChart[]> {
  const client = await pool.connect();
  try {
    const res = await client.query(`
      SELECT code, name, category, sub_category as "subCategory", 
             normal_balance as "normalBalance", description, is_active as "isActive"
      FROM accounts_chart
      ORDER BY code ASC
    `);
    return res.rows;
  } finally {
    client.release();
  }
}

// Account Ledger: Returns transactions for a specific account with running balance
export async function getAccountLedger(accountCode: string) {
  const client = await pool.connect();
  try {
    const accountRes = await client.query('SELECT * FROM accounts_chart WHERE code = $1', [accountCode]);
    if (accountRes.rows.length === 0) {
      throw new Error(`Account code ${accountCode} not found`);
    }
    const account = accountRes.rows[0];

    const entriesRes = await client.query(`
      SELECT je.id, je.debit, je.credit, je.description,
             jv.voucher_number as "voucherNumber", jv.voucher_type as "voucherType",
             jv.date, jv.narration
      FROM journal_entries je
      JOIN journal_vouchers jv ON je.voucher_id = jv.id
      WHERE je.account_code = $1
      ORDER BY jv.date ASC, je.id ASC
    `, [accountCode]);

    let runningBalance = 0;
    const ledgerEntries = entriesRes.rows.map(row => {
      const debit = parseFloat(row.debit) || 0;
      const credit = parseFloat(row.credit) || 0;
      
      if (account.normal_balance === 'DEBIT') {
        runningBalance += (debit - credit);
      } else {
        runningBalance += (credit - debit);
      }

      return {
        id: row.id,
        date: row.date,
        voucherNumber: row.voucherNumber,
        voucherType: row.voucherType,
        narration: row.description || row.narration,
        debit,
        credit,
        balance: runningBalance
      };
    });

    const totalDebit = entriesRes.rows.reduce((sum, row) => sum + (parseFloat(row.debit) || 0), 0);
    const totalCredit = entriesRes.rows.reduce((sum, row) => sum + (parseFloat(row.credit) || 0), 0);

    return {
      account: {
        code: account.code,
        name: account.name,
        category: account.category,
        normalBalance: account.normal_balance
      },
      entries: ledgerEntries,
      totalDebit,
      totalCredit,
      closingBalance: runningBalance
    };
  } finally {
    client.release();
  }
}

// Trial Balance
export async function getTrialBalance() {
  const client = await pool.connect();
  try {
    const res = await client.query(`
      SELECT 
        ac.code,
        ac.name,
        ac.category,
        ac.normal_balance as "normalBalance",
        COALESCE(SUM(je.debit), 0) as "totalDebit",
        COALESCE(SUM(je.credit), 0) as "totalCredit"
      FROM accounts_chart ac
      LEFT JOIN journal_entries je ON ac.code = je.account_code
      GROUP BY ac.code, ac.name, ac.category, ac.normal_balance
      ORDER BY ac.code ASC
    `);

    let totalDebitSum = 0;
    let totalCreditSum = 0;

    const rows = res.rows.map(r => {
      const dr = parseFloat(r.totalDebit) || 0;
      const cr = parseFloat(r.totalCredit) || 0;
      
      let debitBalance = 0;
      let creditBalance = 0;

      if (r.normalBalance === 'DEBIT') {
        const net = dr - cr;
        if (net >= 0) {
          debitBalance = net;
        } else {
          creditBalance = Math.abs(net);
        }
      } else {
        const net = cr - dr;
        if (net >= 0) {
          creditBalance = net;
        } else {
          debitBalance = Math.abs(net);
        }
      }

      totalDebitSum += debitBalance;
      totalCreditSum += creditBalance;

      return {
        code: r.code,
        name: r.name,
        category: r.category,
        totalDebit: dr,
        totalCredit: cr,
        debitBalance,
        creditBalance
      };
    });

    return {
      rows,
      totalDebit: totalDebitSum,
      totalCredit: totalCreditSum,
      isBalanced: Math.abs(totalDebitSum - totalCreditSum) < 0.01
    };
  } finally {
    client.release();
  }
}

// Profit and Loss Statement
export async function getProfitAndLoss() {
  const client = await pool.connect();
  try {
    // Revenues
    const revenueRes = await client.query(`
      SELECT 
        ac.code, ac.name,
        COALESCE(SUM(je.credit) - SUM(je.debit), 0) as net
      FROM accounts_chart ac
      LEFT JOIN journal_entries je ON ac.code = je.account_code
      WHERE ac.category = 'REVENUE'
      GROUP BY ac.code, ac.name
      ORDER BY ac.code
    `);

    // COGS (Cost of Sales accounts: 5010 purchases + 5020 purchase returns)
    const cogsRes = await client.query(`
      SELECT 
        ac.code, ac.name,
        COALESCE(SUM(je.debit) - SUM(je.credit), 0) as net
      FROM accounts_chart ac
      LEFT JOIN journal_entries je ON ac.code = je.account_code
      WHERE ac.category = 'EXPENSE' AND ac.sub_category IN ('Cost of Sales', 'Contra Expense')
      GROUP BY ac.code, ac.name
      ORDER BY ac.code
    `);

    // Operating Expenses (6xxx accounts)
    const expenseRes = await client.query(`
      SELECT 
        ac.code, ac.name,
        COALESCE(SUM(je.debit) - SUM(je.credit), 0) as net
      FROM accounts_chart ac
      LEFT JOIN journal_entries je ON ac.code = je.account_code
      WHERE ac.category = 'EXPENSE' AND ac.sub_category = 'Operating Expense'
      GROUP BY ac.code, ac.name
      ORDER BY ac.code
    `);

    const revenueAccounts = revenueRes.rows.map(r => ({
      code: r.code,
      name: r.name,
      amount: parseFloat(r.net) || 0
    }));

    const cogsAccounts = cogsRes.rows.map(r => ({
      code: r.code,
      name: r.name,
      amount: parseFloat(r.net) || 0
    }));

    const expenseAccounts = expenseRes.rows.map(r => ({
      code: r.code,
      name: r.name,
      amount: parseFloat(r.net) || 0
    }));

    const totalRevenue = revenueAccounts.reduce((sum, r) => sum + r.amount, 0);
    const totalCogs = cogsAccounts.reduce((sum, c) => sum + c.amount, 0);
    const grossProfit = totalRevenue - totalCogs;
    const totalExpense = expenseAccounts.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = grossProfit - totalExpense;

    return {
      revenue: {
        accounts: revenueAccounts,
        total: totalRevenue
      },
      cogs: {
        accounts: cogsAccounts,
        total: totalCogs
      },
      grossProfit,
      expenses: {
        accounts: expenseAccounts,
        total: totalExpense
      },
      netProfit
    };
  } finally {
    client.release();
  }
}

// Balance Sheet
export async function getBalanceSheet() {
  const client = await pool.connect();
  try {
    // Assets
    const assetRes = await client.query(`
      SELECT ac.code, ac.name, ac.sub_category as "subCategory",
             COALESCE(SUM(je.debit) - SUM(je.credit), 0) as balance
      FROM accounts_chart ac
      LEFT JOIN journal_entries je ON ac.code = je.account_code
      WHERE ac.category = 'ASSET'
      GROUP BY ac.code, ac.name, ac.sub_category
      ORDER BY ac.code
    `);

    // Liabilities
    const liabilityRes = await client.query(`
      SELECT ac.code, ac.name, ac.sub_category as "subCategory",
             COALESCE(SUM(je.credit) - SUM(je.debit), 0) as balance
      FROM accounts_chart ac
      LEFT JOIN journal_entries je ON ac.code = je.account_code
      WHERE ac.category = 'LIABILITY'
      GROUP BY ac.code, ac.name, ac.sub_category
      ORDER BY ac.code
    `);

    // Equity
    const equityRes = await client.query(`
      SELECT ac.code, ac.name, ac.sub_category as "subCategory",
             COALESCE(SUM(je.credit) - SUM(je.debit), 0) as balance
      FROM accounts_chart ac
      LEFT JOIN journal_entries je ON ac.code = je.account_code
      WHERE ac.category = 'EQUITY'
      GROUP BY ac.code, ac.name, ac.sub_category
      ORDER BY ac.code
    `);

    // Calculate current net profit/loss for Equity integration
    const pnl = await getProfitAndLoss();

    const assets = assetRes.rows.map(r => ({
      code: r.code,
      name: r.name,
      subCategory: r.subCategory,
      amount: parseFloat(r.balance) || 0
    }));

    const liabilities = liabilityRes.rows.map(r => ({
      code: r.code,
      name: r.name,
      subCategory: r.subCategory,
      amount: parseFloat(r.balance) || 0
    }));

    const equities = equityRes.rows.map(r => ({
      code: r.code,
      name: r.name,
      subCategory: r.subCategory,
      amount: parseFloat(r.balance) || 0
    }));

    // Append Current Period Net Profit to Equity
    equities.push({
      code: 'PROFIT_LOSS',
      name: 'Current Period Net Profit / (Loss)',
      subCategory: 'Equity',
      amount: pnl.netProfit
    });

    const totalAssets = assets.reduce((s, a) => s + a.amount, 0);
    const totalLiabilities = liabilities.reduce((s, l) => s + l.amount, 0);
    const totalEquity = equities.reduce((s, e) => s + e.amount, 0);
    const totalLiabilitiesAndEquity = totalLiabilities + totalEquity;

    return {
      assets: { accounts: assets, total: totalAssets },
      totalAssets,
      liabilities: { accounts: liabilities, total: totalLiabilities },
      totalLiabilities,
      equity: { accounts: equities, total: totalEquity },
      totalEquity,
      totalLiabilitiesAndEquity,
      isBalanced: Math.abs(totalAssets - totalLiabilitiesAndEquity) < 0.01,
      difference: Math.abs(totalAssets - totalLiabilitiesAndEquity)
    };
  } finally {
    client.release();
  }
}

// Delete journal voucher with period lock guard
export async function deleteJournalVoucher(
  id: string,
  options?: import('./fiscal-years').PeriodLockOptions
): Promise<boolean> {
  const client = await pool.connect();
  try {
    const existingRes = await client.query('SELECT date FROM journal_vouchers WHERE id = $1', [id]);
    if (existingRes.rows.length > 0) {
      const { assertPeriodOpen } = await import('./fiscal-years');
      await assertPeriodOpen(existingRes.rows[0].date, {
        action: 'DELETE',
        entityType: 'journal_voucher',
        entityId: id,
        ...options
      });
    }

    await client.query('BEGIN');
    await client.query('DELETE FROM journal_entries WHERE voucher_id = $1', [id]);
    const res = await client.query('DELETE FROM journal_vouchers WHERE id = $1', [id]);
    await client.query('COMMIT');
    return (res.rowCount || 0) > 0;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

