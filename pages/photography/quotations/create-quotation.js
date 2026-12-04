import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "@/styles/PageTitle.module.css";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  Grid,
  Typography,
  MenuItem,
  TextField,
  Button,
  Box,
  Paper,
  Divider,
  FormControlLabel,
  Checkbox,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Autocomplete,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
} from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import DescriptionIcon from "@mui/icons-material/Description";
import PreviewIcon from "@mui/icons-material/Preview";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import CircularProgress from "@mui/material/CircularProgress";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import BASE_URL from "Base/api";
import { getEventTimeSelectOptions, normalizeEventTime } from "@/components/Photography/eventTimeOptions";
import { formatCurrency } from "@/components/utils/formatHelper";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import useApi from "@/components/utils/useApi";
import ReservationPackagesEditor from "@/pages/photography/shared/ReservationPackagesEditor";
import QuotationItemsEditor, {
  emptyQuotationItem,
} from "@/pages/photography/quotations/QuotationItemsEditor";
import {
  emptyPackageLine,
  normalizePackageLine,
} from "@/utils/photography/reservationPackageUtils";

const CATEGORY_ID = 341;

const CEREMONY_TYPES = [
  { value: "", label: "N/A" },
  { value: 1, label: "Poruwa" },
  { value: 2, label: "Church" },
  { value: 3, label: "Other" },
];

const DEFAULT_FIXED_MESSAGE =
  "Please note: Transportation charges apply for events held outside Colombo. Any discount shown has been specially applied for you as discussed. This quotation is valid for 14 days. To confirm your booking, an advance payment is required.";

const isPendingApprovalStatus = (status) =>
  Number(status) === 6 ||
  String(status || "").replace(/[\s_-]/g, "").toLowerCase() === "pendingapproval";

const isFinalQuotationStatus = (status) =>
  ["approved", "sent", "converted"].includes(
    String(status || "").replace(/[\s_-]/g, "").toLowerCase()
  );

const safeReturnPath = (value) => {
  if (typeof value !== "string" || !value.startsWith("/photography/")) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export default function CreateQuotation() {
  const router = useRouter();
  const editId = router.query.id ? Number(router.query.id) : null;
  const queryReservationId = router.query.reservationId
    ? Number(router.query.reservationId)
    : null;
  const returnToPath =
    safeReturnPath(
      Array.isArray(router.query.returnTo) ? router.query.returnTo[0] : router.query.returnTo
    ) || "/photography/quotations/";

  const { navigate, create, update, approve1, remove } = IsPermissionEnabled(CATEGORY_ID);

  const leaveToReturnPath = () => {
    router.push(returnToPath);
  };

  const { data: eventTypesRaw } = useApi("/PhotographyEventType/GetActiveEventTypes");
  const eventTypes = Array.isArray(eventTypesRaw) ? eventTypesRaw : [];

  const [packages, setPackages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [addOnsMaster, setAddOnsMaster] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [reservationId, setReservationId] = useState(null);
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [savedId, setSavedId] = useState(editId);
  const originalQuotationRef = useRef(null);

  const [form, setForm] = useState({
    eventType: 1,
    customerName: "",
    customerMobileNo: "",
    eventDate: "",
    eventTime: "",
    venue: "",
    noOfGuests: "",
    makeupArtist: "",
    ceremonyType: "",
    ceremonyTypeOther: "",
    isOutOfColombo: false,
    transportationCost: "",
    discountAmount: "",
    fixedMessage: DEFAULT_FIXED_MESSAGE,
    remark: "",
  });
  const [lines, setLines] = useState([]);
  const [quotationItems, setQuotationItems] = useState([]);
  const [addOns, setAddOns] = useState([]);
  const [packageRemoveIndex, setPackageRemoveIndex] = useState(null);
  const [quotationStatus, setQuotationStatus] = useState("");
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectRemark, setRejectRemark] = useState("");
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [invalidPackagePriceIndexes, setInvalidPackagePriceIndexes] = useState([]);
  const [invalidItemIndexes, setInvalidItemIndexes] = useState([]);
  const [invalidAddOnPriceIndexes, setInvalidAddOnPriceIndexes] = useState([]);

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/PhotographyPackage/GetActivePackages`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setPackages(data?.result || []))
      .catch(() => setPackages([]));

    fetch(`${BASE_URL}/PhotographyPackageCategory/GetActiveCategories`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setCategories(data?.result || []))
      .catch(() => setCategories([]));

    fetch(`${BASE_URL}/PhotographyAddOn/GetActiveAddOns`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setAddOnsMaster(data?.result || []))
      .catch(() => setAddOnsMaster([]));

    fetch(`${BASE_URL}/PhotographyReservation/GetAllReservationPaged?SkipCount=0&MaxResultCount=200&Search=null&Filter=${encodeURIComponent("WithoutQuotation:true")}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setReservations(data?.result?.items || []))
      .catch(() => setReservations([]));
  }, []);

  const applyReservationEvent = (r, eventType) => {
    if (!r) return;
    const type = Number(eventType || r.eventType);
    setReservationId(r.id || null);
    setSelectedReservation(r);

    // Find the event in the new events array
    const events = r.events || r.Events || [];
    const selectedEvent = events.find((e) => Number(e.eventType) === type);

    if (selectedEvent) {
      setForm((prev) => ({
        ...prev,
        customerName: r.coupleNames || "",
        customerMobileNo: r.customerMobileNo || "",
        eventType: type || prev.eventType,
        eventDate: selectedEvent.eventDate ? String(selectedEvent.eventDate).split("T")[0] : prev.eventDate,
        eventTime: selectedEvent.eventTime || "",
        venue: selectedEvent.location || r.receptionLocation || "",
        noOfGuests: r.noOfGuests ?? "",
        makeupArtist: r.makeupArtist || "",
        ceremonyType: r.ceremonyType ?? "",
        ceremonyTypeOther: r.ceremonyTypeOther || "",
      }));
    } else {
      // Fallback to legacy fields
      setForm((prev) => ({
        ...prev,
        customerName: r.coupleNames || "",
        customerMobileNo: r.customerMobileNo || "",
        eventType: type || prev.eventType,
        eventDate: r.eventDate ? String(r.eventDate).split("T")[0] : prev.eventDate,
        eventTime: r.eventTime || "",
        venue: r.receptionLocation || "",
        noOfGuests: r.noOfGuests ?? "",
        makeupArtist: r.makeupArtist || "",
        ceremonyType: r.ceremonyType ?? "",
        ceremonyTypeOther: r.ceremonyTypeOther || "",
      }));
    }
  };

  const reservationEvents = (r) => {
    if (!r) return [];
    const quoted = r.quotedEventTypes || r.QuotedEventTypes || [];
    const events = r.events || r.Events || [];

    if (events.length > 0) {
      return events.map((e) => ({
        eventType: e.eventType ?? e.EventType,
        name: e.eventTypeName || e.EventTypeName || "Event",
        quoted: e.hasQuotation || e.HasQuotation || quoted.includes(Number(e.eventType ?? e.EventType)),
        isMain: e.isMainEvent || e.IsMainEvent,
        eventDate: e.eventDate || e.EventDate || "",
        eventTime: e.eventTime || e.EventTime || "",
        eventSession: e.eventSession || e.EventSession || "",
        location: e.location || e.Location || r.receptionLocation || "",
      }));
    }

    return [
      {
        eventType: r.eventType,
        name: r.eventTypeName || "Main event",
        quoted: quoted.includes(Number(r.eventType)),
        isMain: true,
        eventDate: r.eventDate || "",
        eventTime: r.eventTime || "",
        eventSession: "",
        location: r.receptionLocation || "",
      },
    ];
  };

  const applyReservation = (r) => {
    if (!r) return;
    const all = reservationEvents(r);
    // One quotation per reservation: still allow selection; create/save reuses the existing quote.
    const pick = all.find((e) => e.isMain) || all[0];
    applyReservationEvent(r, pick?.eventType);
  };

  const selectReservation = async (r) => {
    if (!r?.id) {
      applyReservation(r);
      return;
    }
    applyReservation(r);
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };
      const res = await fetch(`${BASE_URL}/PhotographyReservation/GetReservationById?id=${r.id}`, {
        headers,
      });
      const data = await res.json();
      const full = data?.result ?? data?.Result;
      if (full) applyReservation(full);

      // Seed quotation package lines from reservation packages (no manual re-select).
      if (!editId) {
        const pkgRes = await fetch(
          `${BASE_URL}/PhotographyReservation/GetPackagesByReservation/${r.id}`,
          { headers }
        );
        const pkgData = await pkgRes.json();
        const result = pkgData?.result ?? pkgData?.Result ?? {};
        const packages = result.packages || result.Packages || [];
        if (Array.isArray(packages) && packages.length > 0) {
          setLines(packages.map(normalizePackageLine));
        }
      }
    } catch {
      /* keep list payload */
    }
  };

  // Prefill from a reservation when opened via "Add Quotation" on a reservation.
  useEffect(() => {
    if (!router.isReady || editId || !queryReservationId) return;
    let cancelled = false;
    (async () => {
      try {
        const token = localStorage.getItem("token");
        const headers = { Authorization: `Bearer ${token}` };
        const quoteRes = await fetch(
          `${BASE_URL}/PhotographyQuotation/GetQuotationsByReservation/${queryReservationId}`,
          { headers }
        );
        const quoteData = await quoteRes.json();
        const existing = (quoteData?.result ?? quoteData?.Result ?? []).find((q) => {
          const status = String(q.statusName ?? q.StatusName ?? q.status ?? "").toLowerCase();
          return !status.includes("reject");
        });
        const existingId = existing?.id ?? existing?.Id;
        if (!cancelled && existingId) {
          const returnTo = encodeURIComponent(returnToPath);
          router.replace(
            `/photography/quotations/create-quotation?id=${existingId}&returnTo=${returnTo}`
          );
          return;
        }

        const res = await fetch(
          `${BASE_URL}/PhotographyReservation/GetReservationById?id=${queryReservationId}`,
          { headers }
        );
        const data = await res.json();
        const full = data?.result ?? data?.Result;
        if (!cancelled && full) {
          await selectReservation({
            ...full,
            id: full.id ?? full.Id ?? queryReservationId,
            coupleNames: full.coupleNames ?? full.CoupleNames,
            customerMobileNo: full.customerMobileNo ?? full.CustomerMobileNo,
            cardNo: full.cardNo ?? full.CardNo,
            eventType: full.eventType ?? full.EventType,
            events: full.events ?? full.Events,
          });
        }
      } catch {
        if (!cancelled) toast.error("Failed to load reservation for quotation");
      }
    })();
    return () => {
      cancelled = true;
    };
    // selectReservation is stable enough for mount bootstrap; avoid re-running on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, editId, queryReservationId]);

  useEffect(() => {
    if (!editId) return;
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/PhotographyQuotation/GetQuotationById?id=${editId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        const q = data?.result;
        if (!q) return;
        const loadedStatus =
          q.statusName ?? q.StatusName ?? q.status ?? q.Status ?? q.quotationStatus ?? "";
        setQuotationStatus(isPendingApprovalStatus(loadedStatus) ? "PendingApproval" : loadedStatus);
        if (["Approved", "Sent", "Converted"].includes(q.statusName) && !approve1) {
          toast.error("This quotation has already been approved and can no longer be edited.");
          setTimeout(() => leaveToReturnPath(), 1200);
          return;
        }
        originalQuotationRef.current = q;
        setSavedId(q.id);
        setReservationId(q.reservationId || null);
        if (q.reservationId) {
          const token2 = localStorage.getItem("token");
          fetch(`${BASE_URL}/PhotographyReservation/GetReservationById?id=${q.reservationId}`, {
            headers: { Authorization: `Bearer ${token2}` },
          })
            .then((res) => res.json())
            .then((resData) => {
              const full = resData?.result ?? resData?.Result;
              if (full) setSelectedReservation(full);
            })
            .catch(() => {});
        }
        setForm({
          eventType: q.eventType || 1,
          customerName: q.customerName || "",
          customerMobileNo: q.customerMobileNo || "",
          eventDate: q.eventDate ? q.eventDate.split("T")[0] : "",
          eventTime: q.eventTime || "",
          venue: q.venue || "",
          noOfGuests: q.noOfGuests ?? "",
          makeupArtist: q.makeupArtist || "",
          ceremonyType: q.ceremonyType ?? "",
          ceremonyTypeOther: q.ceremonyTypeOther || "",
          isOutOfColombo: q.isOutOfColombo || false,
          transportationCost: q.transportationCost ?? "",
          discountAmount: q.discountAmount ?? "",
          fixedMessage: q.fixedMessage || DEFAULT_FIXED_MESSAGE,
          remark: q.remark || "",
        });
        setLines((q.lines || q.Lines || []).map(normalizePackageLine));
        setQuotationItems(
          (q.quotationItems || q.QuotationItems || []).map((item) => ({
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
        setAddOns(
          (q.addOns || []).map((a) => ({
            addOnId: a.addOnId,
            name: a.name,
            price: a.price,
            qty: a.qty,
          }))
        );
      })
      .catch(() => {});
  }, [editId, approve1]);

  const addLine = () => setLines((prev) => [emptyPackageLine(), ...prev]);
  const addQuotationItem = () =>
    setQuotationItems((prev) => [...prev, emptyQuotationItem()]);
  const requestRemovePackageLine = (idx) => setPackageRemoveIndex(idx);
  const cancelRemovePackageLine = () => setPackageRemoveIndex(null);
  const confirmRemovePackageLine = async () => {
    if (packageRemoveIndex == null) return;
    const idx = packageRemoveIndex;
    const line = lines[idx];
    const packageId = Number(line?.packageId);
    const quotationId = savedId || editId;
    setPackageRemoveIndex(null);

    // Saved quotation: delete from quotation + reservation immediately (same membership).
    if (quotationId && packageId) {
      const token = localStorage.getItem("token");
      try {
        const res = await fetch(
          `${BASE_URL}/PhotographyQuotation/DeleteQuotationPackage?quotationId=${quotationId}&packageId=${packageId}`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );
        const text = await res.text();
        let data = null;
        if (text && text.trim()) {
          try {
            data = JSON.parse(text);
          } catch {
            toast.error(
              res.ok
                ? "Invalid response from server"
                : `Failed to remove package (${res.status}). Restart the backend and try again.`
            );
            return;
          }
        } else if (!res.ok) {
          toast.error(
            `Failed to remove package (${res.status}). Restart the backend with the latest DeleteQuotationPackage API.`
          );
          return;
        }
        const sc = data?.statusCode ?? data?.StatusCode;
        if (sc === 200 || sc === "SUCCESS" || (res.ok && !data)) {
          toast.success(data?.message || data?.Message || "Package removed from quotation and reservation");
          const q = data?.result || data?.Result;
          if (q?.lines || q?.Lines) {
            setLines((q.lines || q.Lines || []).map(normalizePackageLine));
            setQuotationStatus(q.statusName ?? q.StatusName ?? q.status ?? quotationStatus);
          } else {
            setLines((prev) => prev.filter((_, i) => i !== idx));
          }
          return;
        }
        toast.error(data?.message || data?.Message || "Failed to remove package");
        return;
      } catch (e) {
        toast.error(e.message || "Failed to remove package");
        return;
      }
    }

    // New unsaved quotation: local remove only.
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const reloadQuotationPackages = async () => {
    if (!savedId && !editId) return;
    const id = savedId || editId;
    const token = localStorage.getItem("token");
    const res = await fetch(`${BASE_URL}/PhotographyQuotation/GetQuotationById?id=${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    const q = data?.result || data?.Result;
    if (!q) return;
    setQuotationStatus(q.statusName ?? q.StatusName ?? q.status ?? "");
    setLines((q.lines || q.Lines || []).map(normalizePackageLine));
  };

  const confirmQuotationPackage = async (packageId) => {
    const id = savedId || editId;
    if (!id || !packageId) return;
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(
        `${BASE_URL}/PhotographyQuotation/ConfirmQuotationPackage?quotationId=${id}&packageId=${packageId}`,
        { method: "POST", headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      const sc = data?.statusCode ?? data?.StatusCode;
      if (sc === 200 || sc === "SUCCESS") {
        toast.success(data?.message || "Package confirmed");
        await reloadQuotationPackages();
      } else {
        toast.error(data?.message || data?.Message || "Failed to confirm package");
      }
    } catch (e) {
      toast.error(e.message || "Failed to confirm package");
    }
  };

  const confirmQuotationItem = async (itemId) => {
    const id = savedId || editId;
    if (!id || !itemId) return;
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(
        `${BASE_URL}/PhotographyQuotation/ConfirmQuotationItem?quotationId=${id}&itemId=${itemId}`,
        { method: "POST", headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      const sc = data?.statusCode ?? data?.StatusCode;
      if (sc === 200 || sc === "SUCCESS") {
        toast.success(data?.message || "Item confirmed");
        const q = data?.result || data?.Result;
        if (q) {
          setQuotationStatus(q.statusName ?? q.StatusName ?? q.status ?? "");
          setQuotationItems(
            (q.quotationItems || q.QuotationItems || []).map((item) => ({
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
          await reloadQuotationPackages();
        }
      } else {
        toast.error(data?.message || data?.Message || "Failed to confirm item");
      }
    } catch (e) {
      toast.error(e.message || "Failed to confirm item");
    }
  };

  const rejectQuotationPackage = async (packageId) => {
    const id = savedId || editId;
    if (!id || !packageId) return;
    const remark = window.prompt("Reject remark (optional):") ?? "";
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(
        `${BASE_URL}/PhotographyQuotation/RejectQuotationPackage?quotationId=${id}&packageId=${packageId}&rejectRemark=${encodeURIComponent(remark)}`,
        { method: "POST", headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      const sc = data?.statusCode ?? data?.StatusCode;
      if (sc === 200 || sc === "SUCCESS") {
        toast.success(data?.message || "Package rejected");
        await reloadQuotationPackages();
      } else {
        toast.error(data?.message || data?.Message || "Failed to reject package");
      }
    } catch (e) {
      toast.error(e.message || "Failed to reject package");
    }
  };

  const addAddOn = () => setAddOns((prev) => [...prev, { addOnId: "", name: "", price: 0, qty: 1 }]);
  const removeAddOn = (idx) => setAddOns((prev) => prev.filter((_, i) => i !== idx));
  const handleAddOnChange = (idx, addOnId) => {
    const a = addOnsMaster.find((x) => x.id === Number(addOnId));
    setAddOns((prev) =>
      prev.map((it, i) =>
        i === idx
          ? { ...it, addOnId: Number(addOnId), name: a ? a.name : "", price: a && a.price != null ? a.price : 0 }
          : it
      )
    );
  };
  const updateAddOnQty = (idx, qty) =>
    setAddOns((prev) => prev.map((it, i) => (i === idx ? { ...it, qty: Math.max(1, Number(qty) || 1) } : it)));
  const updateAddOnPrice = (idx, price) => {
    const nextPrice = price === "" || price == null ? "" : Number(price);
    setAddOns((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, price: nextPrice === "" ? "" : nextPrice } : it))
    );
    if (Number(nextPrice) > 0) {
      setInvalidAddOnPriceIndexes((prev) => prev.filter((i) => i !== idx));
    }
  };

  const subTotal = useMemo(() => {
    const lineTotal = lines.reduce((sum, l) => sum + (Number(l.unitPrice) || 0) * (Number(l.qty) || 0), 0);
    const itemTotal = quotationItems.reduce(
      (sum, item) => sum + (Number(item.unitPrice) || 0) * (Number(item.qty) || 0),
      0
    );
    const addOnTotal = addOns.reduce((sum, a) => sum + (Number(a.price) || 0) * (Number(a.qty) || 0), 0);
    return lineTotal + itemTotal + addOnTotal;
  }, [lines, quotationItems, addOns]);

  const netTotal = useMemo(() => {
    return subTotal - (Number(form.discountAmount) || 0) + (Number(form.transportationCost) || 0);
  }, [subTotal, form.discountAmount, form.transportationCost]);

  const buildPayload = () => ({
    ReservationId: reservationId || null,
    EventType: Number(form.eventType),
    CustomerName: form.customerName.trim(),
    CustomerMobileNo: form.customerMobileNo,
    EventDate: form.eventDate,
    EventTime: form.eventTime,
    Venue: form.venue,
    NoOfGuests: form.noOfGuests === "" ? null : Number(form.noOfGuests),
    MakeupArtist: form.makeupArtist,
    CeremonyType: form.ceremonyType === "" ? null : Number(form.ceremonyType),
    CeremonyTypeOther: form.ceremonyTypeOther,
    IsOutOfColombo: form.isOutOfColombo,
    TransportationCost: Number(form.transportationCost) || 0,
    DiscountAmount: Number(form.discountAmount) || 0,
    FixedMessage: form.fixedMessage,
    Remark: form.remark,
    Lines: lines
      .filter((l) => l.packageId)
      .map((l) => ({
        PackageId: l.packageId,
        PackageVariantId: l.packageVariantId || null,
        PackageName: l.packageName,
        UnitPrice: Number(l.unitPrice) || 0,
        Qty: Number(l.qty) || 1,
        Items: (l.items || []).map((item, idx) => ({
          PackageItemId: item.packageItemId || null,
          LineText: item.lineText,
          DisplayOrder: item.displayOrder || idx + 1,
          IsIncluded: item.isIncluded,
        })),
      })),
    QuotationItems: quotationItems
      .filter((item) => String(item.itemName || "").trim())
      .map((item, idx) => ({
        Id: item.id || null,
        ItemId: item.itemId || null,
        ItemName: String(item.itemName).trim(),
        UnitPrice: Math.max(0, Number(item.unitPrice) || 0),
        Qty: Math.max(1, Number(item.qty) || 1),
        DisplayOrder: idx + 1,
      })),
    AddOns: addOns
      .filter((a) => a.addOnId)
      .map((a) => ({
        AddOnId: a.addOnId,
        Name: a.name,
        Price: Number(a.price) || 0,
        Qty: Number(a.qty) || 1,
      })),
  });

  const validate = () => {
    setInvalidPackagePriceIndexes([]);
    setInvalidItemIndexes([]);
    setInvalidAddOnPriceIndexes([]);

    if (!form.customerName.trim()) {
      toast.error("Customer name is required");
      return false;
    }
    if (!form.eventDate) {
      toast.error("Event date is required");
      return false;
    }

    const packageCount = lines.filter((l) => l.packageId).length;
    const itemCount = quotationItems.filter((item) => String(item.itemName || "").trim()).length;
    if (packageCount === 0 && itemCount === 0) {
      toast.error("Add at least one package or item");
      return false;
    }

    const badPackages = [];
    lines.forEach((l, idx) => {
      if (!l.packageId) return;
      const qty = Number(l.qty) || 0;
      const price = Number(l.unitPrice);
      if (qty > 0 && (!(price > 0) || Number.isNaN(price))) {
        badPackages.push(idx);
      }
    });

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

    const badAddOns = [];
    addOns.forEach((a, idx) => {
      if (!a.addOnId) return;
      const qty = Number(a.qty) || 0;
      const price = Number(a.price);
      if (qty > 0 && (!(price > 0) || Number.isNaN(price))) {
        badAddOns.push(idx);
      }
    });

    if (badPackages.length || badItems.length || badAddOns.length) {
      setInvalidPackagePriceIndexes(badPackages);
      setInvalidItemIndexes(badItems);
      setInvalidAddOnPriceIndexes(badAddOns);
      toast.error(
        badItems.length
          ? "Each item needs a name, quantity of at least 1, and unit price of 0 or more"
          : badAddOns.length && !badPackages.length
            ? "Add-on price is required and cannot be 0 when quantity is greater than 0"
            : badPackages.length && !badAddOns.length
              ? "Package unit price is required and cannot be 0 when quantity is greater than 0"
              : "Price is required and cannot be 0 when quantity is greater than 0"
      );
      return false;
    }

    return true;
  };

  const save = async (thenSubmit = false) => {
    if (!validate()) return;
    const token = localStorage.getItem("token");
    const isEdit = Boolean(savedId);
    const payload = buildPayload();
    if (isEdit) payload.Id = savedId;

    if (isEdit && typeof window !== "undefined") {
      const key = `quotation_versions_${savedId}`;
      try {
        const existing = JSON.parse(localStorage.getItem(key) || "[]");
        const versions = Array.isArray(existing) ? existing : [];
        const previous = originalQuotationRef.current || {
          ...payload,
          id: savedId,
          statusName: quotationStatus || "Draft",
        };
        const nextVersionNo = versions.reduce(
          (max, version) => Math.max(max, Number(version.versionNo) || 0),
          0
        ) + 1;
        const savedAt = new Date().toISOString();
        localStorage.setItem(
          key,
          JSON.stringify([
            ...versions,
            {
              id: `local-${savedId}-${savedAt}`,
              versionNo: nextVersionNo,
              savedAt,
              createdOn: savedAt,
              statusName: previous.statusName || quotationStatus || "Draft",
              note: "Saved before quotation update",
              createdByName: localStorage.getItem("name") || "Local user",
              netTotal: previous.netTotal ?? previous.NetTotal ?? 0,
              source: "local",
              snapshot: previous,
            },
          ])
        );
      } catch (storageError) {
        console.warn("Unable to save local quotation version", storageError);
      }
    }

    const url = isEdit
      ? `${BASE_URL}/PhotographyQuotation/UpdateQuotation`
      : `${BASE_URL}/PhotographyQuotation/CreateQuotation`;

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      const sc = data.statusCode ?? data.StatusCode;
      if (sc === 200 || sc === "SUCCESS") {
        const newId = data?.result?.id ?? savedId;
        setSavedId(newId);
        toast.success(data.message || (isEdit ? "Quotation updated" : "Quotation created"));
        if (thenSubmit && newId) {
          await submitForApproval(newId);
        } else {
          setTimeout(() => leaveToReturnPath(), 800);
        }
      } else {
        toast.error(data.message || "Failed to save quotation");
      }
    } catch (e) {
      toast.error(e.message || "Failed to save quotation");
    }
  };

  const submitForApproval = async (id) => {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${BASE_URL}/PhotographyQuotation/SubmitForApproval?id=${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const sc = data.statusCode ?? data.StatusCode;
      if (sc === 200 || sc === "SUCCESS") {
        toast.success(data.message || "Quotation submitted for approval");
        setTimeout(() => leaveToReturnPath(), 800);
      } else {
        toast.error(data.message || "Failed to submit for approval");
      }
    } catch (e) {
      toast.error(e.message || "Failed to submit for approval");
    }
  };

  const handleApprove = async () => {
    if (!savedId) return;
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${BASE_URL}/PhotographyQuotation/ApproveQuotation?id=${savedId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const sc = data.statusCode ?? data.StatusCode;
      if (sc === 200 || sc === "SUCCESS") {
        toast.success(data.message || "Quotation approved successfully");
        setTimeout(() => leaveToReturnPath(), 800);
      } else {
        toast.error(data.message || "Failed to approve quotation");
      }
    } catch (e) {
      toast.error(e.message || "Failed to approve quotation");
    }
  };

  const handleReject = async () => {
    if (!savedId) return;
    if (!rejectRemark.trim()) {
      toast.error("Please enter a rejection reason");
      return;
    }
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${BASE_URL}/PhotographyQuotation/RejectQuotation?id=${savedId}&rejectRemark=${encodeURIComponent(rejectRemark)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const sc = data.statusCode ?? data.StatusCode;
      if (sc === 200 || sc === "SUCCESS") {
        toast.success(data.message || "Quotation rejected");
        setRejectDialogOpen(false);
        setRejectRemark("");
        setTimeout(() => leaveToReturnPath(), 800);
      } else {
        toast.error(data.message || "Failed to reject quotation");
      }
    } catch (e) {
      toast.error(e.message || "Failed to reject quotation");
    }
  };

  const handlePreview = async () => {
    if (!savedId) {
      toast.error("Please save the quotation first before previewing");
      return;
    }
    setLoadingPreview(true);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${BASE_URL}/PhotographyQuotation/GetQuotationPreview?id=${savedId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const sc = data.statusCode ?? data.StatusCode;
      if (sc === 200 || sc === "SUCCESS") {
        setPreviewData(data.result);
        setPreviewDialogOpen(true);
      } else {
        toast.error(data.message || "Failed to load preview");
      }
    } catch (e) {
      toast.error(e.message || "Failed to load preview");
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSendFromPreview = async () => {
    const token = localStorage.getItem("token");
    try {
      const hostname = typeof window !== "undefined" ? window.location.hostname : "";
      const isLocal = /localhost|127\.0\.0\.1/i.test(hostname);
      const portalBaseUrl = !isLocal && typeof window !== "undefined" ? window.location.origin : "";
      const query = new URLSearchParams({ id: String(savedId) });
      if (portalBaseUrl) query.set("portalBaseUrl", portalBaseUrl);
      const res = await fetch(`${BASE_URL}/PhotographyQuotation/SendQuotation?${query.toString()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const sc = data.statusCode ?? data.StatusCode;
      if (sc === 200 || sc === "SUCCESS") {
        toast.success(data.message || "Quotation sent via WhatsApp");
        setPreviewDialogOpen(false);
        setTimeout(() => leaveToReturnPath(), 800);
      } else {
        toast.error(data.message || "Failed to send quotation");
      }
    } catch (e) {
      toast.error(e.message || "Failed to send quotation");
    }
  };

  if (!navigate) return <AccessDenied />;
  if ((editId && !update) || (!editId && !create)) return <AccessDenied />;

  // Edit quotation (or linked reservation): customer/event details stay read-only; packages stay editable.
  const isEditQuotation = Boolean(editId || savedId);
  const detailsLocked = isEditQuotation || Boolean(selectedReservation);
  const linkedEvents = selectedReservation ? reservationEvents(selectedReservation) : [];

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>{savedId ? "Edit Quotation" : "Create Quotation"}</h1>
        <ul>
          <li>
            <Link href={returnToPath}>
              {returnToPath.includes("post-wedding")
                ? "Post Wedding Reservations"
                : returnToPath.includes("reservations")
                  ? "Client Reservations"
                  : "Quotations"}
            </Link>
          </li>
          <li>{savedId ? "Edit" : "Create"}</li>
        </ul>
      </div>

      <Grid container spacing={2}>
        <Grid item xs={12} lg={8}>
          <Paper sx={{ p: 2 }} className="bg-black">
            <Typography variant="h6" mb={1}>
              Customer & Event Details
            </Typography>
            <Grid container spacing={1.5}>
              <Grid item xs={12} md={6}>
                <Typography sx={labelSx}>Customer Name</Typography>
                <Autocomplete
                  freeSolo={!detailsLocked}
                  disabled={detailsLocked}
                  readOnly={detailsLocked}
                  size="small"
                  options={detailsLocked ? [] : reservations}
                  value={form.customerName}
                  filterOptions={(opts, state) => {
                    const q = (state.inputValue || "").toLowerCase();
                    if (!q) return opts;
                    return opts.filter(
                      (o) =>
                        (o.coupleNames || "").toLowerCase().includes(q) ||
                        (o.customerMobileNo || "").toLowerCase().includes(q) ||
                        (o.cardNo || "").toLowerCase().includes(q)
                    );
                  }}
                  getOptionLabel={(option) =>
                    typeof option === "string" ? option : option.coupleNames || ""
                  }
                  isOptionEqualToValue={(option, value) =>
                    (typeof option === "string" ? option : option.coupleNames) === value
                  }
                  onChange={(event, newValue) => {
                    if (detailsLocked) return;
                    if (newValue && typeof newValue === "object") {
                      selectReservation(newValue);
                    } else {
                      setReservationId(null);
                      setSelectedReservation(null);
                      setField("customerName", newValue || "");
                    }
                  }}
                  onInputChange={(event, newInputValue, reason) => {
                    if (detailsLocked) return;
                    if (reason === "input") {
                      setReservationId(null);
                      setSelectedReservation(null);
                      setField("customerName", newInputValue);
                    }
                  }}
                  renderOption={(props, option) => {
                    const events = option.events || option.Events || [];
                    const eventNames = events.length > 0
                      ? events.map((e) => `${e.eventTypeName || "Event"}${e.isMainEvent ? " ★" : ""}`).join(", ")
                      : option.eventTypeName || "";
                    return (
                      <li {...props} key={option.id}>
                        <Box>
                          <Typography variant="body2">{option.coupleNames}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {option.cardNo}
                            {eventNames ? ` · ${eventNames}` : ""}
                            {option.customerMobileNo ? ` · ${option.customerMobileNo}` : ""}
                          </Typography>
                        </Box>
                      </li>
                    );
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      fullWidth
                      placeholder={detailsLocked ? "" : "Type or select from reservations"}
                      InputProps={{
                        ...params.InputProps,
                        readOnly: detailsLocked,
                      }}
                    />
                  )}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography sx={labelSx}>Mobile / WhatsApp No</Typography>
                <TextField
                  fullWidth
                  size="small"
                  value={form.customerMobileNo}
                  onChange={(e) => setField("customerMobileNo", e.target.value)}
                  placeholder="07XXXXXXXX"
                  disabled={detailsLocked}
                  InputProps={{ readOnly: detailsLocked }}
                />
              </Grid>
              {detailsLocked && (
                <Grid item xs={12}>
                  <Alert severity="info" sx={{ py: 0.5 }}>
                    {selectedReservation
                      ? `Reservation ${selectedReservation.cardNo || selectedReservation.CardNo || ""} is linked. This quotation covers all ${linkedEvents.length} event${linkedEvents.length === 1 ? "" : "s"}. `
                      : ""}
                    Customer and event details are locked. Packages and pricing can still be edited.
                  </Alert>
                  {linkedEvents.length > 0 && (
                    <>
                      <Typography sx={{ ...labelSx, mt: 1.25 }}>
                        Events included ({linkedEvents.length})
                      </Typography>
                      <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" } }}>
                        {linkedEvents.map((ev) => {
                          const dateLabel = ev.eventDate ? String(ev.eventDate).split("T")[0] : "";
                          return (
                            <Paper
                              key={ev.eventType}
                              variant="outlined"
                              sx={{ p: 1.25, borderColor: ev.isMain ? "primary.main" : "divider" }}
                            >
                              <Box display="flex" alignItems="center" gap={0.75} flexWrap="wrap">
                                <Typography variant="body2" fontWeight={700}>
                                  {ev.name}{ev.isMain ? " ★" : ""}
                                </Typography>
                                {ev.isMain && <Chip size="small" color="primary" label="Main" />}
                              </Box>
                              <Typography variant="caption" color="text.secondary" display="block">
                                {[dateLabel, ev.eventTime, ev.eventSession].filter(Boolean).join(" · ")}
                              </Typography>
                              {ev.location && (
                                <Typography variant="caption" color="text.secondary" display="block">
                                  {ev.location}
                                </Typography>
                              )}
                            </Paper>
                          );
                        })}
                      </Box>
                    </>
                  )}
                </Grid>
              )}
              {!detailsLocked && (
              <Grid item xs={12} md={4}>
                <Typography sx={labelSx}>Event Type</Typography>
                <TextField
                  select
                  fullWidth
                  size="small"
                  value={form.eventType}
                  onChange={(e) => setField("eventType", e.target.value)}
                >
                  {eventTypes.map((t) => (
                    <MenuItem key={t.id} value={t.id}>
                      {t.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              )}
              {!detailsLocked && (
              <Grid item xs={12} md={4}>
                <Typography sx={labelSx}>Event Date</Typography>
                <TextField type="date" fullWidth size="small" InputLabelProps={{ shrink: true }} value={form.eventDate} onChange={(e) => setField("eventDate", e.target.value)} />
              </Grid>
              )}
              {!detailsLocked && (
              <Grid item xs={12} md={4}>
                <Typography sx={labelSx}>Event Time</Typography>
                <TextField
                  select
                  fullWidth
                  size="small"
                  value={normalizeEventTime(form.eventTime) || ""}
                  onChange={(e) => setField("eventTime", e.target.value)}
                  SelectProps={{ displayEmpty: true }}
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
              )}
              {!detailsLocked && (
              <Grid item xs={12} md={6}>
                <Typography sx={labelSx}>Venue</Typography>
                <TextField fullWidth size="small" value={form.venue} onChange={(e) => setField("venue", e.target.value)} />
              </Grid>
              )}
              <Grid item xs={6} md={3}>
                <Typography sx={labelSx}>No. of Guests</Typography>
                <TextField
                  type="number"
                  fullWidth
                  size="small"
                  value={form.noOfGuests}
                  onChange={(e) => setField("noOfGuests", e.target.value)}
                  disabled={detailsLocked}
                  InputProps={{ readOnly: detailsLocked }}
                />
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography sx={labelSx}>Makeup Artist</Typography>
                <TextField
                  fullWidth
                  size="small"
                  value={form.makeupArtist}
                  onChange={(e) => setField("makeupArtist", e.target.value)}
                  disabled={detailsLocked}
                  InputProps={{ readOnly: detailsLocked }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography sx={labelSx}>Ceremony Type</Typography>
                <TextField
                  select
                  fullWidth
                  size="small"
                  value={form.ceremonyType}
                  onChange={(e) => setField("ceremonyType", e.target.value)}
                  disabled={detailsLocked}
                  InputProps={{ readOnly: detailsLocked }}
                >
                  {CEREMONY_TYPES.map((t) => (
                    <MenuItem key={String(t.value)} value={t.value}>{t.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              {String(form.ceremonyType) === "3" && (
                <Grid item xs={12} md={6}>
                  <Typography sx={labelSx}>Ceremony (Other)</Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={form.ceremonyTypeOther}
                    onChange={(e) => setField("ceremonyTypeOther", e.target.value)}
                    disabled={detailsLocked}
                    InputProps={{ readOnly: detailsLocked }}
                  />
                </Grid>
              )}
            </Grid>

            <Divider sx={{ my: 2 }} />

            <ReservationPackagesEditor
              lines={lines}
              setLines={setLines}
              catalogPackages={packages}
              categories={categories}
              locked={isFinalQuotationStatus(quotationStatus)}
              title="Packages"
              onAdd={addLine}
              onRequestRemove={requestRemovePackageLine}
              removeIndex={packageRemoveIndex}
              removeConfirmMessage={
                reservationId
                  ? "This package will also be removed from the linked reservation when you save. Continue?"
                  : "Remove this package from the quotation?"
              }
              onConfirmRemove={confirmRemovePackageLine}
              onCancelRemove={cancelRemovePackageLine}
              canConfirmPackage={!!approve1 && !!(savedId || editId)}
              canRejectPackage={!!remove && !!(savedId || editId)}
              onConfirmPackage={(pkgId) => confirmQuotationPackage(pkgId)}
              onRejectPackage={(pkgId) => rejectQuotationPackage(pkgId)}
              invalidPriceIndexes={invalidPackagePriceIndexes}
              onPriceValidityChange={(idx, isValid) => {
                if (isValid) {
                  setInvalidPackagePriceIndexes((prev) => prev.filter((i) => i !== idx));
                }
              }}
            />

            <Divider sx={{ my: 2 }} />

            <QuotationItemsEditor
              items={quotationItems}
              setItems={setQuotationItems}
              disabled={isFinalQuotationStatus(quotationStatus)}
              onAdd={addQuotationItem}
              invalidIndexes={invalidItemIndexes}
              onValidityChange={(idx, isValid) => {
                if (isValid) {
                  setInvalidItemIndexes((prev) => prev.filter((i) => i !== idx));
                }
              }}
              canConfirmItem={!!approve1 && !!(savedId || editId)}
              onConfirmItem={confirmQuotationItem}
            />

            <Divider sx={{ my: 2 }} />

            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="h6">Add-ons</Typography>
              <Button size="small" startIcon={<AddCircleOutlineIcon />} onClick={addAddOn}>Add Add-on</Button>
            </Box>

            {addOns.length === 0 ? (
              <Typography color="text.secondary" sx={{ mt: 1 }}>No add-ons</Typography>
            ) : (
              <>
                {/* MOBILE: card layout (xs–sm) */}
                <Box sx={{ display: { xs: "block", md: "none" }, mt: 1 }}>
                  {addOns.map((a, idx) => (
                    <Paper key={idx} variant="outlined" sx={{ p: 1.5, mb: 1.5 }}>
                      <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                        <Typography variant="subtitle2" color="text.secondary">Add-on {idx + 1}</Typography>
                        <IconButton color="error" size="small" onClick={() => removeAddOn(idx)}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Box>
                      <TextField
                        select
                        fullWidth
                        size="small"
                        label="Add-on"
                        value={a.addOnId || ""}
                        onChange={(e) => handleAddOnChange(idx, e.target.value)}
                      >
                        <MenuItem value="">Select</MenuItem>
                        {addOnsMaster.map((x) => (
                          <MenuItem key={x.id} value={x.id} sx={{ whiteSpace: "normal" }}>{x.name}</MenuItem>
                        ))}
                      </TextField>
                      <Grid container spacing={1} sx={{ mt: 0.5 }}>
                        <Grid item xs={6}>
                          <Typography sx={{ ...labelSx, mb: "2px" }}>Price</Typography>
                          <TextField
                            size="small"
                            fullWidth
                            value={a.price}
                            error={invalidAddOnPriceIndexes.includes(idx)}
                            title={
                              invalidAddOnPriceIndexes.includes(idx)
                                ? "Price required (cannot be 0)"
                                : undefined
                            }
                            onChange={(e) => updateAddOnPrice(idx, e.target.value)}
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <Typography sx={{ ...labelSx, mb: "2px" }}>Qty</Typography>
                          <TextField type="number" size="small" fullWidth value={a.qty} onChange={(e) => updateAddOnQty(idx, e.target.value)} inputProps={{ min: 1 }} />
                        </Grid>
                      </Grid>
                      <Box
                        display="flex"
                        justifyContent="space-between"
                        sx={{ mt: 1.5, pt: 1, borderTop: "1px solid", borderColor: "divider" }}
                      >
                        <Typography variant="body2" fontWeight={600}>Total</Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {formatCurrency((Number(a.price) || 0) * (Number(a.qty) || 0))}
                        </Typography>
                      </Box>
                    </Paper>
                  ))}
                </Box>

                {/* DESKTOP: fixed-layout table (md+) */}
                <Box sx={{ display: { xs: "none", md: "block" } }}>
                  <Table size="small" sx={{ mt: 1, tableLayout: "fixed", width: "100%" }}>
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ width: "40%" }}>Add-on</TableCell>
                        <TableCell sx={{ width: "18%" }}>Price</TableCell>
                        <TableCell sx={{ width: "14%" }}>Qty</TableCell>
                        <TableCell sx={{ width: "18%" }}>Total</TableCell>
                        <TableCell sx={{ width: "10%" }} />
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {addOns.map((a, idx) => (
                        <TableRow key={idx}>
                          <TableCell sx={{ overflow: "hidden" }}>
                            <TextField
                              select
                              fullWidth
                              size="small"
                              value={a.addOnId || ""}
                              onChange={(e) => handleAddOnChange(idx, e.target.value)}
                              sx={{
                                minWidth: 0,
                                "& .MuiSelect-select": {
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  display: "block",
                                },
                              }}
                            >
                              <MenuItem value="">Select</MenuItem>
                              {addOnsMaster.map((x) => (
                                <MenuItem key={x.id} value={x.id}>{x.name}</MenuItem>
                              ))}
                            </TextField>
                          </TableCell>
                          <TableCell sx={{ verticalAlign: "middle" }}>
                            <TextField
                              size="small"
                              fullWidth
                              value={a.price}
                              error={invalidAddOnPriceIndexes.includes(idx)}
                              title={
                                invalidAddOnPriceIndexes.includes(idx)
                                  ? "Price required (cannot be 0)"
                                  : undefined
                              }
                              FormHelperTextProps={{ sx: { display: "none" } }}
                              onChange={(e) => updateAddOnPrice(idx, e.target.value)}
                              sx={{
                                "& .MuiFormHelperText-root": { display: "none" },
                                "& .MuiOutlinedInput-root": { bgcolor: "#fff" },
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ verticalAlign: "middle" }}>
                            <TextField type="number" size="small" fullWidth value={a.qty} onChange={(e) => updateAddOnQty(idx, e.target.value)} inputProps={{ min: 1 }} />
                          </TableCell>
                          <TableCell sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", verticalAlign: "middle" }}>
                            {formatCurrency((Number(a.price) || 0) * (Number(a.qty) || 0))}
                          </TableCell>
                          <TableCell sx={{ verticalAlign: "middle" }}>
                            <IconButton color="error" size="small" onClick={() => removeAddOn(idx)}>
                              <DeleteOutlineIcon fontSize="inherit" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              </>
            )}
          </Paper>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Paper sx={{ p: 2 }} className="bg-black">
            <Typography variant="h6" mb={1}>Pricing</Typography>
            <FormControlLabel
              control={<Checkbox checked={form.isOutOfColombo} onChange={() => setField("isOutOfColombo", !form.isOutOfColombo)} />}
              label="Out of Colombo"
            />
            <Typography sx={labelSx}>Transportation Cost</Typography>
            <TextField fullWidth size="small" value={form.transportationCost} onChange={(e) => setField("transportationCost", e.target.value)} disabled={!form.isOutOfColombo} />
            <Typography sx={{ ...labelSx, mt: 1.5 }}>Discount Amount</Typography>
            <TextField fullWidth size="small" value={form.discountAmount} onChange={(e) => setField("discountAmount", e.target.value)} />

            <Divider sx={{ my: 2 }} />
            <Box display="flex" justifyContent="space-between" mb={0.5}>
              <Typography>Sub Total</Typography>
              <Typography>{formatCurrency(subTotal)}</Typography>
            </Box>
            <Box display="flex" justifyContent="space-between" mb={0.5}>
              <Typography>Discount</Typography>
              <Typography>- {formatCurrency(Number(form.discountAmount) || 0)}</Typography>
            </Box>
            <Box display="flex" justifyContent="space-between" mb={0.5}>
              <Typography>Transportation</Typography>
              <Typography>{formatCurrency(Number(form.transportationCost) || 0)}</Typography>
            </Box>
            <Divider sx={{ my: 1 }} />
            <Box display="flex" justifyContent="space-between">
              <Typography variant="h6">Net Total</Typography>
              <Typography variant="h6">{formatCurrency(netTotal)}</Typography>
            </Box>

            <Divider sx={{ my: 2 }} />
            <Typography sx={labelSx}>Fixed Message</Typography>
            <TextField fullWidth size="small" multiline minRows={4} value={form.fixedMessage} onChange={(e) => setField("fixedMessage", e.target.value)} />
            <Typography sx={{ ...labelSx, mt: 1.5 }}>Internal Remark</Typography>
            <TextField fullWidth size="small" multiline minRows={2} value={form.remark} onChange={(e) => setField("remark", e.target.value)} />

            <Box display="flex" flexDirection="column" gap={1} mt={2}>
              <Button variant="contained" onClick={() => save(false)}>
                {savedId ? "Update Quotation" : "Save as Draft"}
              </Button>
              {!isFinalQuotationStatus(quotationStatus) && (
                <Button variant="contained" color="success" onClick={() => save(true)}>
                  Save & Submit for Approval
                </Button>
              )}
              {savedId && (quotationStatus === "Approved" || quotationStatus === "Sent") && (
                <Button
                  variant="contained"
                  color="info"
                  startIcon={loadingPreview ? <CircularProgress size={18} color="inherit" /> : <PreviewIcon />}
                  onClick={handlePreview}
                  disabled={loadingPreview}
                >
                  Preview & Send WhatsApp
                </Button>
              )}
              <Button variant="outlined" color="error" onClick={leaveToReturnPath}>
                Cancel
              </Button>
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
              A quotation must be approved before it can be sent to the customer.
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onClose={() => setRejectDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Reject Quotation</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Please provide a reason for rejecting this quotation. The creator will be notified.
          </Typography>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            label="Rejection Reason"
            value={rejectRemark}
            onChange={(e) => setRejectRemark(e.target.value)}
            placeholder="Enter the reason for rejection..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleReject}>
            Reject Quotation
          </Button>
        </DialogActions>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={previewDialogOpen} onClose={() => setPreviewDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={1}>
            <PreviewIcon color="primary" />
            Preview Quotation Before Sending
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          {previewData && (
            <>
              <Typography variant="subtitle2" color="primary" gutterBottom>
                Customer Details
              </Typography>
              <Box sx={{ mb: 2, p: 1.5, bgcolor: "action.hover", borderRadius: 1 }}>
                <Typography variant="body2"><strong>Name:</strong> {previewData.quotation?.customerName}</Typography>
                <Typography variant="body2"><strong>Mobile:</strong> {previewData.reservationMobileNo || previewData.quotation?.customerMobileNo}</Typography>
                <Typography variant="body2">
                  <strong>Events:</strong>{" "}
                  {linkedEvents.length > 0
                    ? linkedEvents.map((ev) => ev.name).join(", ")
                    : `${previewData.quotation?.eventTypeName || ""} on ${previewData.quotation?.eventDate?.split("T")[0] || ""}`}
                </Typography>
              </Box>

              <Typography variant="subtitle2" color="primary" gutterBottom>
                WhatsApp Message Preview
              </Typography>
              <Box sx={{ mb: 2, p: 1.5, bgcolor: "#dcf8c6", borderRadius: 1, fontFamily: "monospace", fontSize: "13px", whiteSpace: "pre-wrap" }}>
                {previewData.whatsAppMessage}
              </Box>

              {previewData.hasAgreementDocument && (
                <>
                  <Typography variant="subtitle2" color="primary" gutterBottom>
                    Agreement Document
                  </Typography>
                  <Box sx={{ mb: 2, p: 1.5, bgcolor: "action.hover", borderRadius: 1 }}>
                    <Box display="flex" alignItems="center" gap={1}>
                      <DescriptionIcon color="success" />
                      <Typography variant="body2" sx={{ flex: 1 }}>
                        <strong>{previewData.agreementTemplateName || "Agreement"}</strong> will be sent along with the message
                      </Typography>
                      <Button size="small" onClick={() => window.open(previewData.agreementDocumentUrl, "_blank")}>
                        View Document
                      </Button>
                    </Box>
                  </Box>
                </>
              )}

              {!previewData.hasAgreementDocument && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  No active agreement template configured. <Link href="/photography/document-templates/" style={{ color: "inherit" }}>Configure templates</Link>
                </Alert>
              )}

              <Alert severity="info">
                The message will be sent to <strong>{previewData.reservationMobileNo || "the reservation mobile number"}</strong> via WhatsApp.
              </Alert>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPreviewDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="success"
            startIcon={<WhatsAppIcon />}
            onClick={handleSendFromPreview}
          >
            Send via WhatsApp
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

const labelSx = { fontWeight: "500", fontSize: "13px", mb: "4px" };