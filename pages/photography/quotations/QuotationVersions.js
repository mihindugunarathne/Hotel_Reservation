import React, { useEffect, useState, useRef } from "react";
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Chip,
  CircularProgress,
  Dialog,
  IconButton,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import HistoryIcon from "@mui/icons-material/History";
import VisibilityIcon from "@mui/icons-material/Visibility";
import PrintIcon from "@mui/icons-material/Print";
import CloseIcon from "@mui/icons-material/Close";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import BASE_URL from "Base/api";
import {
  formatCurrency,
  formatDate,
  formatDateWithTime,
} from "@/components/utils/formatHelper";
import {
  DEFAULT_RESERVATION_COMPANY,
  fetchCompanyForDocumentSource,
} from "@/components/Photography/reservationCompany";

const valueOf = (source, lower, upper, fallback = "") =>
  source?.[lower] ?? source?.[upper] ?? fallback;

const normalizeSnapshot = (snapshot = {}) => ({
  customerName: valueOf(snapshot, "customerName", "CustomerName"),
  customerMobileNo: valueOf(snapshot, "customerMobileNo", "CustomerMobileNo"),
  eventTypeName: valueOf(snapshot, "eventTypeName", "EventTypeName"),
  eventTime: valueOf(snapshot, "eventTime", "EventTime"),
  eventDate: valueOf(snapshot, "eventDate", "EventDate"),
  venue: valueOf(snapshot, "venue", "Venue"),
  noOfGuests: valueOf(snapshot, "noOfGuests", "NoOfGuests"),
  lines: (valueOf(snapshot, "lines", "Lines", []) || []).map((line) => ({
    packageName: valueOf(line, "packageName", "PackageName"),
    unitPrice: valueOf(line, "unitPrice", "UnitPrice", 0),
    qty: valueOf(line, "qty", "Qty", 1),
    lineTotal: valueOf(
      line,
      "lineTotal",
      "LineTotal",
      Number(line.unitPrice || line.UnitPrice || 0) *
        Number(line.qty || line.Qty || 1),
    ),
    items: (valueOf(line, "items", "Items", []) || []).map((item) => ({
      lineText: valueOf(item, "lineText", "LineText"),
      isIncluded: valueOf(item, "isIncluded", "IsIncluded", true),
    })),
  })),
  quotationItems: (
    valueOf(snapshot, "quotationItems", "QuotationItems", []) || []
  ).map((item) => ({
    itemName: valueOf(item, "itemName", "ItemName"),
    unitPrice: valueOf(item, "unitPrice", "UnitPrice", 0),
    qty: valueOf(item, "qty", "Qty", 1),
    lineTotal: valueOf(
      item,
      "lineTotal",
      "LineTotal",
      Number(item.unitPrice || item.UnitPrice || 0) *
        Number(item.qty || item.Qty || 1),
    ),
  })),
  addOns: (valueOf(snapshot, "addOns", "AddOns", []) || []).map((addOn) => ({
    name: valueOf(addOn, "name", "Name"),
    price: valueOf(addOn, "price", "Price", 0),
    qty: valueOf(addOn, "qty", "Qty", 1),
    lineTotal: valueOf(
      addOn,
      "lineTotal",
      "LineTotal",
      Number(addOn.price || addOn.Price || 0) *
        Number(addOn.qty || addOn.Qty || 1),
    ),
  })),
  subTotal: valueOf(snapshot, "subTotal", "SubTotal", 0),
  discountAmount: valueOf(snapshot, "discountAmount", "DiscountAmount", 0),
  transportationCost: valueOf(
    snapshot,
    "transportationCost",
    "TransportationCost",
    0,
  ),
  netTotal: valueOf(snapshot, "netTotal", "NetTotal", 0),
  remark: valueOf(snapshot, "remark", "Remark"),
});

const versionDate = (version) =>
  version.savedAt || version.createdOn || version.CreatedOn || "";

const versionKey = (version) => `${version.source}-${version.id}`;

const versionNetTotal = (version) =>
  Number(version.netTotal ?? version.snapshot?.netTotal ?? 0) || 0;

const sortVersions = (items) =>
  [...items].sort((a, b) => {
    const dateDifference =
      new Date(versionDate(b)).getTime() - new Date(versionDate(a)).getTime();
    if (Number.isFinite(dateDifference) && dateDifference !== 0)
      return dateDifference;
    return (Number(b.versionNo) || 0) - (Number(a.versionNo) || 0);
  });

const statusColor = (status) => {
  switch (status) {
    case "Approved":
    case "Sent":
      return "success";
    case "Rejected":
    case "Cancelled":
      return "error";
    case "Pending":
      return "warning";
    default:
      return "default";
  }
};

// The printable document is copied via innerHTML into a print iframe, so it must
// use inline styles only (no MUI / sx).
const docText = { fontSize: 12.5, margin: "0 0 3px 0" };
const docMuted = { ...docText, color: "#444" };
const docLabel = {
  fontSize: 10,
  fontWeight: 700,
  letterSpacing: "0.6px",
  textTransform: "uppercase",
  color: "#8a8a8a",
  marginBottom: 6,
};
const th = (align = "left") => ({
  textAlign: align,
  fontSize: 10.5,
  textTransform: "uppercase",
  letterSpacing: "0.4px",
  color: "#6b6b6b",
  fontWeight: 700,
  padding: "8px 6px",
  borderBottom: "1.5px solid #1a1a1a",
  whiteSpace: "nowrap",
});
const td = (align = "left") => ({
  padding: "12px 6px",
  borderBottom: "1px solid #e5e5e5",
  fontSize: 12.5,
  textAlign: align,
  verticalAlign: "top",
});
const totalCell = (align = "left") => ({
  padding: "8px 6px",
  fontSize: 12.5,
  textAlign: align,
});
const grandTotalCell = (align = "left") => ({
  padding: "10px 6px 8px",
  fontSize: 13.5,
  fontWeight: 700,
  textAlign: align,
  borderTop: "1.5px solid #1a1a1a",
});

function VersionListItem({ version, previous, isLatest, isSelected, onSelect }) {
  const delta = previous ? versionNetTotal(version) - versionNetTotal(previous) : 0;

  return (
    <ButtonBase
      onClick={onSelect}
      aria-current={isSelected ? "true" : undefined}
      sx={{
        width: "100%",
        textAlign: "left",
        display: "block",
        borderRadius: 1.5,
        px: 1.5,
        py: 1.25,
        border: "1px solid",
        borderColor: isSelected ? "primary.main" : "divider",
        bgcolor: isSelected ? "action.selected" : "background.paper",
        boxShadow: isSelected ? "inset 3px 0 0 0 currentColor" : "none",
        color: isSelected ? "primary.main" : "inherit",
        transition: "background-color 120ms, border-color 120ms",
        "&:hover": { bgcolor: isSelected ? "action.selected" : "action.hover" },
        "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main" },
      }}
    >
      <Stack direction="row" alignItems="center" spacing={0.75}>
        <Typography sx={{ fontWeight: 700, fontSize: 14, color: "text.primary" }}>
          v{version.versionNo}
        </Typography>
        {isLatest && (
          <Chip label="Latest" size="small" color="primary" sx={{ height: 18, fontSize: 10.5 }} />
        )}
        {version.source === "local" && (
          <Chip label="Unsaved" size="small" color="warning" sx={{ height: 18, fontSize: 10.5 }} />
        )}
        <Box flexGrow={1} />
        <Chip
          label={version.statusName || "-"}
          size="small"
          variant="outlined"
          color={statusColor(version.statusName)}
          sx={{ height: 20, fontSize: 11 }}
        />
      </Stack>

      <Typography sx={{ fontSize: 12.5, color: "text.secondary", mt: 0.25 }} noWrap>
        {version.note || "Updated"}
      </Typography>

      <Stack direction="row" alignItems="baseline" spacing={1} mt={0.75}>
        <Typography sx={{ fontWeight: 600, fontSize: 13.5, color: "text.primary" }}>
          LKR {formatCurrency(versionNetTotal(version))}
        </Typography>
        {previous && delta !== 0 && (
          <Stack
            direction="row"
            alignItems="center"
            sx={{ fontSize: 11.5, color: delta > 0 ? "success.main" : "error.main" }}
          >
            {delta > 0 ? (
              <ArrowUpwardIcon sx={{ fontSize: 13 }} />
            ) : (
              <ArrowDownwardIcon sx={{ fontSize: 13 }} />
            )}
            {formatCurrency(Math.abs(delta))}
          </Stack>
        )}
      </Stack>

      <Typography sx={{ fontSize: 11.5, color: "text.disabled", mt: 0.25 }} noWrap>
        {formatDateWithTime(versionDate(version)) || "-"}
        {version.createdByName ? ` · ${version.createdByName}` : ""}
      </Typography>
    </ButtonBase>
  );
}

export default function QuotationVersions({ quotation, canPrint = false, showView = false }) {
  const theme = useTheme();
  const isSmall = useMediaQuery(theme.breakpoints.down("md"));
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [versions, setVersions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [company, setCompany] = useState(DEFAULT_RESERVATION_COMPANY);
  const printRef = useRef(null);
  const printIframeRef = useRef(null);
  const previewScrollRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    fetchCompanyForDocumentSource(quotation).then((resolved) => {
      if (!cancelled) setCompany(resolved);
    });
    return () => {
      cancelled = true;
    };
  }, [quotation]);

  useEffect(() => {
    previewScrollRef.current?.scrollTo({ top: 0 });
  }, [selected]);

  const handlePrint = () => {
    if (!printRef.current) return;

    // Remove any previous print iframe so nothing lingers
    if (printIframeRef.current) {
      printIframeRef.current.remove();
      printIframeRef.current = null;
    }

    const printContent = printRef.current.innerHTML;

    // Hidden iframe instead of window.open — this keeps the print dialog
    // directly over the current page with no second browser window visible
    // behind it.
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);
    printIframeRef.current = iframe;

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`
      <html>
        <head>
          <title></title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            @page { size: A4; margin: 0; }
            html, body { margin: 0; padding: 0; }
            body { font-family: 'Helvetica Neue', Arial, sans-serif; padding: 14mm; }
          </style>
        </head>
        <body>${printContent}</body>
      </html>
    `);
    doc.close();

    // Give the iframe a tick to render before invoking print, then clean up afterwards
    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }, 250);

    const cleanup = () => {
      if (printIframeRef.current === iframe) {
        iframe.remove();
        printIframeRef.current = null;
      }
    };
    iframe.contentWindow.onafterprint = cleanup;
    // Fallback in case onafterprint doesn't fire (some browsers on cancel)
    setTimeout(cleanup, 60000);
  };

  const fetchVersions = async () => {
    setLoading(true);
    const token = localStorage.getItem("token");
    let backendVersions = [];
    try {
      const res = await fetch(
        `${BASE_URL}/PhotographyQuotation/GetQuotationVersions?quotationId=${quotation.id}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const data = await res.json();
      const sc = data.statusCode ?? data.StatusCode;
      if (sc === 200 || sc === "SUCCESS") {
        const result = data?.result ?? data?.Result ?? [];
        backendVersions = Array.isArray(result)
          ? result.map((version) => ({
              ...version,
              source: "backend",
              snapshot: normalizeSnapshot(
                version.snapshot || version.Snapshot || version,
              ),
            }))
          : [];
      } else {
        toast.error(data.message || "Failed to load versions");
      }
    } catch (e) {
      toast.error(e.message || "Failed to load versions");
    } finally {
      let localVersions = [];
      try {
        const stored = JSON.parse(
          localStorage.getItem(`quotation_versions_${quotation.id}`) || "[]",
        );
        localVersions = (Array.isArray(stored) ? stored : []).map(
          (version) => ({
            ...version,
            source: "local",
            snapshot: normalizeSnapshot(version.snapshot),
          }),
        );
      } catch (storageError) {
        toast.error("Unable to read local quotation versions");
      }
      const mergedVersions = sortVersions([
        ...backendVersions,
        ...localVersions,
      ]);
      setVersions(mergedVersions);
      setSelected(mergedVersions[0] || null);
      setLoading(false);
    }
  };

  const handleOpen = () => {
    setSelected(null);
    setOpen(true);
    fetchVersions();
  };
  const handleClose = () => setOpen(false);

  const selectedIndex = selected
    ? versions.findIndex((v) => versionKey(v) === versionKey(selected))
    : -1;
  const isLatestSelected = selectedIndex === 0;

  const handleListKeyDown = (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const next = selectedIndex + (event.key === "ArrowDown" ? 1 : -1);
    if (next >= 0 && next < versions.length) setSelected(versions[next]);
  };

  const snap = selected?.snapshot;

  const versionList = (
    <Box
      component="nav"
      aria-label="Quotation versions"
      onKeyDown={handleListKeyDown}
      sx={{
        width: { xs: "100%", md: 300 },
        flexShrink: 0,
        borderRight: { md: "1px solid" },
        borderBottom: { xs: "1px solid", md: "none" },
        borderColor: "divider",
        overflowY: "auto",
        maxHeight: { xs: 220, md: "none" },
        p: 1.5,
        bgcolor: "background.paper",
      }}
    >
      <Typography
        sx={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.6px",
          textTransform: "uppercase",
          color: "text.secondary",
          px: 0.5,
          mb: 1,
        }}
      >
        {loading ? "Versions" : `${versions.length} version${versions.length === 1 ? "" : "s"}`}
      </Typography>

      {loading ? (
        <Stack spacing={1}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rounded" height={92} />
          ))}
        </Stack>
      ) : versions.length === 0 ? (
        <Typography color="text.secondary" fontSize={13} px={0.5} py={2}>
          No versions recorded yet.
        </Typography>
      ) : (
        <Stack spacing={1}>
          {versions.map((v, index) => (
            <VersionListItem
              key={versionKey(v)}
              version={v}
              previous={versions[index + 1]}
              isLatest={index === 0}
              isSelected={selected != null && versionKey(selected) === versionKey(v)}
              onSelect={() => setSelected(v)}
            />
          ))}
        </Stack>
      )}
    </Box>
  );

  return (
    <>
      {showView && (
        <Tooltip title="View quotation" placement="top">
          <IconButton size="small" onClick={handleOpen} aria-label="view quotation">
            <VisibilityIcon color="primary" fontSize="inherit" />
          </IconButton>
        </Tooltip>
      )}
      <Tooltip title="Version History" placement="top">
        <IconButton size="small" onClick={handleOpen} aria-label="version history">
          <HistoryIcon color="action" fontSize="inherit" />
        </IconButton>
      </Tooltip>

      <Dialog
        open={open}
        onClose={handleClose}
        fullScreen={isSmall}
        fullWidth
        maxWidth="lg"
        aria-labelledby="quotation-versions-title"
        PaperProps={{
          sx: {
            height: { md: "90vh" },
            borderRadius: { md: 2 },
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          },
        }}
      >
        {/* Header */}
        <Stack
          direction="row"
          alignItems="center"
          spacing={1.5}
          sx={{ px: { xs: 2, md: 3 }, py: 1.75, borderBottom: "1px solid", borderColor: "divider" }}
        >
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              bgcolor: "action.hover",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <HistoryIcon fontSize="small" color="action" />
          </Box>
          <Box flexGrow={1} minWidth={0}>
            <Typography id="quotation-versions-title" sx={{ fontWeight: 600, fontSize: 16 }} noWrap>
              Version history
            </Typography>
            <Typography sx={{ fontSize: 12.5, color: "text.secondary" }} noWrap>
              Quotation {quotation.quotationNo}
              {quotation.customerName ? ` · ${quotation.customerName}` : ""}
            </Typography>
          </Box>
          {canPrint && snap && (
            <Tooltip
              title={isLatestSelected ? "" : "Only the latest version can be printed"}
              placement="bottom"
            >
              <span>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<PrintIcon />}
                  onClick={handlePrint}
                  disabled={!isLatestSelected}
                  sx={{ textTransform: "none", boxShadow: "none" }}
                >
                  {isSmall ? "Print" : "Print quotation"}
                </Button>
              </span>
            </Tooltip>
          )}
          <Tooltip title="Close">
            <IconButton onClick={handleClose} aria-label="close" size="small">
              <CloseIcon />
            </IconButton>
          </Tooltip>
        </Stack>

        {/* Body */}
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
          }}
        >
          {versionList}

          <Box
            ref={previewScrollRef}
            sx={{
              flex: 1,
              minWidth: 0,
              overflowY: "auto",
              bgcolor: (t) => (t.palette.mode === "dark" ? "background.default" : "#f4f5f7"),
              p: { xs: 1.5, md: 3 },
            }}
          >
            {loading ? (
              <Box display="flex" justifyContent="center" alignItems="center" height="100%">
                <CircularProgress size={28} />
              </Box>
            ) : !snap ? (
              <Box display="flex" justifyContent="center" alignItems="center" height="100%">
                <Typography color="text.secondary" fontSize={13}>
                  Select a version to preview it.
                </Typography>
              </Box>
            ) : (
              <Box sx={{ maxWidth: 860, mx: "auto" }}>
                <Stack
                  direction="row"
                  alignItems="center"
                  flexWrap="wrap"
                  gap={1}
                  mb={1.5}
                >
                  <Typography sx={{ fontWeight: 600, fontSize: 14 }}>
                    Version {selected.versionNo}
                  </Typography>
                  <Chip
                    size="small"
                    label={selected.statusName || "-"}
                    color={statusColor(selected.statusName)}
                    sx={{ height: 20, fontSize: 11 }}
                  />
                  <Typography sx={{ fontSize: 12.5, color: "text.secondary" }}>
                    {selected.note || "Updated"}
                    {versionDate(selected) ? ` · ${formatDateWithTime(versionDate(selected))}` : ""}
                    {selected.createdByName ? ` · by ${selected.createdByName}` : ""}
                  </Typography>
                </Stack>

                {!isLatestSelected && (
                  <Alert severity="info" sx={{ mb: 1.5, py: 0.25, fontSize: 12.5 }}>
                    You are viewing an older version. The latest is v{versions[0]?.versionNo}.
                  </Alert>
                )}

                <Box
                  sx={{
                    bgcolor: "#fff",
                    borderRadius: 1,
                    boxShadow: "0 1px 3px rgba(16,24,40,0.08), 0 1px 2px rgba(16,24,40,0.04)",
                    overflowX: "auto",
                  }}
                >
                  {/* Printable content: plain HTML + inline styles so it survives
                      innerHTML being copied into the print iframe unchanged */}
                  <div
                    ref={printRef}
                    style={{
                      fontFamily: "'Helvetica Neue', Arial, sans-serif",
                      color: "#1a1a1a",
                      fontSize: 13,
                      background: "#fff",
                      padding: 32,
                      minWidth: 600,
                    }}
                  >
                    <div
                      style={{
                        paddingBottom: 18,
                        marginBottom: 24,
                        borderBottom: "1px solid #cfcfcf",
                      }}
                    >
                      <img
                        src={company.logoUrl || DEFAULT_RESERVATION_COMPANY.logoUrl}
                        alt="Company Logo"
                        style={{ width: 120, height: "auto", objectFit: "contain" }}
                      />
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 40,
                        paddingBottom: 24,
                        marginBottom: 24,
                        borderBottom: "1px solid #e5e5e5",
                        flexWrap: "wrap",
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 220 }}>
                        <div style={docLabel}>From</div>
                        <p style={docText}>{company.name || DEFAULT_RESERVATION_COMPANY.name}</p>
                        {company.contactNumber ? <p style={docText}>Phone: {company.contactNumber}</p> : null}
                        {company.email ? <p style={docText}>Email: {company.email}</p> : null}
                        {company.contactPerson ? <p style={docText}>Contact: {company.contactPerson}</p> : null}
                        {company.description ? <p style={docText}>{company.description}</p> : null}

                        <p style={{ fontSize: 13.5, fontWeight: 700, margin: "12px 0 2px 0" }}>
                          {snap.eventTypeName || "-"}
                        </p>
                        <p style={docMuted}>
                          {snap.eventTime}
                          {snap.eventTime ? " | " : ""}
                          {formatDate(snap.eventDate)}
                        </p>
                        {snap.venue && <p style={docMuted}>{snap.venue}</p>}
                        {snap.noOfGuests ? <p style={docMuted}>Guests: {snap.noOfGuests}</p> : null}
                      </div>

                      <div style={{ flex: 1, minWidth: 220, textAlign: "right" }}>
                        <div style={docLabel}>Quotation For</div>
                        <p style={{ ...docText, fontWeight: 700 }}>{snap.customerName || "-"}</p>
                        {snap.customerMobileNo && <p style={docText}>Phone: {snap.customerMobileNo}</p>}

                        <div style={{ marginTop: 12 }}>
                          <p style={docText}>
                            <span style={{ color: "#8a8a8a" }}>Quotation No: </span>
                            <strong>{quotation.quotationNo}</strong>
                          </p>
                          <p style={docText}>
                            <span style={{ color: "#8a8a8a" }}>Version: </span>
                            <strong>{selected.versionNo}</strong>
                          </p>
                          <p style={docText}>
                            <span style={{ color: "#8a8a8a" }}>Issue Date: </span>
                            <strong>{formatDate(versionDate(selected))}</strong>
                          </p>
                          <p style={docText}>
                            <span style={{ color: "#8a8a8a" }}>Status: </span>
                            <strong>{selected.statusName}</strong>
                          </p>
                        </div>
                      </div>
                    </div>

                    <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 20 }}>
                      <thead>
                        <tr>
                          <th style={{ ...th(), width: "22%" }}>Package Name</th>
                          <th style={th()}>Description</th>
                          <th style={th("right")}>Unit Price</th>
                          <th style={th("center")}>Qty</th>
                          <th style={th("right")}>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(snap.lines || []).map((l, idx) => {
                          const included = (l.items || []).filter((i) => i.isIncluded !== false);
                          return (
                            <tr key={`line-${idx}`}>
                              <td style={{ ...td(), fontWeight: 700 }}>{l.packageName}</td>
                              <td style={td()}>
                                {included.length > 0 && (
                                  <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
                                    {included.map((item, iIdx) => (
                                      <li
                                        key={iIdx}
                                        style={{
                                          fontSize: 11.5,
                                          color: "#444",
                                          lineHeight: 1.45,
                                          paddingLeft: 12,
                                          textIndent: -12,
                                          marginBottom: 2,
                                        }}
                                      >
                                        •&nbsp;&nbsp;{item.lineText}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </td>
                              <td style={td("right")}>{formatCurrency(l.unitPrice)}</td>
                              <td style={td("center")}>{l.qty}</td>
                              <td style={td("right")}>{formatCurrency(l.lineTotal)}</td>
                            </tr>
                          );
                        })}
                        {(snap.quotationItems || []).map((item, idx) => (
                          <tr key={`item-${idx}`}>
                            <td style={{ ...td(), fontWeight: 700 }}>{item.itemName}</td>
                            <td style={{ ...td(), color: "#666", fontSize: 11.5 }}>Item</td>
                            <td style={td("right")}>{formatCurrency(item.unitPrice)}</td>
                            <td style={td("center")}>{item.qty}</td>
                            <td style={td("right")}>{formatCurrency(item.lineTotal)}</td>
                          </tr>
                        ))}
                        {(snap.addOns || []).map((a, idx) => (
                          <tr key={`addon-${idx}`}>
                            <td style={{ ...td(), fontWeight: 700 }}>{a.name}</td>
                            <td style={{ ...td(), color: "#666", fontSize: 11.5 }}>Add-on</td>
                            <td style={td("right")}>{formatCurrency(a.price)}</td>
                            <td style={td("center")}>{a.qty}</td>
                            <td style={td("right")}>{formatCurrency(a.lineTotal)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div style={{ marginLeft: "auto", width: 300, maxWidth: "100%" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <tbody>
                          <tr>
                            <td style={totalCell()}>Subtotal</td>
                            <td style={totalCell("right")}>{formatCurrency(snap.subTotal)}</td>
                          </tr>
                          {snap.discountAmount > 0 && (
                            <tr>
                              <td style={totalCell()}>Discount</td>
                              <td style={totalCell("right")}>-{formatCurrency(snap.discountAmount)}</td>
                            </tr>
                          )}
                          {snap.transportationCost > 0 && (
                            <tr>
                              <td style={totalCell()}>Transportation</td>
                              <td style={totalCell("right")}>{formatCurrency(snap.transportationCost)}</td>
                            </tr>
                          )}
                          <tr>
                            <td style={grandTotalCell()}>Total (LKR)</td>
                            <td style={grandTotalCell("right")}>{formatCurrency(snap.netTotal)}</td>
                          </tr>
                        </tbody>
                      </table>

                      {snap.remark && (
                        <div
                          style={{
                            marginTop: 20,
                            padding: "10px 12px",
                            border: "1px solid #e5e5e5",
                            fontSize: 12,
                            color: "#444",
                          }}
                        >
                          <strong style={{ color: "#1a1a1a" }}>Note:</strong> {snap.remark}
                        </div>
                      )}
                    </div>

                    <div style={{ marginTop: 40, borderTop: "1px solid #e5e5e5" }} />
                  </div>
                </Box>
              </Box>
            )}
          </Box>
        </Box>
      </Dialog>
    </>
  );
}
