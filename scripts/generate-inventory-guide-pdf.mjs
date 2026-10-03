import fs from 'fs';
import { chromium } from 'playwright';

const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Inventory Engine & Opening Stock User Guide - Shahid Smiriti Ayurvedic Pharmacy</title>
  <style>
    @page {
      size: A4;
      margin: 14mm 14mm 16mm 14mm;
      @bottom-right {
        content: counter(page);
      }
    }
    *, *::before, *::after {
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1e293b;
      line-height: 1.55;
      font-size: 13px;
      margin: 0;
      padding: 0;
      background: #ffffff;
    }
    .header-banner {
      border-bottom: 2px solid #059669;
      padding-bottom: 12px;
      margin-bottom: 20px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .header-title h1 {
      font-size: 22px;
      font-weight: 800;
      color: #064e3b;
      margin: 0 0 4px 0;
      letter-spacing: -0.5px;
    }
    .header-title .subtitle {
      font-size: 13px;
      font-weight: 500;
      color: #059669;
      margin: 0;
    }
    .header-meta {
      text-align: right;
      font-size: 11px;
      color: #64748b;
    }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .badge-emerald { background: #d1fae5; color: #065f46; }
    .badge-blue { background: #dbeafe; color: #1e40af; }
    .badge-amber { background: #fef3c7; color: #92400e; }

    h2 {
      font-size: 16px;
      font-weight: 700;
      color: #0f172a;
      margin: 20px 0 10px 0;
      padding-bottom: 6px;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      gap: 8px;
      break-after: avoid;
    }
    h2::before {
      content: "";
      display: inline-block;
      width: 4px;
      height: 16px;
      background: #059669;
      border-radius: 2px;
    }
    h3 {
      font-size: 13.5px;
      font-weight: 600;
      color: #334155;
      margin: 14px 0 6px 0;
      break-after: avoid;
    }
    p {
      margin: 0 0 8px 0;
      color: #334155;
    }
    .card {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 14px;
      margin: 10px 0;
      background: #f8fafc;
      break-inside: avoid;
    }
    .card-emerald {
      border-color: #a7f3d0;
      background: #f0fdf4;
    }
    .card-title {
      font-weight: 700;
      font-size: 13px;
      color: #065f46;
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 8px 0 14px 0;
      font-size: 11.5px;
      break-inside: avoid;
    }
    th, td {
      border: 1px solid #e2e8f0;
      padding: 6px 9px;
      text-align: left;
      vertical-align: middle;
    }
    th {
      background: #f1f5f9;
      color: #475569;
      font-weight: 600;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    tbody tr:nth-child(even) {
      background: #f8fafc;
    }
    .kbd {
      display: inline-block;
      padding: 1px 6px;
      font-size: 11px;
      font-family: monospace;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 3px;
      box-shadow: 0 1px 0 rgba(0,0,0,0.1);
      color: #334155;
      font-weight: 600;
    }
    .diagram-box {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11.5px;
      line-height: 1.4;
      color: #0f172a;
      white-space: pre;
      overflow-x: auto;
      margin: 12px 0;
      break-inside: avoid;
    }
    .page-break {
      page-break-before: always;
    }
    .formula {
      font-family: monospace;
      font-size: 13px;
      background: #ecfdf5;
      color: #065f46;
      padding: 6px 12px;
      border-left: 3px solid #059669;
      border-radius: 4px;
      display: inline-block;
      margin: 6px 0;
      font-weight: 700;
    }
    ul, ol {
      margin: 6px 0 12px 18px;
      padding: 0;
    }
    li {
      margin-bottom: 4px;
    }
    .footer {
      margin-top: 30px;
      border-top: 1px solid #e2e8f0;
      padding-top: 8px;
      font-size: 10px;
      color: #94a3b8;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>

  <!-- HEADER -->
  <div class="header-banner">
    <div class="header-title">
      <h1>SHAHID SMIRITI AYURVEDIC PHARMACY</h1>
      <div class="subtitle">Enterprise Inventory Engine & Opening Stock User Manual</div>
    </div>
    <div class="header-meta">
      <div><strong>Version:</strong> 2.0 (Production)</div>
      <div><strong>Date:</strong> October 2026</div>
      <div><span class="badge badge-emerald">Operational Standard</span></div>
    </div>
  </div>

  <!-- SECTION 1 -->
  <h2>Part 1: Excel-Style Editable Opening Stock Grid & Navigation Guide</h2>

  <p>The Opening Stock module at <code>http://localhost:3000/opening-stock</code> provides an integrated two-tier workspace: a top form for manual/CSV entries, a pending queue, and a live, spreadsheet-style editable register of all saved opening stock records.</p>

  <h3>1. Interactive In-Cell Editing (Excel Workflow)</h3>
  <p>Every saved entry displays live in the register table below the form. You can click into editable cells and modify values directly without opening separate edit modals:</p>

  <table>
    <thead>
      <tr>
        <th style="width: 25%;">Editable Field</th>
        <th style="width: 20%;">Indicator</th>
        <th>System Behavior & Impact</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Opening Quantity</strong></td>
        <td><code>Opening Qty ✎</code></td>
        <td>Updates the opening transaction count. Automatically updates physical batch quantity and the master item stock by the exact same delta. Negative stock prevention prevents reducing below items already dispensed.</td>
      </tr>
      <tr>
        <td><strong>Cost Price</strong></td>
        <td><code>Cost ✎</code></td>
        <td>Updates the inventory valuation for that batch and updates the master item's cost price in real-time.</td>
      </tr>
      <tr>
        <td><strong>Selling Price</strong></td>
        <td><code>Selling ✎</code></td>
        <td>Updates the master selling price (MRP) for the item across the catalog and synchronized across sibling batches.</td>
      </tr>
      <tr>
        <td><strong>Batch Number</strong></td>
        <td><code>Batch ✎</code></td>
        <td>Modifies the batch identifier directly in the database.</td>
      </tr>
      <tr>
        <td><strong>Expiry Date</strong></td>
        <td><code>Expiry ✎</code></td>
        <td>Standard date selector; updates the batch expiration for automated FEFO allocation and shelf alerts.</td>
      </tr>
    </tbody>
  </table>

  <h3>2. Keyboard Controls & Shortcuts</h3>
  <table>
    <thead>
      <tr>
        <th style="width: 28%;">Key Combination</th>
        <th>Action Performed</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><span class="kbd">Click</span> or <span class="kbd">Tab</span></td>
        <td>Selects the cell and automatically highlights the current value for rapid overwrite.</td>
      </tr>
      <tr>
        <td><span class="kbd">Enter</span> or <span class="kbd">↓</span> (Down Arrow)</td>
        <td>Commits the cell change to the database and shifts focus to the cell directly below.</td>
      </tr>
      <tr>
        <td><span class="kbd">↑</span> (Up Arrow)</td>
        <td>Commits the cell change to the database and shifts focus to the cell directly above.</td>
      </tr>
      <tr>
        <td><span class="kbd">Tab</span> / <span class="kbd">Shift + Tab</span></td>
        <td>Commits the change and moves focus to the adjacent cell to the right or left.</td>
      </tr>
      <tr>
        <td><span class="kbd">Esc</span></td>
        <td>Cancels the pending edit and immediately restores the original database value.</td>
      </tr>
      <tr>
        <td><strong>Visual State Signals</strong></td>
        <td>Cell background flashes <span style="color:#d97706; font-weight:600;">Amber</span> while saving, <span style="color:#059669; font-weight:600;">Green</span> on verified commit, or <span style="color:#dc2626; font-weight:600;">Red</span> with an error alert if validation fails.</td>
      </tr>
    </tbody>
  </table>

  <h3>3. Where Stock is Listed and Managed Across the Application</h3>
  <table>
    <thead>
      <tr>
        <th style="width: 25%;">Module Name</th>
        <th style="width: 25%;">Direct URL</th>
        <th>Purpose & Core Actions</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Opening Stock Register</strong></td>
        <td><code>/opening-stock</code></td>
        <td>Master entry point for initial inventory; Excel-like spreadsheet editing of quantities, batches, and prices.</td>
      </tr>
      <tr>
        <td><strong>Batch Inventory</strong></td>
        <td><code>/batch-inventory</code></td>
        <td>Live physical stock categorized by batch numbers, expiry dates, rack/locations, and unit costs.</td>
      </tr>
      <tr>
        <td><strong>Item Master Setup</strong></td>
        <td><code>/items-setup</code></td>
        <td>Catalog setup: manages item identity, base unit, reorder thresholds (min/max levels), and pricing strategies.</td>
      </tr>
      <tr>
        <td><strong>Inventory Analysis</strong></td>
        <td><code>/inventory-analysis</code></td>
        <td>Stock valuation, fast/slow moving products, consumption patterns, and stock health indicators.</td>
      </tr>
      <tr>
        <td><strong>Expiry Management</strong></td>
        <td><code>/expiry-management</code></td>
        <td>Quarantine and disposal management for near-expiry and expired medicine batches.</td>
      </tr>
    </tbody>
  </table>

  <!-- PAGE BREAK FOR PART 2 -->
  <div class="page-break"></div>

  <!-- SECTION 2 -->
  <h2>Part 2: Enterprise Dual-Layer Inventory Architecture & Item Master Guide</h2>

  <p>In this application, inventory operations are executed by a centralized, transaction-safe engine (<code>inventory-engine.ts</code>). Every stock modification is strictly audited, normalized, and synchronized across two tiers.</p>

  <h3>1. The Two-Tier Inventory Architecture</h3>
  <div class="diagram-box">
┌─────────────────────────────────────────────────────────────────────────────┐
│                            ITEM MASTER (items)                              │
│   • Base Unit: tablet, bottle, piece, tube, kg                              │
│   • Total Aggregated Stock = Exact Mathematical Sum of All Active Batches   │
│   • Standard MRP Selling Price (Rs)                                         │
│   • Min / Max Reorder Thresholds (Low-stock automated alerts)               │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                    ┌──────────────────┴──────────────────┐
                    ▼                                     ▼
         ┌──────────────────────┐              ┌──────────────────────┐
         │   BATCH 1 (OP-001)   │              │   BATCH 2 (B-2026)   │
         │   • Quantity: 40     │              │   • Quantity: 60     │
         │   • Exp: 2027-12-31  │              │   • Exp: 2028-06-30  │
         │   • Cost: Rs 100.00  │              │   • Cost: Rs 105.00  │
         └──────────────────────┘              └──────────────────────┘
  </div>

  <div class="formula">
    Invariant Rule: Total Item Stock = Σ (Batch Quantities)
  </div>

  <h3>2. What Adds to Stock (+ IN Flow)</h3>
  <p>Every incoming transaction creates an <strong>IN</strong> record in <code>stock_movements</code>, adds to the designated batch, and updates the Item Master total stock:</p>

  <table>
    <thead>
      <tr>
        <th style="width: 25%;">Transaction Type</th>
        <th style="width: 25%;">Application Screen</th>
        <th>Inventory & Financial Impact</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Opening Stock</strong></td>
        <td><code>/opening-stock</code></td>
        <td>Baseline stock when configuring or starting the pharmacy. Creates initial batches and baseline inventory ledger.</td>
      </tr>
      <tr>
        <td><strong>Purchase / GRN</strong></td>
        <td><code>/purchase-order</code><br><code>/grn-manager</code></td>
        <td>Supplier goods receipt. Adds to existing batch or creates a new batch. Automatically recalculates the <strong>Weighted Average Cost</strong>.</td>
      </tr>
      <tr>
        <td><strong>Sales Return</strong></td>
        <td><code>/sales</code> (Return mode)</td>
        <td>Customer returns medicine. Returned quantity is credited back into the original batch and increases master stock.</td>
      </tr>
      <tr>
        <td><strong>Stock Adjustment (+)</strong></td>
        <td><code>/batch-inventory</code></td>
        <td>Audit correction when physical shelf count is higher than software records.</td>
      </tr>
      <tr>
        <td><strong>Branch Transfer IN</strong></td>
        <td>Transfer Management</td>
        <td>Receiving inventory transferred from another warehouse, clinic, or pharmacy dispensary.</td>
      </tr>
    </tbody>
  </table>

  <h3>3. What Decreases Stock (- OUT Flow)</h3>
  <p>Every outgoing transaction creates an <strong>OUT</strong> record in <code>stock_movements</code>, deducts from the specific batch, and decreases the Item Master total:</p>

  <table>
    <thead>
      <tr>
        <th style="width: 25%;">Transaction Type</th>
        <th style="width: 25%;">Application Screen</th>
        <th>Inventory & Financial Impact</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Sales Billing</strong></td>
        <td><code>/sales</code></td>
        <td>Dispensing medicines to customers. Deducts stock in real-time and writes the sales revenue & COGS journal entries.</td>
      </tr>
      <tr>
        <td><strong>Purchase Return</strong></td>
        <td><code>/purchase-order</code></td>
        <td>Returning expired, defective, or oversupplied stock back to the pharmaceutical vendor.</td>
      </tr>
      <tr>
        <td><strong>Damage & Spoilage</strong></td>
        <td><code>/expiry-management</code></td>
        <td>Write-off for broken glass vials, damaged packaging, or contaminated products.</td>
      </tr>
      <tr>
        <td><strong>Expired Stock Disposal</strong></td>
        <td><code>/expiry-management</code></td>
        <td>Quarantine and disposal of medicines past their registered expiration dates.</td>
      </tr>
      <tr>
        <td><strong>Stock Adjustment (-)</strong></td>
        <td><code>/batch-inventory</code></td>
        <td>Reconciliation deduction when physical stock is missing or unrecorded.</td>
      </tr>
    </tbody>
  </table>

  <h3>4. Automated Allocation & Safety Protections</h3>
  <ul>
    <li><strong>FEFO (First Expired, First Out) Rule</strong>: When dispensing via <code>/sales</code>, if the cashier does not manually choose a batch, the system automatically pulls from the batch with the <strong>earliest expiry date</strong> (<code>ORDER BY expiry_date ASC</code>). This prevents old stock from languishing on dispensary shelves.</li>
    <li><strong>Negative Stock Guard</strong>: If a cashier attempts to bill more units than physically available, the system immediately rejects the transaction with an explicit error: <em>"Insufficient stock for [Item]. Available: 4, Requested: 5."</em></li>
    <li><strong>Multi-Batch Automatic Splitting</strong>: If an invoice requires 15 units and the oldest batch has only 10, the engine draws 10 from Batch 1 and the remaining 5 from Batch 2.</li>
    <li><strong>Base Unit Normalization (UOM)</strong>: All transactions normalize to the item's Base Unit (defined in Item Master) via conversion factors (e.g. 1 Strip = 10 Tablets).</li>
  </ul>

  <h3>5. Roles & Responsibilities of the Item Master Setup (<code>/items-setup</code>)</h3>
  <div class="card card-emerald">
    <div class="card-title">Item Master Configuration Responsibilities</div>
    <ul>
      <li><strong>Atomic Base Unit of Measure (UOM)</strong>: Defines the single unit of accounting (piece, bottle, tablet).</li>
      <li><strong>Automated Reorder Alerts</strong>: Minimum stock triggers dashboard warnings and pre-populates purchase requisitions.</li>
      <li><strong>Category Tracking Rules</strong>: Determines whether products require batch/expiry tracking (e.g., Ayurvedic Asava & Arishta medicines) or standard item tracking (general retail sundries).</li>
      <li><strong>Pricing Strategy Master</strong>: Governs Standard Cost Price, Maximum Retail Price (MRP), and automated markup percentages.</li>
    </ul>
  </div>

  <div class="footer">
    <div>Shahid Smiriti Ayurvedic Pharmacy Management System</div>
    <div>Confidential & Proprietary · Internal Documentation</div>
  </div>

</body>
</html>
`;

async function generatePDF() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.setContent(htmlContent, { waitUntil: 'networkidle' });
  
  const outputPath = 'docs/Opening_Stock_and_Inventory_Engine_Guide.pdf';
  const downloadsPath = '/Users/taiochikara/Downloads/Opening_Stock_and_Inventory_Engine_Guide.pdf';

  await page.pdf({
    path: outputPath,
    format: 'A4',
    margin: {
      top: '12mm',
      bottom: '14mm',
      left: '12mm',
      right: '12mm'
    },
    printBackground: true
  });

  // Also save directly into the user's Downloads folder for immediate opening
  fs.copyFileSync(outputPath, downloadsPath);

  console.log('PDF successfully generated at:');
  console.log(' 1. Project doc:', outputPath);
  console.log(' 2. Downloads folder:', downloadsPath);

  await browser.close();
}

generatePDF().catch(err => {
  console.error('Failed to generate PDF:', err);
  process.exit(1);
});
