import React from "react";
import ReportTemplateEditor from "@/components/ReportTemplate/ReportTemplateEditor";
import {
  GRN_NOTES_SUMMARY_SIMPLE_CONFIG,
  editorPropsFromConfig,
} from "@/components/ReportTemplate/inventoryReportTemplateConfigs";

export default function GoodsReceivedNotesSummarySimpleTemplatePage() {
  return (
    <ReportTemplateEditor
      {...editorPropsFromConfig(GRN_NOTES_SUMMARY_SIMPLE_CONFIG)}
    />
  );
}
