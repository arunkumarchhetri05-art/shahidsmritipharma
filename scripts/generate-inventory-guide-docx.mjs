import fs from 'fs';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  ShadingType
} from 'docx';

function createHeading(text, level = HeadingLevel.HEADING_2) {
  return new Paragraph({
    text: text,
    heading: level,
    spacing: { before: 240, after: 120 },
  });
}

function createParagraph(text, isBold = false) {
  return new Paragraph({
    children: [new TextRun({ text, bold: isBold, size: 22 })],
    spacing: { after: 100 },
  });
}

function makeCell(text, isHeader = false, widthPercent = 30) {
  return new TableCell({
    width: { size: widthPercent, type: WidthType.PERCENTAGE },
    shading: isHeader ? { fill: 'F1F5F9', type: ShadingType.CLEAR } : undefined,
    children: [
      new Paragraph({
        children: [
          new TextRun({
            text,
            bold: isHeader,
            size: isHeader ? 20 : 19,
            color: isHeader ? '334155' : '1E293B'
          })
        ]
      })
    ],
    margins: { top: 100, bottom: 100, left: 120, right: 120 }
  });
}

async function generateDocx() {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text: 'SHAHID SMIRITI AYURVEDIC PHARMACY',
                bold: true,
                size: 32,
                color: '064E3B'
              })
            ],
            spacing: { after: 80 }
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'Enterprise Inventory Engine & Opening Stock User Manual',
                bold: true,
                size: 24,
                color: '059669'
              })
            ],
            spacing: { after: 200 }
          }),

          createHeading('Part 1: Excel-Style Editable Opening Stock Grid & Navigation Guide', HeadingLevel.HEADING_1),
          createParagraph('The Opening Stock module at http://localhost:3000/opening-stock provides an integrated two-tier workspace: a top form for manual/CSV entries, a pending queue, and a live, spreadsheet-style editable register of all saved opening stock records.'),

          createHeading('1. Interactive In-Cell Editing (Excel Workflow)', HeadingLevel.HEADING_2),
          createParagraph('Every saved entry displays live in the register table below the form. You can click into editable cells and modify values directly without opening separate edit modals.'),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  makeCell('Editable Field', true, 25),
                  makeCell('Indicator', true, 20),
                  makeCell('System Behavior & Impact', true, 55)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Opening Quantity', false, 25),
                  makeCell('Opening Qty ✎', false, 20),
                  makeCell('Updates opening transaction count. Automatically updates physical batch quantity and the master item stock by the exact same delta. Negative stock prevention prevents reducing below items already dispensed.', false, 55)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Cost Price', false, 25),
                  makeCell('Cost ✎', false, 20),
                  makeCell('Updates inventory valuation for that batch and updates the master item\'s cost price in real-time.', false, 55)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Selling Price', false, 25),
                  makeCell('Selling ✎', false, 20),
                  makeCell('Updates the master selling price (MRP) for the item across the catalog and synchronized across sibling batches.', false, 55)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Batch Number', false, 25),
                  makeCell('Batch ✎', false, 20),
                  makeCell('Modifies the batch identifier directly in the database.', false, 55)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Expiry Date', false, 25),
                  makeCell('Expiry ✎', false, 20),
                  makeCell('Standard date selector; updates batch expiration for automated FEFO allocation and shelf alerts.', false, 55)
                ]
              })
            ]
          }),

          createHeading('2. Keyboard Controls & Shortcuts', HeadingLevel.HEADING_2),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  makeCell('Key Combination', true, 30),
                  makeCell('Action Performed', true, 70)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Click or Tab', false, 30),
                  makeCell('Selects the cell and automatically highlights current value for rapid overwrite.', false, 70)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Enter or Down Arrow (↓)', false, 30),
                  makeCell('Commits the cell change to database and shifts focus to the cell directly below.', false, 70)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Up Arrow (↑)', false, 30),
                  makeCell('Commits the cell change to database and shifts focus to the cell directly above.', false, 70)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Tab / Shift + Tab', false, 30),
                  makeCell('Commits change and moves focus to adjacent cell to the right or left.', false, 70)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Esc', false, 30),
                  makeCell('Cancels pending edit and immediately restores original database value.', false, 70)
                ]
              })
            ]
          }),

          createHeading('3. Where Stock is Listed and Managed Across the Application', HeadingLevel.HEADING_2),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  makeCell('Module Name', true, 25),
                  makeCell('Direct URL', true, 25),
                  makeCell('Purpose & Core Actions', true, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Opening Stock Register', false, 25),
                  makeCell('/opening-stock', false, 25),
                  makeCell('Master entry point for initial inventory; Excel-like spreadsheet editing of quantities, batches, and prices.', false, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Batch Inventory', false, 25),
                  makeCell('/batch-inventory', false, 25),
                  makeCell('Live physical stock categorized by batch numbers, expiry dates, rack/locations, and unit costs.', false, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Item Master Setup', false, 25),
                  makeCell('/items-setup', false, 25),
                  makeCell('Catalog setup: manages item identity, base unit, reorder thresholds (min/max levels), and pricing strategies.', false, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Inventory Analysis', false, 25),
                  makeCell('/inventory-analysis', false, 25),
                  makeCell('Stock valuation, fast/slow moving products, consumption patterns, and stock health indicators.', false, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Expiry Management', false, 25),
                  makeCell('/expiry-management', false, 25),
                  makeCell('Quarantine and disposal management for near-expiry and expired medicine batches.', false, 50)
                ]
              })
            ]
          }),

          createHeading('Part 2: Enterprise Dual-Layer Inventory Architecture & Item Master Guide', HeadingLevel.HEADING_1),
          createParagraph('In this application, inventory operations are executed by a centralized, transaction-safe engine (inventory-engine.ts). Every stock modification is strictly audited, normalized, and synchronized across two tiers.'),

          createHeading('1. The Two-Tier Architecture & Invariant Rule', HeadingLevel.HEADING_2),
          createParagraph('• Tier 1 - Item Master (items table): Base Unit (tablet, bottle, piece), Total Aggregated Stock, MRP Selling Price, Min/Max Reorder Alerts.'),
          createParagraph('• Tier 2 - Batch Inventory (batch_inventory table): Physical breakdown by Batch Number, Expiration Date, and Cost Price.'),
          createParagraph('INVARIANT RULE: Total Item Stock = Sum of All Active Batch Quantities (Item Stock = Σ Batch Quantities)', true),

          createHeading('2. What Adds to Stock (+ IN Flow)', HeadingLevel.HEADING_2),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  makeCell('Transaction Type', true, 25),
                  makeCell('Application Screen', true, 25),
                  makeCell('Inventory & Financial Impact', true, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Opening Stock', false, 25),
                  makeCell('/opening-stock', false, 25),
                  makeCell('Baseline stock when configuring or starting pharmacy. Creates initial batches and baseline inventory ledger.', false, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Purchase / GRN', false, 25),
                  makeCell('/purchase-order\n/grn-manager', false, 25),
                  makeCell('Supplier goods receipt. Adds to existing batch or creates a new batch. Automatically recalculates Weighted Average Cost.', false, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Sales Return', false, 25),
                  makeCell('/sales (Return mode)', false, 25),
                  makeCell('Customer returns medicine. Returned quantity is credited back into original batch and increases master stock.', false, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Stock Adjustment (+)', false, 25),
                  makeCell('/batch-inventory', false, 25),
                  makeCell('Audit correction when physical shelf count is higher than software records.', false, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Branch Transfer IN', false, 25),
                  makeCell('Transfer Module', false, 25),
                  makeCell('Receiving inventory transferred from another warehouse, clinic, or pharmacy dispensary.', false, 50)
                ]
              })
            ]
          }),

          createHeading('3. What Decreases Stock (- OUT Flow)', HeadingLevel.HEADING_2),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  makeCell('Transaction Type', true, 25),
                  makeCell('Application Screen', true, 25),
                  makeCell('Inventory & Financial Impact', true, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Sales Billing', false, 25),
                  makeCell('/sales', false, 25),
                  makeCell('Dispensing medicines to customers. Deducts stock in real-time and writes sales revenue & COGS journal entries.', false, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Purchase Return', false, 25),
                  makeCell('/purchase-order', false, 25),
                  makeCell('Returning expired, defective, or oversupplied stock back to pharmaceutical vendor.', false, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Damage & Spoilage', false, 25),
                  makeCell('/expiry-management', false, 25),
                  makeCell('Write-off for broken glass vials, damaged packaging, or contaminated products.', false, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Expired Stock Disposal', false, 25),
                  makeCell('/expiry-management', false, 25),
                  makeCell('Quarantine and disposal of medicines past their registered expiration dates.', false, 50)
                ]
              }),
              new TableRow({
                children: [
                  makeCell('Stock Adjustment (-)', false, 25),
                  makeCell('/batch-inventory', false, 25),
                  makeCell('Reconciliation deduction when physical stock is missing or unrecorded.', false, 50)
                ]
              })
            ]
          }),

          createHeading('4. Automated Allocation & Safety Protections', HeadingLevel.HEADING_2),
          createParagraph('• FEFO (First Expired, First Out) Rule: When dispensing via /sales, if cashier does not pick a batch manually, the system automatically pulls from the batch with earliest expiration date (ORDER BY expiry_date ASC).'),
          createParagraph('• Negative Stock Guard: If a cashier attempts to bill more units than available, the system immediately rejects the transaction with an explicit error: "Insufficient stock for [Item]. Available: 4, Requested: 5."'),
          createParagraph('• Multi-Batch Automatic Splitting: If an invoice requires 15 units and the oldest batch has only 10, the engine draws 10 from Batch 1 and 5 from Batch 2.'),
          createParagraph('• Base Unit Normalization (UOM): All transactions normalize to the item\'s Base Unit via conversion factors (e.g. 1 Strip = 10 Tablets).'),

          createHeading('5. Roles & Responsibilities of the Item Master Setup (/items-setup)', HeadingLevel.HEADING_2),
          createParagraph('• Atomic Base Unit of Measure (UOM): Defines the single unit of accounting (piece, bottle, tablet).'),
          createParagraph('• Automated Reorder Alerts: Minimum stock triggers dashboard warnings and pre-populates purchase requisitions.'),
          createParagraph('• Category Tracking Rules: Determines whether products require batch/expiry tracking or standard item tracking.'),
          createParagraph('• Pricing Strategy Master: Governs Standard Cost Price, Maximum Retail Price (MRP), and automated markup percentages.')
        ]
      }
    ]
  });

  const buffer = await Packer.toBuffer(doc);
  const docxPath = 'docs/Opening_Stock_and_Inventory_Engine_Guide.docx';
  const downloadsDocxPath = '/Users/taiochikara/Downloads/Opening_Stock_and_Inventory_Engine_Guide.docx';

  fs.writeFileSync(docxPath, buffer);
  fs.writeFileSync(downloadsDocxPath, buffer);

  console.log('DOCX successfully generated at:');
  console.log(' 1. Project doc:', docxPath);
  console.log(' 2. Downloads folder:', downloadsDocxPath);
}

generateDocx().catch(err => {
  console.error('Failed to generate DOCX:', err);
  process.exit(1);
});
