import {
  PO_CONFIG,
  GRN_RETURN_CONFIG,
  SHIPMENT_CONFIG,
  STOCK_DISPATCH_CONFIG,
  STOCK_ADJUSTMENT_CONFIG,
  STOCK_DETAILS_CONFIG,
  STOCK_DETAILS_ITEM_CONFIG,
} from "@/components/ReportTemplate/inventoryTemplateConfigs";
import {
  STOCK_BALANCE_CONFIG,
  STOCK_BALANCE_SIMPLE_CONFIG,
  STOCK_BALANCE_DETAIL_CONFIG,
  PO_NOTES_SUMMARY_CONFIG,
  GRN_NOTES_SUMMARY_CONFIG,
  GRN_NOTES_SUMMARY_SIMPLE_CONFIG,
  SHIPMENT_SUMMARY_CONFIG,
  STOCK_MOVEMENT_SIMPLE_CONFIG,
  STOCK_MOVEMENT_META,
} from "@/components/ReportTemplate/inventoryReportTemplateConfigs";
import {
  INVOICE_CONFIG,
  SALES_ORDER_CONFIG,
  SALES_QUOTATION_CONFIG,
  DAILY_DEPOSIT_CONFIG,
  CREDIT_NOTE_CONFIG,
  RECEIPT_CONFIG,
  SALES_RETURN_CONFIG,
  DAILY_OUTSTANDING_CONFIG,
} from "@/components/ReportTemplate/salesTemplateConfigs";
import {
  SALES_SUMMARY_CONFIG,
  CUSTOMER_PAYMENT_SUMMARY_CONFIG,
  OUTSTANDING_REPORT_CONFIG,
  SALES_PERSON_WISE_SALES_SUMMARY_CONFIG,
} from "@/components/ReportTemplate/salesReportTemplateConfigs";
import {
  SHIFT_SUMMARY_CONFIG,
  BANK_HISTORY_CONFIG,
  CASH_BOOK_SUMMARY_CONFIG,
  CASH_FLOW_SUMMARY_CONFIG,
  PROFITABILITY_REPORT_CONFIG,
  COMPANY_WISE_PROFIT_CONFIG,
} from "@/components/ReportTemplate/financeReportTemplateConfigs";
import {
  JOB_CARD_CONFIG,
  INTAKE_RECEIPT_CONFIG,
  REPAIR_ESTIMATE_CONFIG,
  WORK_AUTH_CONFIG,
  SERVICE_INVOICE_META,
  PURCHASE_INVOICE_META,
} from "@/components/ReportTemplate/serviceTemplateConfigs";

const CONFIGS = [
  PO_CONFIG,
  GRN_RETURN_CONFIG,
  SHIPMENT_CONFIG,
  STOCK_DISPATCH_CONFIG,
  STOCK_ADJUSTMENT_CONFIG,
  STOCK_DETAILS_CONFIG,
  STOCK_DETAILS_ITEM_CONFIG,
  STOCK_BALANCE_CONFIG,
  STOCK_BALANCE_SIMPLE_CONFIG,
  STOCK_BALANCE_DETAIL_CONFIG,
  PO_NOTES_SUMMARY_CONFIG,
  GRN_NOTES_SUMMARY_CONFIG,
  GRN_NOTES_SUMMARY_SIMPLE_CONFIG,
  SHIPMENT_SUMMARY_CONFIG,
  STOCK_MOVEMENT_SIMPLE_CONFIG,
  STOCK_MOVEMENT_META,
  INVOICE_CONFIG,
  SALES_ORDER_CONFIG,
  SALES_QUOTATION_CONFIG,
  DAILY_DEPOSIT_CONFIG,
  CREDIT_NOTE_CONFIG,
  RECEIPT_CONFIG,
  SALES_RETURN_CONFIG,
  DAILY_OUTSTANDING_CONFIG,
  SALES_SUMMARY_CONFIG,
  CUSTOMER_PAYMENT_SUMMARY_CONFIG,
  OUTSTANDING_REPORT_CONFIG,
  SALES_PERSON_WISE_SALES_SUMMARY_CONFIG,
  SHIFT_SUMMARY_CONFIG,
  BANK_HISTORY_CONFIG,
  CASH_BOOK_SUMMARY_CONFIG,
  CASH_FLOW_SUMMARY_CONFIG,
  PROFITABILITY_REPORT_CONFIG,
  COMPANY_WISE_PROFIT_CONFIG,
  JOB_CARD_CONFIG,
  INTAKE_RECEIPT_CONFIG,
  REPAIR_ESTIMATE_CONFIG,
  WORK_AUTH_CONFIG,
  SERVICE_INVOICE_META,
  PURCHASE_INVOICE_META,
];

const BY_KEY = Object.fromEntries(
  CONFIGS.filter((c) => c?.reportKey).map((c) => [String(c.reportKey).toUpperCase(), c])
);

/** Lightweight sample for keys that use a custom editor page (e.g. GRN). */
BY_KEY.GRN = {
  reportKey: "GRN",
  templateName: "GRN Print Template",
  sampleData: {
    companyName: "Your Company (Pvt) Ltd",
    documentNo: "GRN-000123",
    supplierName: "ABC Suppliers",
    grnDate: "12-Nov-2026",
    warehouseName: "Main Warehouse",
  },
};

BY_KEY.SHIFT = {
  reportKey: "SHIFT",
  templateName: "Shift Print Template",
  sampleData: {
    companyName: "Your Company (Pvt) Ltd",
    shiftNo: "SH-001",
    warehouseName: "Main Warehouse",
  },
};

BY_KEY.DAYEND = {
  reportKey: "DAYEND",
  templateName: "Day End Print Template",
  sampleData: { companyName: "Your Company (Pvt) Ltd", warehouseName: "Main Warehouse" },
};

BY_KEY.POSDAYEND = {
  reportKey: "POSDAYEND",
  templateName: "POS Day End Print Template",
  sampleData: { companyName: "Your Company (Pvt) Ltd", warehouseName: "Main Warehouse" },
};

BY_KEY.CASHINOUT = {
  reportKey: "CASHINOUT",
  templateName: "Cash In/Out Print Template",
  sampleData: { companyName: "Your Company (Pvt) Ltd", documentNo: "CIO-001" },
};

BY_KEY.SHIPMENTINVOICE = {
  reportKey: "SHIPMENTINVOICE",
  templateName: "Shipment Invoice Print Template",
  sampleData: { companyName: "Your Company (Pvt) Ltd", documentNo: "SI-001" },
};

export function getTemplatePreviewConfig(reportKey) {
  if (!reportKey) return null;
  return BY_KEY[String(reportKey).trim().toUpperCase()] || null;
}
