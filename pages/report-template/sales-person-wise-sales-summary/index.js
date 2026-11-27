import React from "react";
import ReportTemplateEditor from "@/components/ReportTemplate/ReportTemplateEditor";
import {
  SALES_PERSON_WISE_SALES_SUMMARY_CONFIG,
  editorPropsFromConfig,
} from "@/components/ReportTemplate/salesReportTemplateConfigs";

export default function SalesPersonWiseSalesSummaryTemplatePage() {
  return <ReportTemplateEditor {...editorPropsFromConfig(SALES_PERSON_WISE_SALES_SUMMARY_CONFIG)} />;
}
