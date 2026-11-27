import React from "react";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import PointOfSaleOutlinedIcon from "@mui/icons-material/PointOfSaleOutlined";
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import TemplateModuleBrowser from "@/components/ReportTemplate/TemplateModuleBrowser";

// Report (document) templates grouped by ERP module.
// Summary templates expose reportKey + isSummary so a Sequence can be set per module.
const REPORT_TEMPLATE_MODULES = [
  {
    key: "inventory",
    title: "Inventory",
    icon: <Inventory2OutlinedIcon color="primary" />,
    templates: [
      {
        key: "stock-balance-statement",
        title: "Stock Balance Statement Template",
        description: "Inventory Stock Balance Statement",
        path: "/report-template/stock-balance-statement/",
        reportKey: "STOCKBALANCESTATEMENT",
        isSummary: true,
      },
      {
        key: "stock-balance-statement-simple",
        title: "Stock Balance Overview Summary Report Template",
        description: "Closing balance per item on a date: No, Item Code, Item Name, UOM, Cost Price, Qty, Value",
        path: "/report-template/stock-balance-statement-simple/",
        reportKey: "STOCKBALANCESTATEMENTSIMPLE",
        isSummary: true,
      },
      {
        key: "stock-balance-statement-detail",
        title: "Stock Balance Overview Detail Report Template",
        description: "Closing balance batch-wise on a date with cost price, selling price and item totals",
        path: "/report-template/stock-balance-statement-detail/",
        reportKey: "STOCKBALANCESTATEMENTDETAIL",
        isSummary: true,
      },
      {
        key: "stock-movement-report",
        title: "Stock Movement Report Template",
        description: "Inventory Stock Movement Report",
        path: "/report-template/stock-movement-report/",
        reportKey: "STOCKMOVEMENTREPORT",
        isSummary: true,
      },
      {
        key: "stock-movement-report-simple",
        title: "Stock Movement Overview Report Template",
        description:
          "Stock Valuation — one row per item: Opening, Qty In, Qty Out, Balance (qty + value)",
        path: "/report-template/stock-movement-report-simple/",
        reportKey: "STOCKMOVEMENTREPORTSIMPLE",
        isSummary: true,
      },
      {
        key: "purchase-order-notes-summary",
        title: "Purchase Order Notes Summary Template",
        description: "Inventory Purchase Order Notes Summary Report",
        path: "/report-template/purchase-order-notes-summary/",
        reportKey: "PONOTESSUMMARY",
        isSummary: true,
      },
      {
        key: "goods-received-notes-summary",
        title: "Goods Received Notes Summary Template",
        description: "Inventory Goods Received Notes Summary Report",
        path: "/report-template/goods-received-notes-summary/",
        reportKey: "GRNNOTESSUMMARY",
        isSummary: true,
      },
      {
        key: "goods-received-notes-summary-simple",
        title: "GRN Overview Summary Report Template",
        description:
          "One row per item: No, Item Code, Description, Uom, Unit Rate, Qty In, Free Qty, Value",
        path: "/report-template/goods-received-notes-summary-simple/",
        reportKey: "GRNNOTESSUMMARYSIMPLE",
        isSummary: true,
      },
      {
        key: "shipment-summary",
        title: "Shipment Summary Template",
        description: "Inventory Shipment Summary Report",
        path: "/report-template/shipment-summary/",
        reportKey: "SHIPMENTSUMMARY",
        isSummary: true,
      },
    ],
  },
  {
    key: "sales",
    title: "Sales",
    icon: <PointOfSaleOutlinedIcon color="primary" />,
    templates: [
      {
        key: "sales-summary",
        title: "Sales Summary Template",
        description: "Sales Summary Report",
        path: "/report-template/sales-summary/",
        reportKey: "SALESSUMMARY",
        isSummary: true,
      },
      {
        key: "sales-person-wise-sales-summary",
        title: "Sales Person Wise Sales Summary Template",
        description: "Sales person, supplier, category, and sub category with cost, sale, and profit",
        path: "/report-template/sales-person-wise-sales-summary/",
        reportKey: "SALESPERSONWISESALESSUMMARY",
        isSummary: true,
      },
      {
        key: "customer-payment-summary",
        title: "Customer Payment Summary Template",
        description: "Customer Payment Summary Report",
        path: "/report-template/customer-payment-summary/",
        reportKey: "CUSTOMERPAYMENTSUMMARY",
        isSummary: true,
      },
      {
        key: "outstanding-report",
        title: "Outstanding Report Template",
        description: "Customer Outstanding Report",
        path: "/report-template/outstanding-report/",
        reportKey: "OUTSTANDINGREPORT",
        isSummary: true,
      },
    ],
  },
  {
    key: "finance",
    title: "Finance",
    icon: <AccountBalanceOutlinedIcon color="primary" />,
    templates: [
      {
        key: "shift-summary",
        title: "Shift Summary Template",
        description: "Finance Shift Summary Report",
        path: "/report-template/shift-summary/",
        reportKey: "SHIFTSUMMARY",
        isSummary: true,
      },
      {
        key: "bank-history",
        title: "Bank History Template",
        description: "Finance Bank History Report",
        path: "/report-template/bank-history/",
        reportKey: "BANKHISTORY",
        isSummary: true,
      },
      {
        key: "cash-book-summary",
        title: "Cash Book Summary Template",
        description: "Finance Cash Book Summary Report",
        path: "/report-template/cash-book-summary/",
        reportKey: "CASHBOOKSUMMARY",
        isSummary: true,
      },
      {
        key: "cash-flow-summary",
        title: "Cash Flow Summary Template",
        description: "Finance Cash Flow Summary Report",
        path: "/report-template/cash-flow-summary/",
        reportKey: "CASHFLOWSUMMARY",
        isSummary: true,
      },
      {
        key: "profitability-report",
        title: "Profitability Report Template",
        description: "Finance Profitability Report",
        path: "/report-template/profitability-report/",
        reportKey: "PROFITABILITYREPORT",
        isSummary: true,
      },
      {
        key: "company-wise-profit",
        title: "Company Wise Profit Template",
        description: "Finance Company Wise Profit Report",
        path: "/report-template/company-wise-profit/",
        reportKey: "COMPANYWISEPROFIT",
        isSummary: true,
      },
    ],
  },
];

export default function ReportTemplatePage() {
  return (
    <TemplateModuleBrowser
      pageTitle="Report Template"
      basePath="/report-template/report-template"
      modules={REPORT_TEMPLATE_MODULES}
      emptyMessage="No report templates have been configured yet."
      enableSummarySequence
    />
  );
}
