import fs from 'fs';
import path from 'path';

export interface RouteRule {
  file: string;
  methods: Record<string, { module: string; action: string }>;
}

export const rules: RouteRule[] = [
  // Accounting
  {
    file: 'src/app/api/accounting/balance-sheet/route.ts',
    methods: { GET: { module: 'reports', action: 'view' } }
  },
  {
    file: 'src/app/api/accounting/chart-of-accounts/route.ts',
    methods: {
      GET: { module: 'reports', action: 'view' },
      POST: { module: 'reports', action: 'create' }
    }
  },
  {
    file: 'src/app/api/accounting/ledger/route.ts',
    methods: { GET: { module: 'reports', action: 'view' } }
  },
  {
    file: 'src/app/api/accounting/profit-loss/route.ts',
    methods: { GET: { module: 'reports', action: 'view' } }
  },
  {
    file: 'src/app/api/accounting/trial-balance/route.ts',
    methods: { GET: { module: 'reports', action: 'view' } }
  },
  {
    file: 'src/app/api/accounting/vouchers/route.ts',
    methods: {
      GET: { module: 'reports', action: 'view' },
      POST: { module: 'reports', action: 'create' }
    }
  },
  {
    file: 'src/app/api/accounts/route.ts',
    methods: {
      GET: { module: 'reports', action: 'view' },
      POST: { module: 'reports', action: 'create' },
      PUT: { module: 'reports', action: 'edit' },
      DELETE: { module: 'reports', action: 'delete' }
    }
  },
  {
    file: 'src/app/api/audit-trail/route.ts',
    methods: { GET: { module: 'reports', action: 'view' } }
  },
  // Backup
  {
    file: 'src/app/api/backup/route.ts',
    methods: {
      GET: { module: 'settings', action: 'view' },
      POST: { module: 'settings', action: 'edit' }
    }
  },
  // Inventory & Batch
  {
    file: 'src/app/api/batch-inventory/route.ts',
    methods: {
      GET: { module: 'inventory', action: 'view' },
      POST: { module: 'inventory', action: 'create' },
      PUT: { module: 'inventory', action: 'edit' }
    }
  },
  // Company Profile
  {
    file: 'src/app/api/company/route.ts',
    methods: {
      GET: { module: 'settings', action: 'view' },
      PUT: { module: 'settings', action: 'edit' }
    }
  },
  // Customers
  {
    file: 'src/app/api/customers/route.ts',
    methods: {
      GET: { module: 'sales', action: 'view' },
      POST: { module: 'sales', action: 'create' },
      PUT: { module: 'sales', action: 'edit' },
      DELETE: { module: 'sales', action: 'delete' },
      PATCH: { module: 'sales', action: 'edit' }
    }
  },
  {
    file: 'src/app/api/customers-extended/[id]/route.ts',
    methods: { GET: { module: 'sales', action: 'view' } }
  },
  {
    file: 'src/app/api/customers-extended/route.ts',
    methods: {
      GET: { module: 'sales', action: 'view' },
      POST: { module: 'sales', action: 'create' },
      PUT: { module: 'sales', action: 'edit' }
    }
  },
  // EDI
  {
    file: 'src/app/api/edi/generate/route.ts',
    methods: { POST: { module: 'purchases', action: 'create' } }
  },
  {
    file: 'src/app/api/edi/process/route.ts',
    methods: { POST: { module: 'purchases', action: 'edit' } }
  },
  {
    file: 'src/app/api/edi/transactions/route.ts',
    methods: { GET: { module: 'purchases', action: 'view' } }
  },
  // Expiry
  {
    file: 'src/app/api/expiry-management/route.ts',
    methods: {
      GET: { module: 'inventory', action: 'view' },
      POST: { module: 'inventory', action: 'edit' }
    }
  },
  // GRN
  {
    file: 'src/app/api/grn/route.ts',
    methods: {
      GET: { module: 'purchases', action: 'view' },
      POST: { module: 'purchases', action: 'create' },
      PUT: { module: 'purchases', action: 'edit' },
      PATCH: { module: 'purchases', action: 'edit' }
    }
  },
  // Integrations
  {
    file: 'src/app/api/integrations/route.ts',
    methods: {
      GET: { module: 'settings', action: 'view' },
      POST: { module: 'settings', action: 'edit' },
      PUT: { module: 'settings', action: 'edit' },
      DELETE: { module: 'settings', action: 'delete' },
      PATCH: { module: 'settings', action: 'edit' }
    }
  },
  // Inventory Analysis
  {
    file: 'src/app/api/inventory-analysis/route.ts',
    methods: { GET: { module: 'inventory', action: 'view' } }
  },
  // Locations
  {
    file: 'src/app/api/locations/route.ts',
    methods: {
      GET: { module: 'inventory', action: 'view' },
      POST: { module: 'inventory', action: 'create' },
      PUT: { module: 'inventory', action: 'edit' },
      DELETE: { module: 'inventory', action: 'delete' }
    }
  },
  // Loyalty Tiers
  {
    file: 'src/app/api/loyalty-tiers/route.ts',
    methods: {
      GET: { module: 'sales', action: 'view' },
      POST: { module: 'sales', action: 'edit' },
      PUT: { module: 'sales', action: 'edit' }
    }
  },
  // Purchase Requisitions
  {
    file: 'src/app/api/purchase-requisitions/route.ts',
    methods: {
      GET: { module: 'purchases', action: 'view' },
      POST: { module: 'purchases', action: 'create' },
      PUT: { module: 'purchases', action: 'edit' }
    }
  },
  // Quotations
  {
    file: 'src/app/api/quotations/[id]/convert/route.ts',
    methods: { POST: { module: 'sales', action: 'create' } }
  },
  {
    file: 'src/app/api/quotations/route.ts',
    methods: {
      GET: { module: 'sales', action: 'view' },
      POST: { module: 'sales', action: 'create' },
      PUT: { module: 'sales', action: 'edit' }
    }
  },
  // Reports
  {
    file: 'src/app/api/reports/route.ts',
    methods: { GET: { module: 'reports', action: 'view' } }
  },
  // Sales [id]
  {
    file: 'src/app/api/sales/[id]/route.ts',
    methods: { GET: { module: 'sales', action: 'view' } }
  },
  // Seasonal Adjustments
  {
    file: 'src/app/api/seasonal-adjustments/route.ts',
    methods: {
      GET: { module: 'inventory', action: 'view' },
      POST: { module: 'inventory', action: 'edit' },
      PUT: { module: 'inventory', action: 'edit' },
      DELETE: { module: 'inventory', action: 'delete' }
    }
  },
  // Serial Numbers
  {
    file: 'src/app/api/serial-numbers/route.ts',
    methods: {
      GET: { module: 'inventory', action: 'view' },
      POST: { module: 'inventory', action: 'create' },
      PUT: { module: 'inventory', action: 'edit' },
      DELETE: { module: 'inventory', action: 'delete' }
    }
  },
  // Suppliers
  {
    file: 'src/app/api/suppliers/route.ts',
    methods: {
      GET: { module: 'purchases', action: 'view' },
      POST: { module: 'purchases', action: 'create' },
      PUT: { module: 'purchases', action: 'edit' },
      DELETE: { module: 'purchases', action: 'delete' }
    }
  },
  {
    file: 'src/app/api/suppliers-extended/[id]/route.ts',
    methods: { GET: { module: 'purchases', action: 'view' } }
  },
  {
    file: 'src/app/api/suppliers-extended/route.ts',
    methods: {
      GET: { module: 'purchases', action: 'view' },
      POST: { module: 'purchases', action: 'create' },
      PUT: { module: 'purchases', action: 'edit' }
    }
  },
  // Tax
  {
    file: 'src/app/api/tax/categories/route.ts',
    methods: {
      GET: { module: 'settings', action: 'view' },
      POST: { module: 'settings', action: 'edit' },
      PUT: { module: 'settings', action: 'edit' }
    }
  },
  {
    file: 'src/app/api/tax/configurations/route.ts',
    methods: {
      GET: { module: 'settings', action: 'view' },
      POST: { module: 'settings', action: 'edit' },
      PUT: { module: 'settings', action: 'edit' }
    }
  },
  {
    file: 'src/app/api/tax/reports/route.ts',
    methods: {
      GET: { module: 'reports', action: 'view' },
      POST: { module: 'reports', action: 'create' },
      PUT: { module: 'reports', action: 'edit' }
    }
  },
  // UOM
  {
    file: 'src/app/api/uom/route.ts',
    methods: {
      GET: { module: 'inventory', action: 'view' },
      POST: { module: 'inventory', action: 'create' },
      DELETE: { module: 'inventory', action: 'delete' }
    }
  },
  // Users
  {
    file: 'src/app/api/users/route.ts',
    methods: {
      GET: { module: 'users', action: 'view' },
      POST: { module: 'users', action: 'create' },
      PUT: { module: 'users', action: 'edit' },
      DELETE: { module: 'users', action: 'delete' }
    }
  }
];

export function applyRouteWrapping() {
  for (const rule of rules) {
    const filePath = path.resolve(rule.file);
    if (!fs.existsSync(filePath)) {
      console.error(`File not found: ${filePath}`);
      continue;
    }

    let content = fs.readFileSync(filePath, 'utf8');
    if (content.includes('withAuth')) {
      console.log(`Skipping already wrapped file: ${rule.file}`);
      continue;
    }

    // 1. Ensure withAuth import at top
    if (!content.includes("from '@/lib/auth-middleware'")) {
      content = `import { withAuth } from '@/lib/auth-middleware';\n` + content;
    }

    const exportedWrappers: string[] = [];

    // 2. Replace export (async )?function METHOD with async function handleMethod
    for (const [method, perm] of Object.entries(rule.methods)) {
      const handlerName = `handle${method.charAt(0).toUpperCase() + method.slice(1).toLowerCase()}`;
      
      const fnRegex = new RegExp(`export\\s+(async\\s+)?function\\s+${method}\\s*\\(`, 'g');
      if (fnRegex.test(content)) {
        content = content.replace(fnRegex, `async function ${handlerName}(`);
        exportedWrappers.push(
          `export const ${method} = withAuth(${handlerName} as any, { permission: { module: '${perm.module}', action: '${perm.action}' } });`
        );
      } else {
        // In case it was export const METHOD = async (...) => ...
        const constRegex = new RegExp(`export\\s+const\\s+${method}\\s*=\\s*`, 'g');
        if (constRegex.test(content)) {
          content = content.replace(constRegex, `const ${handlerName} = `);
          exportedWrappers.push(
            `export const ${method} = withAuth(${handlerName} as any, { permission: { module: '${perm.module}', action: '${perm.action}' } });`
          );
        }
      }
    }

    if (exportedWrappers.length > 0) {
      content = content.trimEnd() + '\n\n' + exportedWrappers.join('\n') + '\n';
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`[SUCCESS] Wrapped ${rule.file} with ${exportedWrappers.length} handler(s)`);
    } else {
      console.warn(`[WARN] No handlers found to wrap in ${rule.file}`);
    }
  }
}

// If run directly via tsx
if (require.main === module) {
  applyRouteWrapping();
}
