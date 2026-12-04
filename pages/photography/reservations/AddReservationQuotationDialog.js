import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";
import useApi from "@/components/utils/useApi";
import { getEventTimeSelectOptions, normalizeEventTime } from "@/components/Photography/eventTimeOptions";
import { formatCurrency } from "@/components/utils/formatHelper";
import ReservationPackagesEditor from "@/pages/photography/shared/ReservationPackagesEditor";
import QuotationItemsEditor, {
  emptyQuotationItem,
} from "@/pages/photography/quotations/QuotationItemsEditor";
import {
  isPackageConfirmationLocked,
  normalizePackageLine,
} from "@/utils/photography/reservationPackageUtils";

const labelSx = { fontSize: 12, fontWeight: 500, mb: 0.5 };

function pickValue(obj, ...keys) {
  for (const key of keys) {
    if (obj?.[key] != null && obj[key] !== "") return obj[key];
  }
  return undefined;
}

function toDateInput(value) {
  if (!value) return "";
  const raw = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function mainEventFromReservation(reservation) {
  const events = reservation?.events || reservation?.Events || [];
  if (!events.length) return null;
  return events.find((e) => e.isMainEvent || e.IsMainEvent) || events[0];
}

function isRejectedStatus(status) {
  const key = String(status || "")
    .toLowerCase()
    .replace(/[\s_-]/g, "");
  return key.includes("reject") || key === "4";
}

/**
 * Create or edit the single quotation for a reservation.
 * Existing approved packages stay locked; new packages save as Pending on the same record.
 */
export default function AddReservationQuotationDialog({
  open,
  onClose,
  reservationId,
  companyId,
  companyName,
  onCreated,
}) {
  const { data: eventTypesRaw } = useApi("/PhotographyEventType/GetActiveEventTypes");
  const eventTypes = Array.isArray(eventTypesRaw) ? eventTypesRaw : [];

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [catalogPackages, setCatalogPackages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [lines, setLines] = useState([]);
  const [quotationItems, setQuotationItems] = useState([]);
  const [quotationId, setQuotationId] = useState(null);
  const [quotationNo, setQuotationNo] = useState("");
  const [removeIndex, setRemoveIndex] = useState(null);
  const [invalidItemIndexes, setInvalidItemIndexes] = useState([]);
  const [form, setForm] = useState({
    customerName: "",
    customerMobileNo: "",
    eventType: "",
    eventDate: "",
    eventTime: "",
    venue: "",
    noOfGuests: "",
  });

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const isEditMode = Boolean(quotationId);
  const lockedPackageIds = useMemo(
    () =>
      lines
        .filter((l) => !l.isDraft && isPackageConfirmationLocked(l))
        .map((l) => Number(l.packageId))
        .filter(Boolean),
    [lines]
  );

  useEffect(() => {
    if (!open) return;
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };

    fetch(`${BASE_URL}/PhotographyPackage/GetActivePackages`, { headers })
      .then((res) => res.json())
      .then((data) => setCatalogPackages(data?.result || []))
      .catch(() => setCatalogPackages([]));

    fetch(`${BASE_URL}/PhotographyPackageCategory/GetActiveCategories`, { headers })
      .then((res) => res.json())
      .then((data) => setCategories(data?.result || []))
      .catch(() => setCategories([]));
  }, [open]);

  useEffect(() => {
    if (!open || !reservationId) return;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setQuotationId(null);
      setQuotationNo("");
      setLines([]);
      setQuotationItems([]);
      setInvalidItemIndexes([]);
      try {
        const token = localStorage.getItem("token");
        const headers = { Authorization: `Bearer ${token}` };

        const [resRes, quoteRes, pkgRes] = await Promise.all([
          fetch(`${BASE_URL}/PhotographyReservation/GetReservationById?id=${reservationId}`, {
            headers,
          }),
          fetch(`${BASE_URL}/PhotographyQuotation/GetQuotationsByReservation/${reservationId}`, {
            headers,
          }),
          fetch(`${BASE_URL}/PhotographyReservation/GetPackagesByReservation/${reservationId}`, {
            headers,
          }),
        ]);

        const resData = await resRes.json();
        const quoteData = await quoteRes.json();
        const pkgData = await pkgRes.json();
        if (cancelled) return;

        const reservation = resData?.result ?? resData?.Result ?? {};
        const quotes = quoteData?.result ?? quoteData?.Result ?? [];
        const quoteList = Array.isArray(quotes) ? quotes : quotes ? [quotes] : [];
        const existing = quoteList.find((q) => !isRejectedStatus(q.statusName ?? q.StatusName ?? q.status));

        const main = mainEventFromReservation(reservation);
        const eventType =
          pickValue(existing, "eventType", "EventType") ??
          pickValue(main, "eventType", "EventType") ??
          pickValue(reservation, "eventType", "EventType") ??
          "";
        const eventDate = toDateInput(
          pickValue(existing, "eventDate", "EventDate") ??
            pickValue(main, "eventDate", "EventDate") ??
            pickValue(reservation, "eventDate", "EventDate")
        );
        const eventTime = normalizeEventTime(
          pickValue(existing, "eventTime", "EventTime") ??
            pickValue(main, "eventTime", "EventTime") ??
            pickValue(reservation, "eventTime", "EventTime") ??
            ""
        );
        const venue =
          pickValue(existing, "venue", "Venue") ??
          pickValue(main, "location", "Location") ??
          pickValue(reservation, "receptionLocation", "ReceptionLocation") ??
          "";
        const noOfGuests =
          pickValue(existing, "noOfGuests", "NoOfGuests") ??
          pickValue(main, "noOfGuests", "NoOfGuests") ??
          pickValue(reservation, "noOfGuests", "NoOfGuests") ??
          "";

        setForm({
          customerName:
            pickValue(existing, "customerName", "CustomerName") ||
            pickValue(reservation, "coupleNames", "CoupleNames") ||
            "",
          customerMobileNo:
            pickValue(existing, "customerMobileNo", "CustomerMobileNo") ||
            pickValue(reservation, "customerMobileNo", "CustomerMobileNo") ||
            "",
          eventType: eventType === "" || eventType == null ? "" : Number(eventType),
          eventDate,
          eventTime: eventTime || "",
          venue,
          noOfGuests: noOfGuests === "" || noOfGuests == null ? "" : String(noOfGuests),
        });

        if (existing) {
          const qid = existing.id ?? existing.Id;
          setQuotationId(qid || null);
          setQuotationNo(existing.quotationNo ?? existing.QuotationNo ?? "");
          const existingLines = existing.lines || existing.Lines || [];
          if (existingLines.length) {
            setLines(existingLines.map(normalizePackageLine));
          } else {
            const result = pkgData?.result ?? pkgData?.Result ?? {};
            const packages = result.packages || result.Packages || [];
            setLines(Array.isArray(packages) ? packages.map(normalizePackageLine) : []);
          }
          setQuotationItems(
            (existing.quotationItems || existing.QuotationItems || []).map((item) => ({
              id: item.id ?? item.Id ?? null,
              itemId: item.itemId ?? item.ItemId ?? null,
              itemName: item.itemName || item.ItemName || "",
              unitPrice: item.unitPrice ?? item.UnitPrice ?? "",
              qty: item.qty ?? item.Qty ?? 1,
              confirmationStatus: Number(
                item.confirmationStatus ?? item.ConfirmationStatus ?? 1
              ),
              confirmationStatusName:
                item.confirmationStatusName ||
                item.ConfirmationStatusName ||
                "Pending",
            }))
          );
        } else {
          const result = pkgData?.result ?? pkgData?.Result ?? {};
          const packages = result.packages || result.Packages || [];
          setLines(Array.isArray(packages) ? packages.map(normalizePackageLine) : []);
          setQuotationItems([]);
        }
      } catch {
        if (!cancelled) toast.error("Failed to load reservation quotation");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, reservationId]);

  const approvedSubTotal = useMemo(
    () =>
      lines
        .filter((l) => !l.isDraft && isPackageConfirmationLocked(l) && Number(l.confirmationStatus) === 2)
        .reduce((sum, line) => sum + (Number(line.unitPrice) || 0) * (Number(line.qty) || 0), 0),
    [lines]
  );

  const pendingSubTotal = useMemo(
    () =>
      lines
        .filter((l) => {
          if (l.isDraft) return false;
          const status = Number(l.confirmationStatus);
          return status !== 2 && status !== 3;
        })
        .reduce((sum, line) => sum + (Number(line.unitPrice) || 0) * (Number(line.qty) || 0), 0),
    [lines]
  );

  const isItemConfirmedLocal = (item) =>
    Number(item?.confirmationStatus) === 2 ||
    String(item?.confirmationStatusName || "")
      .toLowerCase()
      .replace(/[\s_-]/g, "")
      .includes("confirm");

  const pendingItemsSubTotal = useMemo(
    () =>
      quotationItems
        .filter((item) => !isItemConfirmedLocal(item))
        .reduce(
          (sum, item) => sum + (Number(item.unitPrice) || 0) * (Number(item.qty) || 0),
          0
        ),
    [quotationItems]
  );

  const confirmedItemsSubTotal = useMemo(
    () =>
      quotationItems
        .filter((item) => isItemConfirmedLocal(item))
        .reduce(
          (sum, item) => sum + (Number(item.unitPrice) || 0) * (Number(item.qty) || 0),
          0
        ),
    [quotationItems]
  );

  const buildItemsPayload = () =>
    quotationItems
      .filter((item) => String(item.itemName || "").trim())
      .map((item, idx) => ({
        Id: item.id || null,
        ItemId: item.itemId || null,
        ItemName: String(item.itemName).trim(),
        UnitPrice: Math.max(0, Number(item.unitPrice) || 0),
        Qty: Math.max(1, Number(item.qty) || 1),
        DisplayOrder: idx + 1,
      }));

  const handleClose = () => {
    if (saving) return;
    onClose?.();
  };

  const buildLinesPayload = () => {
    const seen = new Set();
    const payload = [];
    for (const line of lines) {
      if (line?.isDraft) continue;
      const packageId = Number(line.packageId);
      if (!packageId || seen.has(packageId)) continue;
      seen.add(packageId);
      payload.push({
        PackageId: packageId,
        PackageVariantId: line.packageVariantId ? Number(line.packageVariantId) : null,
        PackageName: line.packageName || "",
        UnitPrice: Number(line.unitPrice) || 0,
        Qty: Math.max(1, Number(line.qty) || 1),
        Items: (line.items || []).map((item, idx) => ({
          PackageItemId: item.packageItemId || null,
          LineText: item.lineText || "",
          DisplayOrder: item.displayOrder || idx + 1,
          IsIncluded: item.isIncluded !== false,
        })),
      });
    }
    return payload;
  };

  const validate = () => {
    setInvalidItemIndexes([]);
    if (!companyId) {
      toast.error("Select a company first");
      return false;
    }
    if (!form.customerName.trim()) {
      toast.error("Customer name is required");
      return false;
    }
    if (!form.eventDate) {
      toast.error("Event date is required");
      return false;
    }
    const packageLines = buildLinesPayload();
    const itemLines = buildItemsPayload();
    if (!packageLines.length && !itemLines.length) {
      toast.error("Add at least one package or item");
      return false;
    }

    const badItems = [];
    quotationItems.forEach((item, idx) => {
      const name = String(item.itemName || "").trim();
      if (!name && !item.unitPrice && Number(item.qty) === 1) return;
      const qty = Number(item.qty);
      const price = Number(item.unitPrice);
      if (!name || !(qty >= 1) || Number.isNaN(price) || price < 0) {
        badItems.push(idx);
      }
    });
    if (badItems.length) {
      setInvalidItemIndexes(badItems);
      toast.error(
        "Each item needs a name, quantity of at least 1, and unit price of 0 or more"
      );
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    const token = localStorage.getItem("token");
    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };

    const packageLines = buildLinesPayload();
    const itemLines = buildItemsPayload();
    const basePayload = {
      ReservationId: Number(reservationId),
      EventType: Number(form.eventType) || 1,
      CustomerName: form.customerName.trim(),
      CustomerMobileNo: form.customerMobileNo || null,
      EventDate: form.eventDate,
      EventTime: form.eventTime || null,
      Venue: form.venue || null,
      NoOfGuests: form.noOfGuests === "" ? null : Number(form.noOfGuests),
      TransportationCost: 0,
      DiscountAmount: 0,
      Lines: packageLines,
      QuotationItems: itemLines,
      AddOns: [],
    };

    try {
      let data;
      if (isEditMode) {
        // UpdateQuotation keeps approved packages locked and persists standalone items.
        const res = await fetch(`${BASE_URL}/PhotographyQuotation/UpdateQuotation`, {
          method: "POST",
          headers,
          body: JSON.stringify({ ...basePayload, Id: Number(quotationId) }),
        });
        data = await res.json();
      } else {
        const res = await fetch(`${BASE_URL}/PhotographyQuotation/CreateQuotation`, {
          method: "POST",
          headers,
          body: JSON.stringify(basePayload),
        });
        data = await res.json();
      }

      const ok =
        data.statusCode === 200 ||
        data.StatusCode === 200 ||
        data.statusCode === "SUCCESS" ||
        data.StatusCode === "SUCCESS";
      if (!ok) {
        toast.error(data.message || data.Message || "Failed to save quotation");
        return;
      }

      toast.success(
        data.message ||
          data.Message ||
          (isEditMode
            ? "Quotation saved. New packages are Pending."
            : "Quotation created as Pending")
      );
      onCreated?.();
      onClose?.();
    } catch (err) {
      toast.error(err.message || "Failed to save quotation");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmRemove = () => {
    if (removeIndex == null) return;
    const target = lines[removeIndex];
    if (target && isPackageConfirmationLocked(target)) {
      toast.error("Approved packages cannot be removed");
      setRemoveIndex(null);
      return;
    }
    setLines((prev) => prev.filter((_, i) => i !== removeIndex));
    setRemoveIndex(null);
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="md">
      <DialogTitle>
        {isEditMode
          ? `Edit Quotation${quotationNo ? ` (${quotationNo})` : ""}`
          : "Add Quotation"}
      </DialogTitle>
      <DialogContent dividers>
        {loading ? (
          <Box display="flex" justifyContent="center" py={4}>
            <CircularProgress size={28} />
          </Box>
        ) : (
          <Grid container spacing={1.5}>
            {isEditMode ? (
              <Grid item xs={12}>
                <Typography variant="body2" color="text.secondary">
                  Approved packages and confirmed items are locked. New packages and items save as
                  Pending for the payment handler to approve.
                </Typography>
              </Grid>
            ) : null}
            <Grid item xs={12} md={6}>
              <Typography sx={labelSx}>Company</Typography>
              <TextField
                fullWidth
                size="small"
                value={companyName || ""}
                InputProps={{ readOnly: true }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography sx={labelSx}>Customer Name</Typography>
              <TextField
                fullWidth
                size="small"
                value={form.customerName}
                onChange={(e) => setField("customerName", e.target.value)}
                disabled={isEditMode}
                InputProps={{ readOnly: isEditMode }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography sx={labelSx}>Customer Mobile</Typography>
              <TextField
                fullWidth
                size="small"
                value={form.customerMobileNo}
                onChange={(e) => setField("customerMobileNo", e.target.value)}
                disabled={isEditMode}
                InputProps={{ readOnly: isEditMode }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography sx={labelSx}>Event Type</Typography>
              <TextField
                select
                fullWidth
                size="small"
                value={form.eventType || ""}
                onChange={(e) => setField("eventType", e.target.value)}
                disabled={isEditMode}
              >
                {(eventTypes || []).map((t) => (
                  <MenuItem key={t.id ?? t.Id} value={t.id ?? t.Id}>
                    {t.name ?? t.Name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography sx={labelSx}>Event Date</Typography>
              <TextField
                fullWidth
                type="date"
                size="small"
                value={form.eventDate}
                onChange={(e) => setField("eventDate", e.target.value)}
                InputLabelProps={{ shrink: true }}
                disabled={isEditMode}
                InputProps={{ readOnly: isEditMode }}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography sx={labelSx}>Event Time</Typography>
              <TextField
                select
                fullWidth
                size="small"
                value={form.eventTime || ""}
                onChange={(e) => setField("eventTime", e.target.value)}
                SelectProps={{ displayEmpty: true }}
                disabled={isEditMode}
              >
                <MenuItem value="">
                  <em>Select time</em>
                </MenuItem>
                {getEventTimeSelectOptions(form.eventTime).map((t) => (
                  <MenuItem key={t} value={t}>
                    {t}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography sx={labelSx}>No. of Guests</Typography>
              <TextField
                fullWidth
                type="number"
                size="small"
                value={form.noOfGuests}
                onChange={(e) => setField("noOfGuests", e.target.value)}
                disabled={isEditMode}
                InputProps={{ readOnly: isEditMode }}
              />
            </Grid>
            <Grid item xs={12}>
              <Typography sx={labelSx}>Venue</Typography>
              <TextField
                fullWidth
                size="small"
                value={form.venue}
                onChange={(e) => setField("venue", e.target.value)}
                disabled={isEditMode}
                InputProps={{ readOnly: isEditMode }}
              />
            </Grid>

            <Grid item xs={12}>
              <Divider sx={{ my: 1 }} />
              <ReservationPackagesEditor
                lines={lines}
                setLines={setLines}
                catalogPackages={catalogPackages}
                categories={categories}
                title="Packages"
                compact
                confirmToAdd
                lockedPackageIds={lockedPackageIds}
                removeIndex={removeIndex}
                onRequestRemove={(idx) => {
                  const target = lines[idx];
                  if (target && isPackageConfirmationLocked(target)) {
                    toast.error("Approved packages cannot be removed");
                    return;
                  }
                  setRemoveIndex(idx);
                }}
                onConfirmRemove={handleConfirmRemove}
                onCancelRemove={() => setRemoveIndex(null)}
                removeConfirmMessage="Remove this package from the quotation?"
              />
            </Grid>

            <Grid item xs={12}>
              <Divider sx={{ my: 1 }} />
              <QuotationItemsEditor
                items={quotationItems}
                setItems={setQuotationItems}
                onAdd={() => setQuotationItems((prev) => [...prev, emptyQuotationItem()])}
                invalidIndexes={invalidItemIndexes}
                onValidityChange={(idx, isValid) => {
                  if (isValid) {
                    setInvalidItemIndexes((prev) => prev.filter((i) => i !== idx));
                  }
                }}
              />
            </Grid>

            <Grid item xs={12}>
              <Box display="flex" justifyContent="flex-end" gap={2} flexWrap="wrap">
                <Typography variant="body2" color="text.secondary">
                  Pending: {formatCurrency(pendingSubTotal + pendingItemsSubTotal)}
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  Approved (invoice):{" "}
                  {formatCurrency(approvedSubTotal + confirmedItemsSubTotal)}
                </Typography>
              </Box>
            </Grid>
          </Grid>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={loading || saving || !companyId}
        >
          {saving
            ? "Saving..."
            : isEditMode
              ? "Save Quotation"
              : "Save as Pending"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
