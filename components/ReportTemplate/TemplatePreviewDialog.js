import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import BASE_URL from "Base/api";
import { applyTemplate } from "@/components/ReportTemplate/applyTemplate";
import { EMPTY_LINE_ITEMS_HTML } from "@/components/ReportTemplate/lineItemsEditor";
import { getTemplatePreviewConfig } from "@/components/ReportTemplate/templatePreviewRegistry";

function buildPreviewHtml(sourceHtml, config) {
  if (!sourceHtml) return "";
  if (!config?.sampleData) return sourceHtml;

  const sampleLineItems = config.sampleLineItems || [];
  const buildLineTokenMap = config.buildLineTokenMap;
  const lineTokenMaps = sampleLineItems.map((item) =>
    buildLineTokenMap ? buildLineTokenMap(item) : item
  );

  let simpleLegacy = EMPTY_LINE_ITEMS_HTML;
  if (sampleLineItems.length && config.defaultLineItemsBlock) {
    const rowTplMatch = config.defaultLineItemsBlock.match(
      /\{\{#\s*lineItems\s*\}\}([\s\S]*?)\{\{\/\s*lineItems\s*\}\}/i
    );
    const rowTpl = rowTplMatch?.[1] || "";
    simpleLegacy = lineTokenMaps
      .map((tokens) => {
        let row = rowTpl;
        Object.entries(tokens || {}).forEach(([key, value]) => {
          row = row.replace(
            new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, "gi"),
            value ?? ""
          );
        });
        return row;
      })
      .join("\n");
  }

  return applyTemplate(sourceHtml, config.sampleData, simpleLegacy, {
    lineTokenMaps,
    emptyLineItemsHtml: EMPTY_LINE_ITEMS_HTML,
  });
}

/**
 * Popup that loads a report template and shows sample-data output preview.
 */
export default function TemplatePreviewDialog({
  open,
  onClose,
  template,
  onOpenEditor,
}) {
  const reportKey = template?.reportKey || "";
  const config = useMemo(
    () => getTemplatePreviewConfig(reportKey),
    [reportKey]
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [previewHtml, setPreviewHtml] = useState("");

  useEffect(() => {
    if (!open || !reportKey) return;

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      setPreviewHtml("");
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `${BASE_URL}/ReportTemplate/GetReportTemplateByKey?reportKey=${encodeURIComponent(
            reportKey
          )}`,
          {
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          }
        );
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.message || "Failed to load template preview.");
        }
        const html = data?.htmlContent || data?.HtmlContent || "";
        if (!html) {
          throw new Error("This template has no HTML content yet.");
        }
        if (!cancelled) {
          setPreviewHtml(buildPreviewHtml(html, config));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load template preview.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [open, reportKey, config]);

  const title =
    template?.title || config?.templateName || reportKey || "Template Preview";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      PaperProps={{
        sx: {
          borderRadius: 2,
          height: { xs: "92vh", md: "86vh" },
          maxHeight: "92vh",
        },
      }}
    >
      <DialogTitle sx={{ pb: 1, fontWeight: 700 }}>{title}</DialogTitle>
      <DialogContent
        dividers
        sx={{
          p: 0,
          bgcolor: "#f3f4f6",
          display: "flex",
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        {loading ? (
          <Box
            sx={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              py: 8,
            }}
          >
            <CircularProgress size={32} />
          </Box>
        ) : error ? (
          <Box sx={{ p: 3 }}>
            <Typography color="error">{error}</Typography>
          </Box>
        ) : (
          <Box sx={{ flex: 1, minHeight: 0, p: { xs: 1, sm: 2 } }}>
            <Box
              sx={{
                height: "100%",
                minHeight: { xs: 360, sm: 480 },
                bgcolor: "#fff",
                borderRadius: 1.5,
                overflow: "hidden",
                border: "1px solid",
                borderColor: "divider",
                boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
              }}
            >
              <iframe
                title={`${title} preview`}
                srcDoc={previewHtml}
                style={{
                  width: "100%",
                  height: "100%",
                  border: 0,
                  background: "#fff",
                }}
              />
            </Box>
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 2.5, py: 1.5, gap: 1 }}>
        <Button onClick={onClose} color="inherit">
          Close
        </Button>
        {template?.path ? (
          <Button
            variant="contained"
            endIcon={<OpenInNewOutlinedIcon />}
            onClick={() => {
              onClose?.();
              onOpenEditor?.(template.path);
            }}
          >
            Open editor
          </Button>
        ) : null}
      </DialogActions>
    </Dialog>
  );
}
