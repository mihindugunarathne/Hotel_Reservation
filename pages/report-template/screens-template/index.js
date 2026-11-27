import React from "react";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import PointOfSaleOutlinedIcon from "@mui/icons-material/PointOfSaleOutlined";
import BuildOutlinedIcon from "@mui/icons-material/BuildOutlined";
import TemplateModuleBrowser from "@/components/ReportTemplate/TemplateModuleBrowser";

// Screen-based print templates grouped by ERP module.
// reportKey enables Sequence (load order) on each card.
const SCREEN_TEMPLATE_MODULES = [
  {
    key: "inventory",
    title: "Inventory",
    icon: <Inventory2OutlinedIcon color="primary" />,
    templates: [
      {
        key: "grn",
        title: "GRN Print Template",
        description: "Goods Received Note",
        path: "/report-template/grn/",
        reportKey: "GRN",
      },
      {
        key: "purchase-order",
        title: "Purchase Order Print Template",
        description: "Purchase Order",
        path: "/report-template/purchase-order/",
        reportKey: "PO",
      },
      {
        key: "grn-return",
        title: "Goods Return Note Print Template",
        description: "Goods Return Note",
        path: "/report-template/grn-return/",
        reportKey: "GRNRETURN",
      },
      {
        key: "shipment",
        title: "Shipment Print Template",
        description: "Shipment Note",
        path: "/report-template/shipment/",
        reportKey: "SHIPMENT",
      },
      {
        key: "stock-dispatch",
        title: "Stock Dispatch Print Template",
        description: "Stock Dispatch",
        path: "/report-template/stock-dispatch/",
        reportKey: "STOCKDISPATCH",
      },
      {
        key: "stock-adjustment",
        title: "Stock Adjustment Print Template",
        description: "Stock Adjustment",
        path: "/report-template/stock-adjustment/",
        reportKey: "STOCKADJUSTMENT",
      },
      {
        key: "stock-details",
        title: "Stock Details Print Template",
        description: "Stock Details List",
        path: "/report-template/stock-details/",
        reportKey: "STOCKDETAILS",
      },
      {
        key: "stock-details-item",
        title: "Stock Details Item Print Template",
        description: "Stock Details per Item",
        path: "/report-template/stock-details-item/",
        reportKey: "STOCKDETAILSITEM",
      },
    ],
  },
  {
    key: "sales",
    title: "Sales",
    icon: <PointOfSaleOutlinedIcon color="primary" />,
    templates: [
      {
        key: "invoice",
        title: "Invoice Print Template",
        description: "Sales Invoice",
        path: "/report-template/invoice/",
        reportKey: "INVOICE",
      },
      {
        key: "sales-order",
        title: "Sales Order Print Template",
        description: "Sales Order",
        path: "/report-template/sales-order/",
        reportKey: "SALESORDER",
      },
      {
        key: "sales-quotation",
        title: "Sales Quotation Print Template",
        description: "Sales Quotation",
        path: "/report-template/sales-quotation/",
        reportKey: "SALESQUOTATION",
      },
      {
        key: "daily-deposit",
        title: "Daily Deposit Print Template",
        description: "Daily Deposit",
        path: "/report-template/daily-deposit/",
        reportKey: "DAILYDEPOSIT",
      },
      {
        key: "credit-note",
        title: "Customer Note Print Template",
        description: "Credit / Debit Note",
        path: "/report-template/credit-note/",
        reportKey: "CREDITNOTE",
      },
      {
        key: "receipt",
        title: "Receipts Print Template",
        description: "Sales Receipt",
        path: "/report-template/receipt/",
        reportKey: "RECEIPT",
      },
      {
        key: "shift",
        title: "Shift Print Template",
        description: "Shift End Report",
        path: "/report-template/shift/",
        reportKey: "SHIFT",
      },
      {
        key: "shipment-invoice",
        title: "Shipment Invoice Print Template",
        description: "Shipment Invoice",
        path: "/report-template/shipment-invoice/",
        reportKey: "SHIPMENTINVOICE",
      },
      {
        key: "day-end",
        title: "Day End Print Template",
        description: "Day End Report",
        path: "/report-template/day-end/",
        reportKey: "DAYEND",
      },
      {
        key: "sales-return",
        title: "Sales Return Print Template",
        description: "Sales Return",
        path: "/report-template/sales-return/",
        reportKey: "SALESRETURN",
      },
      {
        key: "pos-day-end",
        title: "POS Day End Print Template",
        description: "POS Day End Report",
        path: "/report-template/pos-day-end/",
        reportKey: "POSDAYEND",
      },
      {
        key: "cash-in-out",
        title: "Cash In/Out Print Template",
        description: "Cash In/Out",
        path: "/report-template/cash-in-out/",
        reportKey: "CASHINOUT",
      },
      {
        key: "daily-outstandings",
        title: "Daily Outstandings Print Template",
        description: "Daily Customer Outstanding",
        path: "/report-template/daily-outstandings/",
        reportKey: "DAILYOUTSTANDING",
      },
    ],
  },
  {
    key: "service",
    title: "Service Management",
    icon: <BuildOutlinedIcon color="primary" />,
    templates: [
      {
        key: "service-job-card",
        title: "Service Job Card Print Template",
        description: "Service Job Card (intake)",
        path: "/report-template/service-job-card/",
        reportKey: "SERVICEJOBCARD",
      },
      {
        key: "service-repair-estimate",
        title: "Service Repair Estimate Print Template",
        description: "Customer repair estimate / bill",
        path: "/report-template/service-repair-estimate/",
        reportKey: "SERVICEREPAIRESTIMATE",
      },
      {
        key: "service-intake-receipt",
        title: "Service Intake Receipt Print Template",
        description: "Device handover receipt",
        path: "/report-template/service-intake-receipt/",
        reportKey: "SERVICEINTAKERECEIPT",
      },
      {
        key: "service-work-authorization",
        title: "Work Authorization Print Template",
        description: "Approved work authorization",
        path: "/report-template/service-work-authorization/",
        reportKey: "SERVICEWORKAUTH",
      },
      {
        key: "service-invoice",
        title: "Service Invoice Print Template",
        description: "Service Invoice",
        path: "/report-template/service-invoice/",
        reportKey: "SERVICEINVOICE",
      },
      {
        key: "service-purchase-invoice",
        title: "Purchase Invoice Print Template",
        description: "Service Purchase Invoice",
        path: "/report-template/service-purchase-invoice/",
        reportKey: "SERVICEPURCHASEINVOICE",
      },
    ],
  },
];

export default function ScreensTemplatePage() {
  return (
    <TemplateModuleBrowser
      pageTitle="Screens Template"
      basePath="/report-template/screens-template"
      modules={SCREEN_TEMPLATE_MODULES}
      enableSequence
      sequenceHint="Lower number loads first in this module"
    />
  );
}
