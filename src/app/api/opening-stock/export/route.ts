import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { withAuth } from '@/lib/auth-middleware';
import Papa from 'papaparse';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const SELECT_ENTRIES = `
  SELECT m.id                         AS "movementId",
         i.id                         AS "itemId",
         i.item_code                  AS "itemCode",
         i.name,
         i.category,
         COALESCE(m.uom, i.unit)      AS unit,
         m.batch_id                   AS "batchId",
         b.batch_number               AS "batchNumber",
         TO_CHAR(b.expiry_date, 'YYYY-MM-DD') AS "expiryDate",
         m.quantity::float            AS quantity,
         COALESCE(b.quantity, i.stock)::float AS "currentStock",
         COALESCE(m.cost_price, i.cost_price, 0)::float AS "costPrice",
         COALESCE(i.price, m.selling_price, 0)::float   AS "sellingPrice",
         m.created_at                 AS "createdAt"
  FROM stock_movements m
  JOIN items i ON i.id = m.medicine_id
  LEFT JOIN batch_inventory b ON b.id = m.batch_id
  WHERE m.reference_type = 'OPENING_STOCK'
  ORDER BY i.name ASC, m.id ASC
`;

function formatDisplayDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const clean = String(dateStr).split('T')[0];
  const parts = clean.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

const money = (n: number) =>
  n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const GET = withAuth(
  async (request: Request) => {
    const { searchParams } = new URL(request.url);
    const format = (searchParams.get('format') || 'excel').toLowerCase();
    const query = (searchParams.get('query') || '').trim().toLowerCase();

    // Query entries
    const res = await pool.query(SELECT_ENTRIES);
    let rows: any[] = res.rows || [];

    // Filter if search query exists
    if (query) {
      rows = rows.filter((r) =>
        [r.name, r.itemCode, r.category, r.batchNumber].some(
          (v) => v && String(v).toLowerCase().includes(query)
        )
      );
    }

    const todayStr = new Date().toISOString().split('T')[0];

    // Compute totals
    const totals = rows.reduce(
      (acc, r) => {
        acc.qty += Number(r.quantity || 0);
        acc.inStock += Number(r.currentStock || 0);
        acc.cost += Number(r.quantity || 0) * Number(r.costPrice || 0);
        acc.sale += Number(r.quantity || 0) * Number(r.sellingPrice || 0);
        return acc;
      },
      { qty: 0, inStock: 0, cost: 0, sale: 0 }
    );

    // Fetch company info for headers
    let companyName = 'Shahid Smriti Ayurveda Hospital Pvt. Ltd.';
    let pan = '605964428';
    let address = 'Balaju, Kathmandu, Nepal';
    let currency = 'Rs';
    try {
      const compRes = await pool.query('SELECT * FROM company_info LIMIT 1');
      if (compRes.rows[0]) {
        companyName = compRes.rows[0].name || companyName;
        pan = compRes.rows[0].pan || pan;
        address = compRes.rows[0].address || address;
        currency = compRes.rows[0].currency || currency;
      }
    } catch {
      // Use defaults if table not present
    }

    // --- PDF Export ---
    if (format === 'pdf') {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const nowStr = new Date().toLocaleString('en-GB');

      // Header Branding
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42);
      doc.text(companyName, 14, 12);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`${address} | PAN: ${pan}`, 14, 17);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(5, 150, 105);
      doc.text('OPENING STOCK INVENTORY STATEMENT', 14, 23);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Generated on: ${nowStr}   |   Total Records: ${rows.length} items   |   Opening Qty: ${totals.qty.toLocaleString('en-IN')}   |   Valuation: ${currency} ${money(totals.cost)}`,
        14,
        28
      );

      const headers = [
        '#',
        'Code',
        'Item',
        'Batch',
        'Expiry',
        'Unit',
        'Opening Qty',
        'In Stock',
        `Cost (${currency})`,
        `Selling (${currency})`,
        `Amount (${currency})`,
        'Margin',
      ];

      const body = rows.map((r, i) => {
        const cost = Number(r.costPrice || 0);
        const sell = Number(r.sellingPrice || 0);
        const qty = Number(r.quantity || 0);
        const margin = cost > 0 ? `${(((sell - cost) / cost) * 100).toFixed(1)}%` : '—';
        const amount = money(qty * cost);
        const itemName = r.name + (r.category ? `\n[${r.category}]` : '');

        return [
          (i + 1).toString(),
          r.itemCode || '—',
          itemName,
          r.batchNumber || '—',
          formatDisplayDate(r.expiryDate),
          r.unit || '—',
          qty.toString(),
          (r.currentStock || 0).toString(),
          cost.toFixed(2),
          sell.toFixed(2),
          amount,
          margin,
        ];
      });

      const foot = [
        [
          'Total',
          '',
          `${rows.length} items`,
          '',
          '',
          '',
          totals.qty.toString(),
          totals.inStock.toString(),
          '',
          '',
          money(totals.cost),
          '',
        ],
      ];

      const autoTableFn = (autoTable as any).default || autoTable;
      autoTableFn(doc, {
        startY: 32,
        head: [headers],
        body,
        foot,
        theme: 'grid',
        headStyles: {
          fillColor: [16, 185, 129],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 7.5,
          halign: 'left',
          valign: 'middle',
        },
        bodyStyles: {
          fontSize: 7,
          textColor: [30, 41, 59],
          cellPadding: 1.5,
          valign: 'middle',
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
        footStyles: {
          fillColor: [241, 245, 249],
          textColor: [15, 23, 42],
          fontStyle: 'bold',
          fontSize: 7.5,
          valign: 'middle',
        },
        columnStyles: {
          0: { halign: 'center', cellWidth: 10 },
          1: { halign: 'left', cellWidth: 22 },
          2: { halign: 'left', cellWidth: 65 },
          3: { halign: 'left', cellWidth: 22 },
          4: { halign: 'center', cellWidth: 20 },
          5: { halign: 'center', cellWidth: 16 },
          6: { halign: 'right', cellWidth: 20 },
          7: { halign: 'right', cellWidth: 18 },
          8: { halign: 'right', cellWidth: 22 },
          9: { halign: 'right', cellWidth: 22 },
          10: { halign: 'right', cellWidth: 24 },
          11: { halign: 'right', cellWidth: 16 },
        },
        didDrawPage: (data: any) => {
          const pageCount = (doc.internal as any).getNumberOfPages();
          const pageSize = doc.internal.pageSize;
          const pageHeight = pageSize.height || pageSize.getHeight();
          const pageWidth = pageSize.width || pageSize.getWidth();

          doc.setFontSize(7);
          doc.setTextColor(148, 163, 184);
          doc.text(
            `Page ${data.pageNumber} of ${pageCount}  •  ${companyName}`,
            pageWidth / 2,
            pageHeight - 6,
            { align: 'center' }
          );
        },
      });

      const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
      const filename = `Opening_Stock_Statement_${todayStr}.pdf`;

      return new NextResponse(pdfBuffer, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Cache-Control': 'no-cache',
        },
      });
    }

    // --- Excel / CSV Export ---
    const headers = [
      '#',
      'Code',
      'Item',
      'Category',
      'Batch',
      'Expiry',
      'Unit',
      'Opening Qty',
      'In Stock',
      `Cost (${currency})`,
      `Selling (${currency})`,
      `Amount (${currency})`,
      'Margin',
    ];

    const dataRows = rows.map((r, i) => {
      const cost = Number(r.costPrice || 0);
      const sell = Number(r.sellingPrice || 0);
      const qty = Number(r.quantity || 0);
      const margin = cost > 0 ? `${(((sell - cost) / cost) * 100).toFixed(1)}%` : '—';
      const amount = (qty * cost).toFixed(2);

      return [
        i + 1,
        r.itemCode || '',
        r.name,
        r.category || '',
        r.batchNumber || '',
        formatDisplayDate(r.expiryDate),
        r.unit || '',
        qty,
        r.currentStock || 0,
        cost.toFixed(2),
        sell.toFixed(2),
        amount,
        margin,
      ];
    });

    const totalsRow = [
      'Total',
      '',
      `${rows.length} items`,
      '',
      '',
      '',
      '',
      totals.qty,
      totals.inStock,
      '',
      '',
      totals.cost.toFixed(2),
      '',
    ];

    const csvContent = Papa.unparse({
      fields: headers,
      data: [...dataRows, totalsRow],
    });

    const filename = `Opening_Stock_All_Records_${todayStr}.csv`;
    const csvBuffer = Buffer.from('\uFEFF' + csvContent, 'utf-8');

    return new NextResponse(csvBuffer, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-cache',
      },
    });
  },
  { permission: { module: 'inventory', action: 'view' } }
);
