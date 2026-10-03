// EDI Parser and Generator for X12 format
// This implementation supports basic EDI X12 parsing and generation

export interface EDISegment {
  id: string;
  elements: string[];
}

export interface EDIEnvelope {
  segments: EDISegment[];
}

export interface EDI850PurchaseOrder {
  orderId: string;
  orderDate: string;
  supplierId: string;
  supplierName: string;
  items: {
    lineNum: string;
    productId: string;
    quantity: number;
    unitPrice: number;
    uom: string;
  }[];
  totalAmount: number;
}

export interface EDI810Invoice {
  invoiceId: string;
  invoiceDate: string;
  orderId: string;
  customerId: string;
  customerName: string;
  items: {
    lineNum: string;
    productId: string;
    quantity: number;
    unitPrice: number;
    amount: number;
  }[];
  totalAmount: number;
}

// Parse EDI X12 string into segments
export function parseEDI(ediString: string): EDIEnvelope {
  // Split by segment terminator (~)
  const segments = ediString.split('~');
  
  const parsedSegments: EDISegment[] = [];
  
  for (const segment of segments) {
    if (segment.trim() === '') continue;
    
    // Split by element separator (*)
    const elements = segment.split('*');
    
    // First element is the segment ID
    const id = elements[0];
    
    // Rest are the data elements
    const dataElements = elements.slice(1);
    
    parsedSegments.push({
      id,
      elements: dataElements
    });
  }
  
  return {
    segments: parsedSegments
  };
}

// Generate EDI X12 string from segments
export function generateEDI(envelope: EDIEnvelope): string {
  return envelope.segments
    .map(segment => `${segment.id}*${segment.elements.join('*')}`)
    .join('~') + '~';
}

// Parse EDI 850 Purchase Order
export function parseEDI850(ediString: string): EDI850PurchaseOrder {
  const envelope = parseEDI(ediString);
  
  // Find the BEG segment (Beginning Segment)
  const begSegment = envelope.segments.find(s => s.id === 'BEG');
  if (!begSegment) {
    throw new Error('Invalid EDI 850: Missing BEG segment');
  }
  
  // Find the N1 segment (Name - Supplier)
  const n1Segment = envelope.segments.find(s => s.id === 'N1' && s.elements[0] === 'ST');
  
  // Find all PO1 segments (Baseline Item Data)
  const po1Segments = envelope.segments.filter(s => s.id === 'PO1');
  
  // Find the CTT segment (Transaction Totals)
  const cttSegment = envelope.segments.find(s => s.id === 'CTT');
  
  return {
    orderId: begSegment.elements[3] || '',
    orderDate: begSegment.elements[5] || '',
    supplierId: n1Segment?.elements[2] || '',
    supplierName: n1Segment?.elements[1] || '',
    items: po1Segments.map((segment, index) => ({
      lineNum: segment.elements[0] || (index + 1).toString(),
      productId: segment.elements[6] || '',
      quantity: parseInt(segment.elements[2] || '0'),
      unitPrice: parseFloat(segment.elements[4] || '0'),
      uom: segment.elements[3] || ''
    })),
    totalAmount: cttSegment ? parseFloat(cttSegment.elements[1] || '0') : 0
  };
}

// Generate EDI 850 Purchase Order
export function generateEDI850(po: EDI850PurchaseOrder): string {
  const segments: EDISegment[] = [
    // ISA - Interchange Control Header
    {
      id: 'ISA',
      elements: [
        '00', // Authorization Information Qualifier
        '', // Authorization Information
        '00', // Security Information Qualifier
        '', // Security Information
        'ZZ', // Interchange ID Qualifier
        'SENDERID', // Interchange Sender ID
        'ZZ', // Interchange ID Qualifier
        'RECEIVERID', // Interchange Receiver ID
        '231231', // Interchange Date
        '1200', // Interchange Time
        'U', // Interchange Control Standards Identifier
        '00401', // Interchange Control Version Number
        '000000001', // Interchange Control Number
        '0', // Acknowledgment Requested
        'P', // Usage Indicator
        '>' // Component Element Separator
      ]
    },
    // GS - Functional Group Header
    {
      id: 'GS',
      elements: [
        'PO', // Functional Identifier Code
        'SENDERID', // Application Sender's Code
        'RECEIVERID', // Application Receiver's Code
        '20231231', // Date
        '1200', // Time
        '1', // Group Control Number
        'X', // Responsible Agency Code
        '00401' // Version / Release / Industry Identifier Code
      ]
    },
    // ST - Transaction Set Header
    {
      id: 'ST',
      elements: [
        '850', // Transaction Set Identifier Code
        '0001' // Transaction Set Control Number
      ]
    },
    // BEG - Beginning Segment for Purchase Order
    {
      id: 'BEG',
      elements: [
        '00', // Transaction Set Purpose Code
        'SA', // Purchase Order Type Code
        po.orderId, // Purchase Order Number
        '', // Release Number
        po.orderDate, // Date
        '' // Contract Number
      ]
    },
    // N1 - Name (Supplier)
    {
      id: 'N1',
      elements: [
        'ST', // Entity Identifier Code
        po.supplierName, // Name
        '92', // Identification Code Qualifier
        po.supplierId // Identification Code
      ]
    }
  ];
  
  // Add PO1 segments for each item
  po.items.forEach((item, index) => {
    segments.push({
      id: 'PO1',
      elements: [
        item.lineNum, // Assigned Identification
        item.quantity.toString(), // Quantity Ordered
        item.uom, // Unit or Basis for Measurement Code
        item.unitPrice.toString(), // Unit Price
        '', // Basis of Unit Price Code
        'VP', // Product/Service ID Qualifier
        item.productId // Product/Service ID
      ]
    });
  });
  
  // Add CTT - Transaction Totals
  segments.push({
    id: 'CTT',
    elements: [
      po.items.length.toString(), // Number of Line Items
      po.totalAmount.toString() // Hash Total
    ]
  });
  
  // SE - Transaction Set Trailer
  segments.push({
    id: 'SE',
    elements: [
      (segments.length + 2).toString(), // Number of Included Segments
      '0001' // Transaction Set Control Number
    ]
  });
  
  // GE - Functional Group Trailer
  segments.push({
    id: 'GE',
    elements: [
      '1', // Number of Transaction Sets Included
      '1' // Group Control Number
    ]
  });
  
  // IEA - Interchange Control Trailer
  segments.push({
    id: 'IEA',
    elements: [
      '1', // Number of Included Functional Groups
      '000000001' // Interchange Control Number
    ]
  });
  
  return generateEDI({ segments });
}

// Parse EDI 810 Invoice
export function parseEDI810(ediString: string): EDI810Invoice {
  const envelope = parseEDI(ediString);
  
  // Find the BIG segment (Beginning Segment for Invoice)
  const bigSegment = envelope.segments.find(s => s.id === 'BIG');
  if (!bigSegment) {
    throw new Error('Invalid EDI 810: Missing BIG segment');
  }
  
  // Find the N1 segment (Name - Customer)
  const n1Segment = envelope.segments.find(s => s.id === 'N1' && s.elements[0] === 'ST');
  
  // Find all IT1 segments (Baseline Item Data)
  const it1Segments = envelope.segments.filter(s => s.id === 'IT1');
  
  // Find the TDS segment (Total Monetary Value Summary)
  const tdsSegment = envelope.segments.find(s => s.id === 'TDS');
  
  return {
    invoiceId: bigSegment.elements[2] || '',
    invoiceDate: bigSegment.elements[1] || '',
    orderId: bigSegment.elements[3] || '',
    customerId: n1Segment?.elements[2] || '',
    customerName: n1Segment?.elements[1] || '',
    items: it1Segments.map((segment, index) => ({
      lineNum: segment.elements[0] || (index + 1).toString(),
      productId: segment.elements[6] || '',
      quantity: parseInt(segment.elements[2] || '0'),
      unitPrice: parseFloat(segment.elements[4] || '0'),
      amount: parseFloat(segment.elements[9] || '0')
    })),
    totalAmount: tdsSegment ? parseFloat(tdsSegment.elements[0] || '0') : 0
  };
}

// Generate EDI 810 Invoice
export function generateEDI810(invoice: EDI810Invoice): string {
  const segments: EDISegment[] = [
    // ISA - Interchange Control Header
    {
      id: 'ISA',
      elements: [
        '00', // Authorization Information Qualifier
        '', // Authorization Information
        '00', // Security Information Qualifier
        '', // Security Information
        'ZZ', // Interchange ID Qualifier
        'SENDERID', // Interchange Sender ID
        'ZZ', // Interchange ID Qualifier
        'RECEIVERID', // Interchange Receiver ID
        '231231', // Interchange Date
        '1200', // Interchange Time
        'U', // Interchange Control Standards Identifier
        '00401', // Interchange Control Version Number
        '000000001', // Interchange Control Number
        '0', // Acknowledgment Requested
        'P', // Usage Indicator
        '>' // Component Element Separator
      ]
    },
    // GS - Functional Group Header
    {
      id: 'GS',
      elements: [
        'IN', // Functional Identifier Code
        'SENDERID', // Application Sender's Code
        'RECEIVERID', // Application Receiver's Code
        '20231231', // Date
        '1200', // Time
        '1', // Group Control Number
        'X', // Responsible Agency Code
        '00401' // Version / Release / Industry Identifier Code
      ]
    },
    // ST - Transaction Set Header
    {
      id: 'ST',
      elements: [
        '810', // Transaction Set Identifier Code
        '0001' // Transaction Set Control Number
      ]
    },
    // BIG - Beginning Segment for Invoice
    {
      id: 'BIG',
      elements: [
        invoice.invoiceDate, // Date
        invoice.invoiceId, // Invoice Number
        invoice.orderId, // Purchase Order Number
        '' // Release Number
      ]
    },
    // N1 - Name (Customer)
    {
      id: 'N1',
      elements: [
        'ST', // Entity Identifier Code
        invoice.customerName, // Name
        '92', // Identification Code Qualifier
        invoice.customerId // Identification Code
      ]
    }
  ];
  
  // Add IT1 segments for each item
  invoice.items.forEach((item, index) => {
    segments.push({
      id: 'IT1',
      elements: [
        item.lineNum, // Assigned Identification
        item.quantity.toString(), // Quantity Invoiced
        'EA', // Unit or Basis for Measurement Code
        item.unitPrice.toString(), // Unit Price
        '', // Basis of Unit Price Code
        'VP', // Product/Service ID Qualifier
        item.productId, // Product/Service ID
        '', // Product/Service ID Qualifier
        '', // Product/Service ID
        item.amount.toString() // Monetary Amount
      ]
    });
  });
  
  // Add TDS - Total Monetary Value Summary
  segments.push({
    id: 'TDS',
    elements: [
      invoice.totalAmount.toString() // Amount
    ]
  });
  
  // SE - Transaction Set Trailer
  segments.push({
    id: 'SE',
    elements: [
      (segments.length + 2).toString(), // Number of Included Segments
      '0001' // Transaction Set Control Number
    ]
  });
  
  // GE - Functional Group Trailer
  segments.push({
    id: 'GE',
    elements: [
      '1', // Number of Transaction Sets Included
      '1' // Group Control Number
    ]
  });
  
  // IEA - Interchange Control Trailer
  segments.push({
    id: 'IEA',
    elements: [
      '1', // Number of Included Functional Groups
      '000000001' // Interchange Control Number
    ]
  });
  
  return generateEDI({ segments });
}