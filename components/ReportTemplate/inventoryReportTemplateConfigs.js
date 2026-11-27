/**
 * Shared configs for Inventory REPORT templates
 * (/report-template/report-template/?module=inventory).
 * Tier A: editable {{#lineItems}} columns + orientation
 * Tier C: orientation only (grouped / multi-row layouts)
 */

const LOGO =
  '<div style="width:150px;height:58px;border:1px dashed #c0c0c0;border-radius:6px;display:flex;align-items:center;justify-content:center;color:#9aa0a6;font:600 12px Arial,sans-serif;">LOGO</div>';

const companySample = {
  companyLogo: LOGO,
  companyName: "INK FUSION",
  companyAddress: "192, Polwatta road, Pamunwa, Maharagama.",
  companyContact: "0768680890",
};

const inventoryReportBreadcrumbs = (templateName) => [
  { label: "Report Template", href: "/report-template/report-template/" },
  {
    label: "Inventory",
    href: "/report-template/report-template/?module=inventory",
  },
  { label: templateName },
];

// ── Stock Balance Statement ─────────────────────────────────────
export const STOCK_BALANCE_CONFIG = {
  reportKey: "STOCKBALANCESTATEMENT",
  templateName: "Stock Balance Statement Template",
  breadcrumbs: inventoryReportBreadcrumbs("Stock Balance Statement Template"),
  sampleData: {
    ...companySample,
    generatedOn: "23-Jul-2026 11:30 AM",
    warehouseName: "Main",
    currentUser: "Admin",
    fromDate: "All",
    toDate: "All",
    supplierFilter: "All Suppliers",
    categoryFilter: "All Categories",
    subCategoryFilter: "All Sub Categories",
    productFilter: "All Items",
    totalQty: "3,181",
    totalValue: "7,027,131.05",
  },
  fieldGroups: [
    {
      id: "product",
      title: "Product details",
      fields: [
        {
          token: "supplierName",
          label: "Supplier",
          header: "Supplier",
          numeric: false,
        },
        {
          token: "categoryName",
          label: "Category",
          header: "Category",
          numeric: false,
        },
        {
          token: "subCategoryName",
          label: "Sub Category",
          header: "Sub Category",
          numeric: false,
        },
        {
          token: "itemCode",
          label: "Item Code",
          header: "Item Code",
          numeric: false,
        },
        {
          token: "itemName",
          label: "Item Name",
          header: "Item Name",
          numeric: false,
        },
        { token: "uom", label: "UOM", header: "UOM", numeric: false },
      ],
    },
    {
      id: "batch",
      title: "Batch / GRN",
      fields: [
        {
          token: "grnNumber",
          label: "GRN Number",
          header: "GRN Number",
          numeric: false,
        },
        { token: "batchNumber", label: "Batch", header: "Batch", numeric: false },
        {
          token: "expiryDate",
          label: "Expiry Date",
          header: "Expiry Date",
          numeric: false,
        },
      ],
    },
    {
      id: "value",
      title: "Qty, cost & selling",
      fields: [
        { token: "qty", label: "Qty", header: "Qty", numeric: true },
        { token: "unitCost", label: "Unit Cost", header: "Unit Cost", numeric: true },
        {
          token: "totalCost",
          label: "Total Cost",
          header: "Total Cost",
          numeric: true,
        },
        {
          token: "sellingPrice",
          label: "Selling Price",
          header: "Selling Price",
          numeric: true,
        },
        {
          token: "totalSellingPrice",
          label: "Total Selling Price",
          header: "Total Selling Price",
          numeric: true,
        },
      ],
    },
  ],
  defaultLineItemsBlock: `{{#lineItems}}
          <tr>
            <td>{{supplierName}}</td>
            <td>{{categoryName}}</td>
            <td>{{subCategoryName}}</td>
            <td>{{itemCode}}</td>
            <td>{{itemName}}</td>
            <td>{{uom}}</td>
            <td>{{grnNumber}}</td>
            <td>{{batchNumber}}</td>
            <td>{{expiryDate}}</td>
            <td class="num">{{qty}}</td>
            <td class="num">{{unitCost}}</td>
            <td class="num">{{totalCost}}</td>
            <td class="num">{{sellingPrice}}</td>
            <td class="num">{{totalSellingPrice}}</td>
          </tr>
          {{/lineItems}}`,
  sampleLineItems: [
    {
      supplierName: "HANGZHUO CAIHUI TECHNOLOGY CO.LTD",
      categoryName: "SUBLIMATION",
      subCategoryName: "AUDLEY",
      itemCode: "0000000010",
      itemName: "Sample Item A",
      uom: "PCS",
      grnNumber: "GRN-000125",
      batchNumber: "B-001",
      expiryDate: "31-Dec-2027",
      qty: "120",
      unitCost: "1,250.00",
      totalCost: "150,000.00",
      sellingPrice: "1,800.00",
      totalSellingPrice: "216,000.00",
    },
    {
      supplierName: "HANGZHUO CAIHUI TECHNOLOGY CO.LTD",
      categoryName: "SUBLIMATION",
      subCategoryName: "AUDLEY",
      itemCode: "0000000011",
      itemName: "Sample Item B",
      uom: "PCS",
      grnNumber: "GRN-000198",
      batchNumber: "B-014",
      expiryDate: "15-Mar-2028",
      qty: "85",
      unitCost: "980.50",
      totalCost: "83,342.50",
      sellingPrice: "1,450.00",
      totalSellingPrice: "123,250.00",
    },
  ],
  buildLineTokenMap: (item) => ({ ...item }),
};

// ── Stock Balance Overview Summary ──────────────────────────────
export const STOCK_BALANCE_SIMPLE_CONFIG = {
  reportKey: "STOCKBALANCESTATEMENTSIMPLE",
  templateName: "Stock Balance Overview Summary Report Template",
  breadcrumbs: inventoryReportBreadcrumbs(
    "Stock Balance Overview Summary Report Template"
  ),
  enableDateRangeOption: true,
  sampleData: {
    ...companySample,
    generatedOn: "23-Jul-2026 11:30 AM",
    warehouseName: "Main",
    currentUser: "Admin",
    fromDate: "23-Jul-2026",
    toDate: "23-Jul-2026",
    asOfDate: "23-Jul-2026",
    asOfDateTime: "23-Jul-2026 11:59 PM",
    dateFilterLabel: "As At",
    dateFilterValue: "23-Jul-2026 11:59 PM",
    supplierFilter: "All Suppliers",
    categoryFilter: "All Categories",
    subCategoryFilter: "All Sub Categories",
    productFilter: "All Items",
    totalQty: "205",
    totalValue: "233,342.50",
  },
  fieldGroups: [
    {
      id: "line",
      title: "Stock line",
      fields: [
        { token: "no", label: "No", header: "No", numeric: false },
        { token: "itemCode", label: "Item Code", header: "Item Code", numeric: false },
        { token: "itemName", label: "Item Name", header: "Item Name", numeric: false },
        { token: "uom", label: "UOM", header: "UOM", numeric: false },
        { token: "unitRate", label: "Cost Price", header: "Cost Price", numeric: true },
        { token: "qty", label: "Qty", header: "Qty", numeric: true },
        { token: "value", label: "Value", header: "Value", numeric: true },
      ],
    },
  ],
  defaultLineItemsBlock: `{{#lineItems}}
          <tr>
            <td>{{no}}</td>
            <td>{{itemCode}}</td>
            <td>{{itemName}}</td>
            <td>{{uom}}</td>
            <td class="num">{{unitRate}}</td>
            <td class="num">{{qty}}</td>
            <td class="num">{{value}}</td>
          </tr>
          {{/lineItems}}`,
  sampleLineItems: [
    {
      no: "1",
      itemCode: "0000000010",
      itemName: "Sample Item A",
      uom: "PCS",
      unitRate: "1,250.00",
      qty: "120",
      value: "150,000.00",
    },
    {
      no: "2",
      itemCode: "0000000011",
      itemName: "Sample Item B",
      uom: "PCS",
      unitRate: "980.50",
      qty: "85",
      value: "83,342.50",
    },
  ],
  buildLineTokenMap: (item) => ({ ...item }),
};

// ── Stock Balance Overview Detail (batch-wise) ──────────────────
export const STOCK_BALANCE_DETAIL_CONFIG = {
  reportKey: "STOCKBALANCESTATEMENTDETAIL",
  templateName: "Stock Balance Overview Detail Report Template",
  breadcrumbs: inventoryReportBreadcrumbs(
    "Stock Balance Overview Detail Report Template"
  ),
  enableDateRangeOption: true,
  sampleData: {
    ...companySample,
    generatedOn: "23-Jul-2026 11:30 AM",
    warehouseName: "Main",
    currentUser: "Admin",
    fromDate: "23-Jul-2026",
    toDate: "23-Jul-2026",
    asOfDate: "23-Jul-2026",
    asOfDateTime: "23-Jul-2026 11:59 PM",
    dateFilterLabel: "As At",
    dateFilterValue: "23-Jul-2026 11:59 PM",
    supplierFilter: "All Suppliers",
    categoryFilter: "All Categories",
    subCategoryFilter: "All Sub Categories",
    productFilter: "All Items",
    totalItems: "1",
    totalBatches: "2",
    totalQty: "205",
    totalValue: "233,342.50",
    totalSellingValue: "339,250.00",
  },
  fieldGroups: [
    {
      id: "product",
      title: "Product",
      fields: [
        { token: "no", label: "No", header: "No", numeric: false },
        { token: "itemCode", label: "Item Code", header: "Item Code", numeric: false },
        { token: "itemName", label: "Item Name", header: "Item Name", numeric: false },
        { token: "uom", label: "UOM", header: "UOM", numeric: false },
        { token: "categoryName", label: "Category", header: "Category", numeric: false },
        { token: "subCategoryName", label: "Sub Category", header: "Sub Category", numeric: false },
        { token: "supplierName", label: "Supplier", header: "Supplier", numeric: false },
      ],
    },
    {
      id: "batch",
      title: "Batch",
      fields: [
        { token: "grnNumber", label: "GRN No", header: "GRN No", numeric: false },
        { token: "batchNumber", label: "Batch", header: "Batch", numeric: false },
        { token: "receivedDate", label: "Received", header: "Received", numeric: false },
        { token: "expiryDate", label: "Expiry", header: "Expiry", numeric: false },
      ],
    },
    {
      id: "value",
      title: "Qty, cost & selling",
      fields: [
        { token: "qty", label: "Qty", header: "Qty", numeric: true },
        { token: "costPrice", label: "Cost Price", header: "Cost Price", numeric: true },
        { token: "costValue", label: "Cost Value", header: "Cost Value", numeric: true },
        { token: "sellingPrice", label: "Selling Price", header: "Selling Price", numeric: true },
        { token: "sellingValue", label: "Selling Value", header: "Selling Value", numeric: true },
      ],
    },
  ],
  defaultLineItemsBlock: `{{#lineItems}}
          <tr class="{{rowClass}}">
            <td>{{no}}</td>
            <td>{{itemCode}}</td>
            <td>{{itemName}}</td>
            <td>{{uom}}</td>
            <td>{{supplierName}}</td>
            <td>{{grnNumber}}</td>
            <td>{{batchNumber}}</td>
            <td>{{receivedDate}}</td>
            <td>{{expiryDate}}</td>
            <td class="num">{{qty}}</td>
            <td class="num">{{costPrice}}</td>
            <td class="num">{{costValue}}</td>
            <td class="num">{{sellingPrice}}</td>
            <td class="num">{{sellingValue}}</td>
          </tr>
          {{/lineItems}}`,
  sampleLineItems: [
    {
      rowClass: "item-header",
      no: "1",
      itemCode: "0000000010",
      itemName: "Sample Item A",
      uom: "PCS",
      categoryName: "SUBLIMATION",
      subCategoryName: "AUDLEY",
      supplierName: "",
      grnNumber: "",
      batchNumber: "",
      receivedDate: "",
      expiryDate: "",
      qty: "",
      costPrice: "",
      costValue: "",
      sellingPrice: "",
      sellingValue: "",
    },
    {
      rowClass: "batch",
      no: "",
      itemCode: "",
      itemName: "",
      uom: "PCS",
      categoryName: "SUBLIMATION",
      subCategoryName: "AUDLEY",
      supplierName: "HANGZHUO CAIHUI",
      grnNumber: "GRN-000125",
      batchNumber: "B-001",
      receivedDate: "01-Jul-2026",
      expiryDate: "31-Dec-2027",
      qty: "120",
      costPrice: "1,250.00",
      costValue: "150,000.00",
      sellingPrice: "1,800.00",
      sellingValue: "216,000.00",
    },
    {
      rowClass: "batch",
      no: "",
      itemCode: "",
      itemName: "",
      uom: "PCS",
      categoryName: "SUBLIMATION",
      subCategoryName: "AUDLEY",
      supplierName: "HANGZHUO CAIHUI",
      grnNumber: "GRN-000198",
      batchNumber: "B-014",
      receivedDate: "12-Jul-2026",
      expiryDate: "15-Mar-2028",
      qty: "85",
      costPrice: "980.50",
      costValue: "83,342.50",
      sellingPrice: "1,450.00",
      sellingValue: "123,250.00",
    },
    {
      rowClass: "item-total",
      no: "",
      itemCode: "",
      itemName: "Total - Sample Item A (Avg Cost)",
      uom: "",
      categoryName: "",
      subCategoryName: "",
      supplierName: "",
      grnNumber: "",
      batchNumber: "2 batches",
      receivedDate: "",
      expiryDate: "",
      qty: "205",
      costPrice: "1,138.26",
      costValue: "233,342.50",
      sellingPrice: "",
      sellingValue: "339,250.00",
    },
  ],
  buildLineTokenMap: (item) => ({ ...item }),
};

// ── Purchase Order Notes Summary ────────────────────────────────
export const PO_NOTES_SUMMARY_CONFIG = {
  reportKey: "PONOTESSUMMARY",
  templateName: "Purchase Order Notes Summary Template",
  breadcrumbs: inventoryReportBreadcrumbs(
    "Purchase Order Notes Summary Template"
  ),
  sampleData: {
    ...companySample,
    generatedOn: "23-Jul-2026 04:30 PM",
    warehouseName: "Main",
    currentUser: "Admin",
    fromDate: "01-Jul-2026",
    toDate: "23-Jul-2026",
    supplierFilter: "All Suppliers",
    categoryFilter: "All Categories",
    subCategoryFilter: "All Sub Categories",
    productFilter: "All Items",
    statusFilter: "All Statuses",
    totalOrders: "2",
    totalQty: "150.00",
    totalAmount: "125,000.00",
  },
  fieldGroups: [
    {
      id: "doc",
      title: "Document details",
      fields: [
        { token: "poDate", label: "PO Date", header: "PO Date", numeric: false },
        {
          token: "purchaseOrderNo",
          label: "PO No",
          header: "PO No",
          numeric: false,
        },
        { token: "grnNo", label: "GRN No", header: "GRN No", numeric: false },
        {
          token: "supplierName",
          label: "Supplier",
          header: "Supplier",
          numeric: false,
        },
        {
          token: "referenceNo",
          label: "Reference",
          header: "Reference",
          numeric: false,
        },
        { token: "status", label: "Status", header: "Status", numeric: false },
      ],
    },
    {
      id: "totals",
      title: "Qty & amounts",
      fields: [
        { token: "qty", label: "Qty", header: "Qty", numeric: true },
        { token: "amount", label: "Amount", header: "Amount", numeric: true },
        { token: "remark", label: "Remark", header: "Remark", numeric: false },
      ],
    },
  ],
  defaultLineItemsBlock: `{{#lineItems}}
          <tr>
            <td>{{poDate}}</td>
            <td>{{purchaseOrderNo}}</td>
            <td>{{grnNo}}</td>
            <td>{{supplierName}}</td>
            <td>{{referenceNo}}</td>
            <td>{{status}}</td>
            <td class="num">{{qty}}</td>
            <td class="num">{{amount}}</td>
            <td>{{remark}}</td>
          </tr>
          {{/lineItems}}`,
  sampleLineItems: [
    {
      poDate: "01-Jul-2026",
      purchaseOrderNo: "PO-000125",
      grnNo: "GRN-000098",
      supplierName: "ABC Suppliers",
      referenceNo: "REF-001",
      status: "GRN Completed",
      qty: "100.00",
      amount: "80,000.00",
      remark: "Urgent",
    },
    {
      poDate: "10-Jul-2026",
      purchaseOrderNo: "PO-000142",
      grnNo: "—",
      supplierName: "XYZ Traders",
      referenceNo: "REF-014",
      status: "Pending",
      qty: "50.00",
      amount: "45,000.00",
      remark: "—",
    },
  ],
  buildLineTokenMap: (item) => ({ ...item }),
};

// ── Goods Received Notes Summary ────────────────────────────────
export const GRN_NOTES_SUMMARY_CONFIG = {
  reportKey: "GRNNOTESSUMMARY",
  templateName: "Goods Received Notes Summary Template",
  breadcrumbs: inventoryReportBreadcrumbs(
    "Goods Received Notes Summary Template"
  ),
  sampleData: {
    ...companySample,
    generatedOn: "23-Jul-2026 04:45 PM",
    warehouseName: "Main",
    currentUser: "Admin",
    fromDate: "01-Jul-2026",
    toDate: "23-Jul-2026",
    dateBasis: "GRN/PO created Date",
    supplierFilter: "All Suppliers",
    categoryFilter: "All Categories",
    subCategoryFilter: "All Sub Categories",
    productFilter: "All Items",
    totalGrns: "2",
    totalQty: "175.00",
    totalAmount: "142,500.00",
  },
  fieldGroups: [
    {
      id: "doc",
      title: "Document details",
      fields: [
        {
          token: "grnDate",
          label: "GRN Date",
          header: "GRN Date",
          numeric: false,
        },
        {
          token: "documentNo",
          label: "GRN No",
          header: "GRN No",
          numeric: false,
        },
        {
          token: "purchaseOrderNo",
          label: "PO No",
          header: "PO No",
          numeric: false,
        },
        {
          token: "referenceNo",
          label: "Reference",
          header: "Reference",
          numeric: false,
        },
        {
          token: "supplierName",
          label: "Supplier",
          header: "Supplier",
          numeric: false,
        },
      ],
    },
    {
      id: "totals",
      title: "Qty & amounts",
      fields: [
        { token: "qty", label: "Qty", header: "Qty", numeric: true },
        { token: "amount", label: "Amount", header: "Amount", numeric: true },
        { token: "remark", label: "Remark", header: "Remark", numeric: false },
      ],
    },
  ],
  defaultLineItemsBlock: `{{#lineItems}}
          <tr>
            <td>{{grnDate}}</td>
            <td>{{documentNo}}</td>
            <td>{{purchaseOrderNo}}</td>
            <td>{{referenceNo}}</td>
            <td>{{supplierName}}</td>
            <td class="num">{{qty}}</td>
            <td class="num">{{amount}}</td>
            <td>{{remark}}</td>
          </tr>
          {{/lineItems}}`,
  sampleLineItems: [
    {
      grnDate: "01-Jul-2026",
      documentNo: "GRN-000098",
      purchaseOrderNo: "PO-000125",
      referenceNo: "REF-001",
      supplierName: "ABC Suppliers",
      qty: "100.00",
      amount: "80,000.00",
      remark: "Urgent",
    },
    {
      grnDate: "12-Jul-2026",
      documentNo: "GRN-000112",
      purchaseOrderNo: "—",
      referenceNo: "REF-020",
      supplierName: "XYZ Traders",
      qty: "75.00",
      amount: "62,500.00",
      remark: "—",
    },
  ],
  buildLineTokenMap: (item) => ({ ...item }),
};

// ── GRN Overview ────────────────────────────────────────────────
export const GRN_NOTES_SUMMARY_SIMPLE_CONFIG = {
  reportKey: "GRNNOTESSUMMARYSIMPLE",
  templateName: "GRN Overview Summary Report Template",
  breadcrumbs: inventoryReportBreadcrumbs("GRN Overview Summary Report Template"),
  sampleData: {
    ...companySample,
    generatedOn: "23-Jul-2026 04:45 PM",
    warehouseName: "Main",
    currentUser: "Admin",
    fromDate: "1st June 2026",
    toDate: "30th June 2026",
    dateBasis: "Stock In Date",
    supplierFilter: "All Suppliers",
    categoryFilter: "All Categories",
    subCategoryFilter: "All Sub Categories",
    productFilter: "All Items",
    totalQtyIn: "10.00",
    totalFreeQty: "2.00",
    totalValue: "1,400.00",
  },
  fieldGroups: [
    {
      id: "line",
      title: "GRN line",
      fields: [
        { token: "no", label: "No", header: "No", numeric: false },
        {
          token: "itemCode",
          label: "Item Code",
          header: "Item Code",
          numeric: false,
        },
        {
          token: "itemName",
          label: "Description",
          header: "Description",
          numeric: false,
        },
        { token: "uom", label: "Uom", header: "Uom", numeric: false },
        {
          token: "unitRate",
          label: "Unit Rate",
          header: "Unit Rate",
          numeric: true,
        },
        { token: "qtyIn", label: "Qty In", header: "Qty In", numeric: true },
        {
          token: "freeQty",
          label: "Free Qty",
          header: "Free Qty",
          numeric: true,
        },
        { token: "value", label: "Value", header: "Value", numeric: true },
      ],
    },
  ],
  defaultLineItemsBlock: `{{#lineItems}}
          <tr>
            <td>{{no}}</td>
            <td>{{itemCode}}</td>
            <td>{{itemName}}</td>
            <td>{{uom}}</td>
            <td class="num">{{unitRate}}</td>
            <td class="num">{{qtyIn}}</td>
            <td class="num">{{freeQty}}</td>
            <td class="num">{{value}}</td>
          </tr>
          {{/lineItems}}`,
  sampleLineItems: [
    {
      no: "1",
      itemCode: "000001",
      itemName: "AAAAA",
      uom: "No",
      unitRate: "100.00",
      qtyIn: "5.00",
      freeQty: "0.00",
      value: "500.00",
    },
    {
      no: "2",
      itemCode: "000002",
      itemName: "BBBBB",
      uom: "No",
      unitRate: "150.00",
      qtyIn: "2.00",
      freeQty: "1.00",
      value: "300.00",
    },
    {
      no: "3",
      itemCode: "000003",
      itemName: "CCCCC",
      uom: "No",
      unitRate: "200.00",
      qtyIn: "3.00",
      freeQty: "1.00",
      value: "600.00",
    },
  ],
  buildLineTokenMap: (item) => ({ ...item }),
};

// ── Shipment Summary ────────────────────────────────────────────
export const SHIPMENT_SUMMARY_CONFIG = {
  reportKey: "SHIPMENTSUMMARY",
  templateName: "Shipment Summary Template",
  breadcrumbs: inventoryReportBreadcrumbs("Shipment Summary Template"),
  sampleData: {
    ...companySample,
    generatedOn: "23-Jul-2026 05:00 PM",
    warehouseName: "Main",
    currentUser: "Admin",
    fromDate: "01-Jul-2026",
    toDate: "23-Jul-2026",
    supplierFilter: "All Suppliers",
    categoryFilter: "All Categories",
    subCategoryFilter: "All Sub Categories",
    productFilter: "All Items",
    statusFilter: "All Statuses",
    totalShipments: "2",
    totalQty: "160.00",
    totalAmount: "210,000.00",
  },
  fieldGroups: [
    {
      id: "doc",
      title: "Document details",
      fields: [
        {
          token: "shipmentDate",
          label: "Ship Date",
          header: "Ship Date",
          numeric: false,
        },
        {
          token: "documentNo",
          label: "Shipment No",
          header: "Shipment No",
          numeric: false,
        },
        {
          token: "purchaseOrderNos",
          label: "PO No",
          header: "PO No",
          numeric: false,
        },
        {
          token: "supplierName",
          label: "Supplier",
          header: "Supplier",
          numeric: false,
        },
        {
          token: "referenceNo",
          label: "Reference",
          header: "Reference",
          numeric: false,
        },
        { token: "status", label: "Status", header: "Status", numeric: false },
      ],
    },
    {
      id: "totals",
      title: "Qty & amounts",
      fields: [
        { token: "qty", label: "Qty", header: "Qty", numeric: true },
        { token: "amount", label: "Amount", header: "Amount", numeric: true },
        { token: "remark", label: "Remark", header: "Remark", numeric: false },
      ],
    },
  ],
  defaultLineItemsBlock: `{{#lineItems}}
          <tr>
            <td>{{shipmentDate}}</td>
            <td>{{documentNo}}</td>
            <td>{{purchaseOrderNos}}</td>
            <td>{{supplierName}}</td>
            <td>{{referenceNo}}</td>
            <td>{{status}}</td>
            <td class="num">{{qty}}</td>
            <td class="num">{{amount}}</td>
            <td>{{remark}}</td>
          </tr>
          {{/lineItems}}`,
  sampleLineItems: [
    {
      shipmentDate: "02-Jul-2026",
      documentNo: "SHP-000045",
      purchaseOrderNos: "PO-000125",
      supplierName: "ABC Suppliers",
      referenceNo: "REF-S01",
      status: "Dispatched",
      qty: "100.00",
      amount: "120,000.00",
      remark: "Sea freight",
    },
    {
      shipmentDate: "15-Jul-2026",
      documentNo: "SHP-000052",
      purchaseOrderNos: "PO-000142",
      supplierName: "XYZ Traders",
      referenceNo: "REF-S08",
      status: "Ordered",
      qty: "60.00",
      amount: "90,000.00",
      remark: "—",
    },
  ],
  buildLineTokenMap: (item) => ({ ...item }),
};

// ── Stock Movement Overview / Stock Valuation ───────────────────
export const STOCK_MOVEMENT_SIMPLE_CONFIG = {
  reportKey: "STOCKMOVEMENTREPORTSIMPLE",
  templateName: "Stock Movement Overview Report Template",
  breadcrumbs: inventoryReportBreadcrumbs(
    "Stock Movement Overview Report Template"
  ),
  sampleData: {
    ...companySample,
    generatedOn: "23-Jul-2026 03:30 PM",
    warehouseName: "Main",
    currentUser: "Admin",
    fromDate: "1st June 2026",
    toDate: "30th June 2026",
    supplierFilter: "All Suppliers",
    categoryFilter: "All Categories",
    subCategoryFilter: "All Sub Categories",
    productFilter: "All Items",
    totalOpeningValue: "4,500.00",
    totalQtyInValue: "1,400.00",
    totalQtyOutValue: "3,050.00",
    totalBalanceValue: "2,850.00",
  },
  fieldGroups: [
    {
      id: "line",
      title: "Stock valuation line",
      fields: [
        { token: "no", label: "No", header: "No", numeric: false },
        {
          token: "itemCode",
          label: "Item Code",
          header: "Item Code",
          numeric: false,
        },
        {
          token: "itemName",
          label: "Description",
          header: "Description",
          numeric: false,
        },
        { token: "uom", label: "Uom", header: "Uom", numeric: false },
        {
          token: "unitRate",
          label: "Unit Rate",
          header: "Unit Rate",
          numeric: true,
        },
        {
          token: "openingQty",
          label: "Opening Qty",
          header: "Opening Qty",
          numeric: true,
        },
        {
          token: "openingValue",
          label: "Opening Value",
          header: "Opening Value",
          numeric: true,
        },
        { token: "qtyIn", label: "Qty In", header: "Qty In", numeric: true },
        {
          token: "qtyInValue",
          label: "Qty In Value",
          header: "Qty In Value",
          numeric: true,
        },
        { token: "qtyOut", label: "Qty Out", header: "Qty Out", numeric: true },
        {
          token: "qtyOutValue",
          label: "Qty Out Value",
          header: "Qty Out Value",
          numeric: true,
        },
        {
          token: "balanceQty",
          label: "Balance Qty",
          header: "Balance Qty",
          numeric: true,
        },
        {
          token: "balanceValue",
          label: "Balance Value",
          header: "Balance Value",
          numeric: true,
        },
      ],
    },
  ],
  defaultLineItemsBlock: `{{#lineItems}}
          <tr>
            <td>{{no}}</td>
            <td>{{itemCode}}</td>
            <td>{{itemName}}</td>
            <td>{{uom}}</td>
            <td class="num">{{unitRate}}</td>
            <td class="num">{{openingQty}}</td>
            <td class="num">{{openingValue}}</td>
            <td class="num">{{qtyIn}}</td>
            <td class="num">{{qtyInValue}}</td>
            <td class="num">{{qtyOut}}</td>
            <td class="num">{{qtyOutValue}}</td>
            <td class="num">{{balanceQty}}</td>
            <td class="num">{{balanceValue}}</td>
          </tr>
          {{/lineItems}}`,
  sampleLineItems: [
    {
      no: "1",
      itemCode: "000001",
      itemName: "AAAAA",
      uom: "No",
      unitRate: "100.00",
      openingQty: "10.00",
      openingValue: "1,000.00",
      qtyIn: "5.00",
      qtyInValue: "500.00",
      qtyOut: "10.00",
      qtyOutValue: "1,000.00",
      balanceQty: "5.00",
      balanceValue: "500.00",
    },
    {
      no: "2",
      itemCode: "000002",
      itemName: "BBBBB",
      uom: "No",
      unitRate: "150.00",
      openingQty: "10.00",
      openingValue: "1,500.00",
      qtyIn: "2.00",
      qtyInValue: "300.00",
      qtyOut: "7.00",
      qtyOutValue: "1,050.00",
      balanceQty: "5.00",
      balanceValue: "750.00",
    },
    {
      no: "3",
      itemCode: "000003",
      itemName: "CCCCC",
      uom: "No",
      unitRate: "200.00",
      openingQty: "10.00",
      openingValue: "2,000.00",
      qtyIn: "3.00",
      qtyInValue: "600.00",
      qtyOut: "5.00",
      qtyOutValue: "1,000.00",
      balanceQty: "8.00",
      balanceValue: "1,600.00",
    },
  ],
  buildLineTokenMap: (item) => ({ ...item }),
};

/** Helper props for thin ReportTemplateEditor pages (Tier A). */
export const editorPropsFromConfig = (config) => ({
  reportKey: config.reportKey,
  templateName: config.templateName,
  pageTitle: config.templateName,
  breadcrumbs: config.breadcrumbs,
  sampleData: config.sampleData,
  sampleLineItems: config.sampleLineItems,
  buildLineTokenMap: config.buildLineTokenMap,
  fieldGroups: config.fieldGroups,
  defaultLineItemsBlock: config.defaultLineItemsBlock,
  enableOrientation: true,
  enableDateRangeOption: Boolean(config.enableDateRangeOption),
});

/** Tier C — Stock Movement (grouped product blocks). */
export const STOCK_MOVEMENT_META = {
  reportKey: "STOCKMOVEMENTREPORT",
  templateName: "Stock Movement Report Template",
  breadcrumbs: inventoryReportBreadcrumbs("Stock Movement Report Template"),
  sampleData: {
    ...companySample,
    generatedOn: "23-Jul-2026 03:30 PM",
    warehouseName: "Main",
    currentUser: "Admin",
    fromDate: "01-Jul-2026",
    toDate: "23-Jul-2026",
    supplierFilter: "All Suppliers",
    categoryFilter: "All Categories",
    subCategoryFilter: "All Sub Categories",
    productFilter: "All Items",
    totalQtyIn: "135.00",
    totalQtyOut: "15.00",
  },
  sampleRows: `
  <tr class="item-header"><td colspan="9">0000000100 - XP 600 BRAND NEW PRINT HEAD</td></tr>
  <tr class="stock-mark"><td>Start Stock</td><td>—</td><td>—</td><td>0000000100</td><td>XP 600 BRAND NEW PRINT HEAD</td><td>—</td><td class="num">0.00</td><td class="num">0.00</td><td class="num">100.00</td></tr>
  <tr><td>01-Jul-2026</td><td>GRN-000125</td><td>GoodReceivedNote</td><td>0000000100</td><td>XP 600 BRAND NEW PRINT HEAD</td><td>B-001</td><td class="num">120.00</td><td class="num">0.00</td><td class="num">220.00</td></tr>
  <tr><td>05-Jul-2026</td><td>INV-000482</td><td>Invoice</td><td>0000000100</td><td>XP 600 BRAND NEW PRINT HEAD</td><td>B-001</td><td class="num">0.00</td><td class="num">15.00</td><td class="num">205.00</td></tr>
  <tr class="stock-mark"><td>End Stock</td><td>—</td><td>—</td><td>0000000100</td><td>XP 600 BRAND NEW PRINT HEAD</td><td>—</td><td class="num">0.00</td><td class="num">0.00</td><td class="num">205.00</td></tr>
`,
};
