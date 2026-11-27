import React from "react";
import ReportTemplateEditor from "@/components/ReportTemplate/ReportTemplateEditor";
import {
  STOCK_BALANCE_SIMPLE_CONFIG,
  editorPropsFromConfig,
} from "@/components/ReportTemplate/inventoryReportTemplateConfigs";

export default function StockBalanceStatementSimpleTemplatePage() {
  return <ReportTemplateEditor {...editorPropsFromConfig(STOCK_BALANCE_SIMPLE_CONFIG)} />;
}
