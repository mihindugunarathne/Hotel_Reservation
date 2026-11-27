import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Chip,
  CircularProgress,
  Collapse,
  IconButton,
  Paper,
  Typography,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import BASE_URL from "Base/api";

function pick(obj, ...keys) {
  for (const key of keys) {
    if (obj?.[key] != null && obj[key] !== "") return obj[key];
  }
  return undefined;
}

function isApprovedPackageLine(line) {
  const n = Number(pick(line, "confirmationStatus", "ConfirmationStatus") ?? 0);
  if (n === 2) return true;
  const name = String(pick(line, "confirmationStatusName", "ConfirmationStatusName") || "")
    .replace(/[\s_-]/g, "")
    .toLowerCase();
  return name === "confirmed" || name === "approved";
}

function formatMoney(amount) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    minimumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

function normalizeApprovedPackage(line) {
  const unitPrice = Number(pick(line, "unitPrice", "UnitPrice") ?? 0);
  const qty = Number(pick(line, "qty", "Qty") ?? 1) || 1;
  const lineTotal = Number(pick(line, "lineTotal", "LineTotal") ?? unitPrice * qty);
  const itemsRaw = pick(line, "items", "Items") || [];
  return {
    id: pick(line, "id", "Id") || pick(line, "packageId", "PackageId"),
    packageId: pick(line, "packageId", "PackageId"),
    packageName: pick(line, "packageName", "PackageName") || "Package",
    qty,
    lineTotal,
    items: (Array.isArray(itemsRaw) ? itemsRaw : [])
      .filter((i) => pick(i, "isIncluded", "IsIncluded") !== false)
      .map((i) => pick(i, "lineText", "LineText") || "")
      .filter(Boolean),
  };
}

/**
 * Collapsible display of approved quotation packages for a reservation (post-wedding right panel).
 */
export default function ReservationApprovedPackages({ reservationId }) {
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [packages, setPackages] = useState([]);
  const [openItemsId, setOpenItemsId] = useState(null);

  const fetchApproved = useCallback(async () => {
    if (!reservationId) {
      setPackages([]);
      return;
    }
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${BASE_URL}/PhotographyQuotation/GetQuotationsByReservation/${reservationId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      const raw = data?.result ?? data?.Result ?? [];
      const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
      const approved = [];
      const seen = new Set();
      for (const q of list) {
        const lines = pick(q, "lines", "Lines") || [];
        for (const line of lines) {
          if (!isApprovedPackageLine(line)) continue;
          const pkg = normalizeApprovedPackage(line);
          const key = Number(pkg.packageId) || pkg.id;
          if (key && seen.has(key)) continue;
          if (key) seen.add(key);
          approved.push(pkg);
        }
      }
      setPackages(approved);
    } catch {
      setPackages([]);
    } finally {
      setLoading(false);
    }
  }, [reservationId]);

  useEffect(() => {
    fetchApproved();
  }, [fetchApproved]);

  // Refresh periodically so approvals on the Quotations page appear without reopening the modal.
  useEffect(() => {
    if (!reservationId) return undefined;
    const id = setInterval(fetchApproved, 8000);
    return () => clearInterval(id);
  }, [reservationId, fetchApproved]);

  useEffect(() => {
    if (expanded) fetchApproved();
  }, [expanded, fetchApproved]);

  const countLabel = useMemo(() => packages.length, [packages.length]);

  return (
    <Box
      sx={{
        width: "100%",
        bgcolor: "grey.50",
        borderRadius: 1,
        p: 1,
        mt: 1,
      }}
    >
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        onClick={() => setExpanded((v) => !v)}
        sx={{ cursor: "pointer", mb: 0.5 }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
          Approved Packages ({countLabel})
        </Typography>
        {loading && !expanded ? (
          <CircularProgress size={14} />
        ) : expanded ? (
          <ExpandLessIcon fontSize="small" />
        ) : (
          <ExpandMoreIcon fontSize="small" />
        )}
      </Box>

      <Collapse in={expanded}>
        {loading && packages.length === 0 ? (
          <Box display="flex" justifyContent="center" py={2}>
            <CircularProgress size={18} />
          </Box>
        ) : packages.length === 0 ? (
          <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 2 }}>
            No approved packages yet
          </Typography>
        ) : (
          <Box sx={{ maxHeight: 280, overflowY: "auto" }}>
            {packages.map((pkg) => {
              const itemsOpen = openItemsId === pkg.id;
              return (
                <Paper
                  key={pkg.id}
                  elevation={0}
                  sx={{
                    p: 1.25,
                    mb: 0.75,
                    bgcolor: "white",
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 1,
                  }}
                >
                  <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1}>
                    <Box display="flex" alignItems="flex-start" gap={0.75} minWidth={0}>
                      <Inventory2OutlinedIcon fontSize="small" color="success" sx={{ mt: 0.15 }} />
                      <Box minWidth={0}>
                        <Typography variant="body2" fontWeight={600} noWrap>
                          {pkg.packageName}
                        </Typography>
                        <Chip
                          label="Approved"
                          size="small"
                          color="success"
                          sx={{ height: 20, fontSize: 10, mt: 0.5 }}
                        />
                      </Box>
                    </Box>
                    <Typography variant="body2" fontWeight={700} color="primary.main" flexShrink={0}>
                      {formatMoney(pkg.lineTotal)}
                    </Typography>
                  </Box>

                  {pkg.items.length > 0 && (
                    <Box mt={0.75}>
                      <Box
                        display="flex"
                        alignItems="center"
                        sx={{ cursor: "pointer" }}
                        onClick={() =>
                          setOpenItemsId((cur) => (cur === pkg.id ? null : pkg.id))
                        }
                      >
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
                          {itemsOpen ? "Hide inclusions" : `Inclusions (${pkg.items.length})`}
                        </Typography>
                        <IconButton size="small" sx={{ p: 0.25, ml: 0.25 }}>
                          {itemsOpen ? (
                            <ExpandLessIcon sx={{ fontSize: 16 }} />
                          ) : (
                            <ExpandMoreIcon sx={{ fontSize: 16 }} />
                          )}
                        </IconButton>
                      </Box>
                      <Collapse in={itemsOpen}>
                        <Box component="ul" sx={{ m: 0, pl: 2.25, mt: 0.5 }}>
                          {pkg.items.map((text, idx) => (
                            <Typography
                              key={`${pkg.id}-item-${idx}`}
                              component="li"
                              variant="caption"
                              color="text.secondary"
                              sx={{ mb: 0.15 }}
                            >
                              {text}
                            </Typography>
                          ))}
                        </Box>
                      </Collapse>
                    </Box>
                  )}
                </Paper>
              );
            })}
          </Box>
        )}
      </Collapse>
    </Box>
  );
}
