import React from "react";
import ReportTemplateEditor from "@/components/ReportTemplate/ReportTemplateEditor";
import {
  STOCK_MOVEMENT_SIMPLE_CONFIG,
  editorPropsFromConfig,
} from "@/components/ReportTemplate/inventoryReportTemplateConfigs";

export default function StockMovementReportSimpleTemplatePage() {
  return (
    <ReportTemplateEditor
      {...editorPropsFromConfig(STOCK_MOVEMENT_SIMPLE_CONFIG)}
    />
  );
}
