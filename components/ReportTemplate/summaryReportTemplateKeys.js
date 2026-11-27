/**
 * Maps Summary Reports API reportName values to ReportTemplate.ReportKey values.
 * Used to apply DisplaySequence from Report Templates onto the Summary Reports list.
 */
export const SUMMARY_REPORT_TEMPLATE_KEYS = {
  StockBalance: "STOCKBALANCESTATEMENT",
  StockBalanceSimple: "STOCKBALANCESTATEMENTSIMPLE",
  StockBalanceDetail: "STOCKBALANCESTATEMENTDETAIL",
  StockMovementReport: "STOCKMOVEMENTREPORT",
  StockMovementReportSimple: "STOCKMOVEMENTREPORTSIMPLE",
  PurchaseOrderNotesSummaryReport: "PONOTESSUMMARY",
  GoodsReceivedNotesSummaryReport: "GRNNOTESSUMMARY",
  GoodsReceivedNotesSummarySimpleReport: "GRNNOTESSUMMARYSIMPLE",
  ShipmentSummaryReport: "SHIPMENTSUMMARY",
  SalesSummaryReport: "SALESSUMMARY",
  SalesPersonWiseSalesSummaryReport: "SALESPERSONWISESALESSUMMARY",
  CustomerPaymentSummaryReport: "CUSTOMERPAYMENTSUMMARY",
  OutstandingReport: "OUTSTANDINGREPORT",
  ShiftSummaryReport: "SHIFTSUMMARY",
  BankHistoryReport: "BANKHISTORY",
  CashBookSummaryReport: "CASHBOOKSUMMARY",
  CashFlowSummaryReport: "CASHFLOWSUMMARY",
  ProfitabilityReport: "PROFITABILITYREPORT",
  CompanyWiseProfit: "COMPANYWISEPROFIT",
};

export const getSummaryReportTemplateKey = (reportName) => {
  if (!reportName) return null;
  return SUMMARY_REPORT_TEMPLATE_KEYS[reportName] || SUMMARY_REPORT_TEMPLATE_KEYS[String(reportName).trim()] || null;
};
