import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import HotelOperationsPageHeader from "@/components/hotel-reservation/HotelOperationsPageHeader";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  LinearProgress,
  Menu,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Checkbox,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import { ToastContainer, toast } from "react-toastify";
import BASE_URL from "Base/api";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import {
  BOOKING_ACTION,
  BOOKING_KIND,
  BOOKING_KIND_LABEL,
  BOOKING_STATUS,
  BOOKING_STATUS_LABEL,
  CATEGORY,
  PAYMENT_METHOD,
  PAYMENT_METHOD_LABEL,
  PAYMENT_RECORD_STATUS,
  PAYMENT_RECORD_STATUS_LABEL,
  ROOM_STAY_STATUS,
  ROOM_STAY_STATUS_LABEL,
  SETTLEMENT_STATUS_LABEL,
  OCCUPATION_MODE,
  STAY_PACKAGE_CHARGING_LABEL,
} from "@/utils/hotel-reservation/constants";
import PaySlipUploadField from "@/components/hotel-reservation/PaySlipUploadField";
import { uploadBookingPaySlip, validatePaySlipFile } from "@/utils/hotel-reservation/paySlip";
import { apiOk, clientRef, money, pick } from "@/utils/hotel-reservation/api";
import {
  lineRequiredAccommodationUnitId,
  physicalRoomMatchesLineUnit,
  sortAssignableRooms,
} from "@/utils/hotel-reservation/assignableRooms";
import { formatDateTime, formatOccupation } from "@/utils/hotel-reservation/format";
import CheckInDialog from "./CheckInDialog";
import CheckOutDialog from "./CheckOutDialog";
import GuestStayAccessPanel from "@/components/hotel-reservation/GuestStayAccessPanel";
import { bookingMealSummary, roomMealSummary } from "@/utils/hotel-reservation/mealSummary";
import IncludedMealsPanel from "@/components/hotel-reservation/IncludedMealsPanel";
import { panelSx, sectionCardSx } from "@/utils/hotel-reservation/panelSx";
import {
  POS_BLUE,
  POS_MUTED,
  posOutlinedButtonSx,
  posPanelSx,
  posPrimaryButtonSx,
} from "@/utils/hotel-reservation/posTheme";

function guestInitials(name) {
  if (!name) return "?";
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
}

function InfoSection({ title, children, sx }) {
  return (
    <Paper variant="outlined" sx={{ ...sectionCardSx, ...posPanelSx, ...sx }}>
      <Typography variant="overline" color="text.secondary" fontWeight={600} sx={{ letterSpacing: 0.6, lineHeight: 1.4 }}>
        {title}
      </Typography>
      <Stack spacing={1.25} sx={{ mt: 1 }}>{children}</Stack>
    </Paper>
  );
}

function InfoRow({ label, children }) {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
      <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
        {label}
      </Typography>
      <Box sx={{ textAlign: "right", minWidth: 0 }}>{children}</Box>
    </Stack>
  );
}

function statusColor(status) {
  if (status === BOOKING_STATUS.Confirmed) return "primary";
  if (status === BOOKING_STATUS.CheckedIn) return "success";
  if (status === BOOKING_STATUS.Cancelled) return "error";
  if (status === BOOKING_STATUS.CheckedOut) return "default";
  return "warning";
}

export default function HotelReservationBookingWorkspace() {
  const router = useRouter();
  const id = router.query.id ? Number(router.query.id) : 0;
  const { navigate, update, remove, permissionsLoading } = IsPermissionEnabled(CATEGORY.booking);
  const [tab, setTab] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [physicalRooms, setPhysicalRooms] = useState([]);
  const [assignments, setAssignments] = useState({});
  const [typeChangeFlags, setTypeChangeFlags] = useState({});
  const [savingRooms, setSavingRooms] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [actionOpen, setActionOpen] = useState(null);
  const [actionReason, setActionReason] = useState("");
  const [chargeDesc, setChargeDesc] = useState("");
  const [chargeAmount, setChargeAmount] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState(PAYMENT_METHOD.Cash);
  const [payRef, setPayRef] = useState("");
  const [payRemark, setPayRemark] = useState("");
  const [payPaySlipFile, setPayPaySlipFile] = useState(null);
  const [payAdvance, setPayAdvance] = useState(false);
  const [voidTarget, setVoidTarget] = useState(null);
  const [voidReason, setVoidReason] = useState("");
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkOutOpen, setCheckOutOpen] = useState(false);
  const [payFormOpen, setPayFormOpen] = useState(false);
  const [paySubmitting, setPaySubmitting] = useState(false);
  const [chargeSubmitting, setChargeSubmitting] = useState(false);
  const [moreMenuAnchor, setMoreMenuAnchor] = useState(null);

  const hdr = useMemo(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const load = useCallback(() => {
    if (!id) return;
    setLoading(true);
    fetch(`${BASE_URL}/HotelReservationBooking/GetBookingWorkspace?id=${id}`, { headers: hdr })
      .then((r) => r.json())
      .then((d) => {
        const item = d.result || d.Result;
        setData(item || null);
        if (item?.roomLines || item?.RoomLines) {
          const lines = item.roomLines || item.RoomLines;
          const map = {};
          lines.forEach((l) => {
            map[l.id ?? l.Id] = {
              PhysicalRoomId: l.physicalRoomId ?? l.PhysicalRoomId ?? "",
              RoomTypeId: l.roomTypeId ?? l.RoomTypeId,
            };
          });
          setAssignments(map);
        }
      })
      .finally(() => setLoading(false));
  }, [id, hdr]);

  useEffect(() => {
    if (!router.isReady || !navigate || !id) return;
    load();
  }, [router.isReady, navigate, id, load]);

  useEffect(() => {
    if (!data?.propertyId && !data?.PropertyId) return;
    const propertyId = data.propertyId ?? data.PropertyId;
    fetch(`${BASE_URL}/HotelReservationPhysicalRoom/GetPhysicalRoomsByProperty?propertyId=${propertyId}`, { headers: hdr })
      .then((r) => r.json())
      .then((d) => setPhysicalRooms(d.result || d.Result || []));
  }, [data, hdr]);

  const performAction = (action) => {
    const body = { Id: id, Action: action, Reason: actionReason || null };
    fetch(`${BASE_URL}/HotelReservationBooking/PerformBookingAction`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...hdr },
      body: JSON.stringify(body),
    })
      .then((r) => r.json())
      .then((d) => {
        if (apiOk(d)) {
          toast.success(d.message || d.Message || "Updated");
          setActionOpen(null);
          setActionReason("");
          setData(d.result || d.Result || data);
          load();
        } else toast.error(d.message || d.Message || "Action failed");
      });
  };

  const saveAssignments = () => {
    const slots = Object.entries(assignments).map(([lineId, v]) => ({
      RoomLineId: Number(lineId),
      PhysicalRoomId: v.PhysicalRoomId ? Number(v.PhysicalRoomId) : null,
      RoomTypeId: v.RoomTypeId ? Number(v.RoomTypeId) : null,
      AllowRoomTypeChange: !!typeChangeFlags[lineId],
    }));
    setSavingRooms(true);
    fetch(`${BASE_URL}/HotelReservationBooking/AssignBookingRooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...hdr },
      body: JSON.stringify({ BookingId: id, Slots: slots }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.statusCode === 200 || d.statusCode === "SUCCESS") {
          toast.success(d.message || "Room assignments saved");
          setData(d.result || d.Result);
          load();
        } else toast.error(d.message || "Save failed");
      })
      .finally(() => setSavingRooms(false));
  };

  const addNote = () => {
    if (!noteText.trim()) return;
    fetch(`${BASE_URL}/HotelReservationBooking/AddBookingNote`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...hdr },
      body: JSON.stringify({ BookingId: id, Note: noteText.trim() }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.statusCode === 200 || d.statusCode === "SUCCESS") {
          toast.success("Note added");
          setNoteText("");
          load();
        } else toast.error(d.message || "Failed");
      });
  };

  if (permissionsLoading || loading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress sx={{ color: POS_BLUE }} />
      </Box>
    );
  }

  if (!navigate) return <AccessDenied />;
  if (!data) {
    return (
      <>
        <ToastContainer />
        <Typography color="error">Booking not found</Typography>
      </>
    );
  }

  const status = data.status ?? data.Status;
  const bookingKind = data.bookingKind ?? data.BookingKind;
  const roomLines = data.roomLines || data.RoomLines || [];
  const mealSummary = bookingMealSummary(roomLines, data);
  const priceLines = data.priceLines || data.PriceLines || [];
  const activities = data.activities || data.Activities || [];
  const isRoomStay = Number(bookingKind) === BOOKING_KIND.RoomStay;
  const closed = status === BOOKING_STATUS.Cancelled || status === BOOKING_STATUS.CheckedOut;
  const additionalCharges = data.additionalCharges || data.AdditionalCharges || [];
  const canVoidFinance = remove && !closed;
  const canEditStay =
    update
    && status !== BOOKING_STATUS.CheckedOut
    && status !== BOOKING_STATUS.Cancelled;
  const basis = data.basis ?? data.Basis;
  const units = data.units ?? data.Units;
  const settlement = data.settlementStatus ?? data.SettlementStatus;
  const chargeLinesAll = data.chargeLines || data.ChargeLines || [];
  const additionalIds = new Set(additionalCharges.map((c) => c.id ?? c.Id));
  const systemChargeRows = chargeLinesAll.filter((row) => {
    const src = String(row.source ?? row.Source ?? "").toLowerCase();
    if (src.includes("additional")) return false;
    const cid = row.chargeId ?? row.ChargeId ?? row.id ?? row.Id;
    return !(cid && additionalIds.has(cid));
  });
  const actualCheckIn = roomLines.map((l) => l.checkedInOn ?? l.CheckedInOn).filter(Boolean).sort()[0];
  const actualCheckOut = roomLines.map((l) => l.checkedOutOn ?? l.CheckedOutOn).filter(Boolean).sort().reverse()[0];

  const workspaceAssignable = data?.assignableRooms || data?.AssignableRooms || [];

  const roomsForLine = (line, lineId) => {
    const typeChanged = assignments[lineId]?.RoomTypeId;
    const effectiveType = Number(typeChanged || (line.roomTypeId ?? line.RoomTypeId));
    const requiredUnitId = lineRequiredAccommodationUnitId(line, data);
    const takenElsewhere = new Set(
      Object.entries(assignments)
        .filter(([id]) => String(id) !== String(lineId))
        .map(([, v]) => v?.PhysicalRoomId)
        .filter(Boolean)
        .map(String),
    );

    if (workspaceAssignable.length > 0) {
      return sortAssignableRooms(
        workspaceAssignable.filter((r) => {
          const pid = String(pick(r, "physicalRoomId", "PhysicalRoomId"));
          if (Number(pick(r, "roomTypeId", "RoomTypeId")) !== effectiveType) return false;
          if (!physicalRoomMatchesLineUnit(requiredUnitId, pick(r, "accommodationUnitId", "AccommodationUnitId"))) return false;
          return !takenElsewhere.has(pid);
        }),
      ).map((r) => ({
        id: pick(r, "physicalRoomId", "PhysicalRoomId"),
        roomNumber: pick(r, "roomNumber", "RoomNumber"),
        isAvailable: pick(r, "isAvailable", "IsAvailable"),
        isReady: pick(r, "isReady", "IsReady"),
      }));
    }

    return physicalRooms.filter(
      (r) => (r.roomTypeId ?? r.RoomTypeId) === effectiveType
        && (r.isActive ?? r.IsActive) !== false
        && physicalRoomMatchesLineUnit(requiredUnitId, r.accommodationUnitId ?? r.AccommodationUnitId)
        && !takenElsewhere.has(String(r.id ?? r.Id)),
    );
  };

  const balanceDue = Number(data.balanceDue ?? data.BalanceDue ?? 0);
  const chargesTotal = Number(data.chargesTotal ?? data.ChargesTotal ?? 0);
  const amountPaid = Number(data.amountPaid ?? data.AmountPaid ?? 0);
  const paidPct = chargesTotal > 0 ? Math.min(100, (amountPaid / chargesTotal) * 100) : 0;
  const guestName = data.guestName || data.GuestName || "Guest";
  const bookingNo = data.bookingNo || data.BookingNo;
  const guestProfileId = data.guestProfileId ?? data.GuestProfileId;
  const pendingRooms = roomLines.filter((l) => (l.stayStatus ?? l.StayStatus) === ROOM_STAY_STATUS.Pending);
  const canCheckIn =
    status === BOOKING_STATUS.Confirmed
    || (status === BOOKING_STATUS.CheckedIn && pendingRooms.length > 0);
  const canCheckOut = status === BOOKING_STATUS.CheckedIn;
  const availableActions = [];
  if (status === BOOKING_STATUS.Draft) availableActions.push({ key: "confirm", label: "Confirm booking", action: BOOKING_ACTION.Confirm });
  if (canCheckIn) availableActions.push({ key: "checkin", label: pendingRooms.length > 1 ? "Check in rooms" : "Check in", dialog: "checkin" });
  if (canCheckOut) availableActions.push({ key: "checkout", label: "Check out", dialog: "checkout" });
  const primaryActions = availableActions.filter((a) => a.dialog || a.action === BOOKING_ACTION.Confirm);
  const canCancelBooking = update && !closed;

  const roomLineStay = (roomLineId, action) => {
    fetch(`${BASE_URL}/HotelReservationBooking/PerformRoomLineStay`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...hdr },
      body: JSON.stringify({ BookingId: id, RoomLineId: roomLineId, Action: action }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.statusCode === 200 || d.statusCode === "SUCCESS") {
          toast.success(d.message || "Updated");
          setData(d.result || d.Result || data);
          load();
        } else toast.error(d.message || "Failed");
      });
  };

  const addCharge = () => {
    if (chargeSubmitting || !chargeDesc.trim() || !Number(chargeAmount)) return;
    setChargeSubmitting(true);
    fetch(`${BASE_URL}/HotelReservationBooking/AddBookingCharge`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...hdr },
      body: JSON.stringify({ BookingId: id, Description: chargeDesc.trim(), Amount: Number(chargeAmount) }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (apiOk(d)) {
          toast.success("Charge added");
          setChargeDesc("");
          setChargeAmount("");
          setData(d.result || d.Result);
          load();
        } else toast.error(d.message || d.Message || "Failed");
      })
      .finally(() => setChargeSubmitting(false));
  };

  const submitVoid = () => {
    if (!voidTarget?.id || !voidReason.trim()) return;
    const url =
      voidTarget.type === "charge"
        ? `${BASE_URL}/HotelReservationBooking/VoidBookingCharge`
        : `${BASE_URL}/HotelReservationBooking/VoidBookingPayment`;
    const body =
      voidTarget.type === "charge"
        ? { ChargeId: voidTarget.id, Reason: voidReason.trim() }
        : { PaymentId: voidTarget.id, Reason: voidReason.trim() };
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...hdr },
      body: JSON.stringify(body),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.statusCode === 200 || d.statusCode === "SUCCESS") {
          toast.success(d.message || "Voided");
          setVoidTarget(null);
          setVoidReason("");
          load();
        } else toast.error(d.message || "Void failed");
      });
  };

  const recordPayment = async () => {
    if (paySubmitting || !Number(payAmount)) return;
    if (Number(payMethod) === PAYMENT_METHOD.BankTransfer && !payPaySlipFile) {
      toast.error("Pay slip is required for bank transfer");
      return;
    }
    if (payPaySlipFile) {
      const fileError = validatePaySlipFile(payPaySlipFile);
      if (fileError) {
        toast.error(fileError);
        return;
      }
    }
    setPaySubmitting(true);
    try {
      let paySlipUrl = null;
      if (payPaySlipFile) {
        paySlipUrl = await uploadBookingPaySlip(payPaySlipFile, hdr);
        if (!paySlipUrl) return;
      }
      const res = await fetch(`${BASE_URL}/HotelReservationBooking/RecordBookingPayment`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...hdr },
        body: JSON.stringify({
          BookingId: id,
          Amount: Number(payAmount),
          PaymentMethod: Number(payMethod),
          PaymentReference: payRef || null,
          PaySlipUrl: paySlipUrl,
          ClientReference: clientRef(),
          IsAdvance: payAdvance,
          Remark: payRemark || null,
        }),
      });
      const d = await res.json();
      if (apiOk(d)) {
        toast.success(d.message || d.Message || "Payment recorded");
        setPayFormOpen(false);
        setPayPaySlipFile(null);
        setData(d.result || d.Result);
        load();
      } else toast.error(d.message || d.Message || "Failed");
    } finally {
      setPaySubmitting(false);
    }
  };

  return (
    <>
      <ToastContainer />
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
        <IconButton
          component={Link}
          href="/hotel-reservation/bookings/"
          aria-label="Back to bookings"
          sx={{
            bgcolor: "#fff",
            borderRadius: 2,
            border: "1px solid #E2E8F0",
            boxShadow: "0 1px 4px rgba(15,23,42,0.06)",
            width: 48,
            height: 48,
          }}
        >
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="body2" sx={{ color: POS_MUTED, fontWeight: 700 }}>
          Bookings list
        </Typography>
      </Stack>

      <HotelOperationsPageHeader
        title={guestName}
        subtitle={bookingNo}
        actions={canEditStay ? (
          <Button
            component={Link}
            href={`/hotel-reservation/bookings/edit/?id=${id}`}
            variant="outlined"
            sx={posOutlinedButtonSx}
          >
            Edit booking
          </Button>
        ) : null}
      />

      <Paper sx={{ ...panelSx, ...posPanelSx, mb: 2.5 }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", md: "flex-start" }}
          spacing={2}
        >
          <Stack direction="row" spacing={2} alignItems="flex-start" sx={{ flex: 1, minWidth: 0 }}>
            <Avatar sx={{ width: 56, height: 56, fontWeight: 800, bgcolor: POS_BLUE }}>
              {guestInitials(guestName)}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Typography variant="h5" fontWeight={700} sx={{ lineHeight: 1.25 }}>
                  {guestName}
                </Typography>
                <Chip label={bookingNo} size="small" variant="outlined" sx={{ fontFamily: "monospace", fontSize: 12 }} />
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {data.propertyName || data.PropertyName} · {BOOKING_KIND_LABEL[bookingKind] || "Booking"}
              </Typography>
              {data.roomSummary || data.RoomSummary ? (
                <Typography variant="body2" fontWeight={600} sx={{ mt: 1 }}>
                  {data.roomSummary || data.RoomSummary}
                </Typography>
              ) : null}
              <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 1 }} flexWrap="wrap">
                <CalendarTodayOutlinedIcon sx={{ fontSize: 18, color: "text.secondary" }} />
                <Typography variant="body2" fontWeight={500}>
                  {formatOccupation(data.checkIn ?? data.CheckIn, data.checkOut ?? data.CheckOut, {
                    units,
                    basis,
                    occupationMode: data.occupationMode ?? data.OccupationMode,
                  })}
                </Typography>
              </Stack>
              {(data.occupationMode ?? data.OccupationMode) === OCCUPATION_MODE.StayPackage ? (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                  {data.packageNameSnapshot || data.PackageNameSnapshot || "Stay package"}
                  {" · "}
                  {STAY_PACKAGE_CHARGING_LABEL[data.chargingTypeSnapshot ?? data.ChargingTypeSnapshot] || "Package"}
                  {mealSummary.mixed
                    ? " · Mixed meal plans — see rooms"
                    : mealSummary.inclusions
                      ? ` · includes ${mealSummary.inclusions}`
                      : ""}
                </Typography>
              ) : null}
              {(actualCheckIn || actualCheckOut) ? (
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                  {actualCheckIn ? `Checked in ${formatDateTime(actualCheckIn)}` : null}
                  {actualCheckIn && actualCheckOut ? " · " : null}
                  {actualCheckOut ? `Checked out ${formatDateTime(actualCheckOut)}` : null}
                </Typography>
              ) : null}
            </Box>
          </Stack>

          <Stack spacing={1.5} alignItems={{ xs: "stretch", md: "flex-end" }} sx={{ width: { xs: "100%", md: "auto" } }}>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap justifyContent={{ xs: "flex-start", md: "flex-end" }}>
              <Chip label={BOOKING_STATUS_LABEL[status] || status} color={statusColor(status)} size="small" />
              <Chip
                label={SETTLEMENT_STATUS_LABEL[settlement] || "Unpaid"}
                size="small"
                variant="outlined"
                color={balanceDue > 0.01 ? "warning" : "success"}
              />
            </Stack>
            <Paper
              variant="outlined"
              sx={{
                p: 2,
                width: "100%",
                minWidth: { md: 280 },
                maxWidth: { md: 320 },
                borderRadius: 2,
                bgcolor: balanceDue > 0.01 ? "#FFFBF5" : "#F6FDF9",
                borderColor: balanceDue > 0.01 ? "warning.light" : "success.light",
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 0.5 }}>
                <Typography variant="caption" color="text.secondary">Balance due</Typography>
                <Typography variant="h6" fontWeight={700} color={balanceDue > 0.01 ? "warning.dark" : "success.dark"}>
                  {money(balanceDue)}
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={paidPct}
                color={balanceDue > 0.01 ? "warning" : "success"}
                sx={{ height: 6, borderRadius: 1, mb: 1.25 }}
              />
              <InfoRow label="Total">
                <Typography variant="body2" fontWeight={500}>{money(chargesTotal)}</Typography>
              </InfoRow>
              <InfoRow label="Paid">
                <Typography variant="body2" fontWeight={500}>{money(amountPaid)}</Typography>
              </InfoRow>
            </Paper>
          </Stack>
        </Stack>

        <Divider sx={{ my: 2 }} />

        <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center">
          {primaryActions.map((a) => (
            <Button
              key={a.key}
              size="medium"
              variant="contained"
              disabled={a.disabled}
              onClick={() => {
                if (a.dialog === "checkin") {
                  setCheckInOpen(true);
                  return;
                }
                if (a.dialog === "checkout") {
                  setCheckOutOpen(true);
                  return;
                }
                setActionReason("");
                setActionOpen(a);
              }}
              sx={posPrimaryButtonSx}
            >
              {a.label}
            </Button>
          ))}
          {closed ? (
            <Button
              size="medium"
              variant="outlined"
              onClick={() => setTab(1)}
              sx={posOutlinedButtonSx}
            >
              Receipts &amp; charges
            </Button>
          ) : null}
          <IconButton aria-label="More actions" onClick={(e) => setMoreMenuAnchor(e.currentTarget)}>
            <MoreVertIcon />
          </IconButton>
          <Menu anchorEl={moreMenuAnchor} open={Boolean(moreMenuAnchor)} onClose={() => setMoreMenuAnchor(null)}>
            {canCancelBooking ? (
              <MenuItem
                onClick={() => {
                  setMoreMenuAnchor(null);
                  setActionReason("");
                  setActionOpen({ key: "cancel", label: "Cancel booking", action: BOOKING_ACTION.Cancel, danger: true });
                }}
                sx={{ color: "error.main" }}
              >
                Cancel booking
              </MenuItem>
            ) : null}
            <MenuItem onClick={() => { setMoreMenuAnchor(null); setTab(1); }}>Charges & payments</MenuItem>
            <MenuItem onClick={() => { setMoreMenuAnchor(null); setTab(3); }}>Activity log</MenuItem>
          </Menu>
        </Stack>
      </Paper>

      <Paper sx={{ ...panelSx, ...posPanelSx, p: 0, overflow: "hidden" }}>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            px: 1.5,
            borderBottom: 1,
            borderColor: "divider",
            "& .MuiTab-root.Mui-selected": { color: POS_BLUE, fontWeight: 800 },
            "& .MuiTabs-indicator": { bgcolor: POS_BLUE, height: 3, borderRadius: "3px 3px 0 0" },
          }}
        >
          <Tab label="Overview" sx={{ textTransform: "none", fontWeight: 700, minHeight: 48 }} />
          <Tab label="Charges & payments" sx={{ textTransform: "none", fontWeight: 700, minHeight: 48 }} />
          <Tab label="Rooms (advanced)" sx={{ textTransform: "none", fontWeight: 700, minHeight: 48 }} />
          <Tab label="Notes & activity" sx={{ textTransform: "none", fontWeight: 700, minHeight: 48 }} />
        </Tabs>
        <Box sx={{ px: 2.5, py: 2.5 }}>
          {tab === 0 && (
            <Grid container spacing={2.5}>
              <Grid item xs={12} md={6}>
                <InfoSection title="Stay details">
                  <InfoRow label="Reference">
                    <Typography variant="body2" fontWeight={600} sx={{ fontFamily: "monospace" }}>{bookingNo}</Typography>
                  </InfoRow>
                  <InfoRow label="Meal plan">
                    <Typography variant="body2" fontWeight={500}>{mealSummary.name}</Typography>
                  </InfoRow>
                  {!mealSummary.mixed && mealSummary.inclusions ? (
                    <Box sx={{ mt: 0.5 }}>
                      <IncludedMealsPanel snapshot={mealSummary.inclusions} dense title="Included meals" />
                    </Box>
                  ) : null}
                </InfoSection>
              </Grid>
              <Grid item xs={12} md={6}>
                <InfoSection title="Guest contact">
                  <InfoRow label="Phone">
                    <Typography variant="body2">{data.guestPhone || data.GuestPhone || "—"}</Typography>
                  </InfoRow>
                  <InfoRow label="Email">
                    <Typography variant="body2" sx={{ wordBreak: "break-word" }}>{data.guestEmail || data.GuestEmail || "—"}</Typography>
                  </InfoRow>
                  <InfoRow label="Guests">
                    <Typography variant="body2">
                      Adults {data.adults ?? data.Adults ?? "—"} · Children {data.children ?? data.Children ?? "—"}
                    </Typography>
                  </InfoRow>
                  {guestProfileId ? (
                    <Button
                      size="small"
                      component={Link}
                      href={`/hotel-reservation/guests/view/?id=${guestProfileId}`}
                      sx={{ alignSelf: "flex-start", mt: 0.5 }}
                    >
                      Open guest profile
                    </Button>
                  ) : null}
                </InfoSection>
              </Grid>
              {isRoomStay ? (
                <Grid item xs={12}>
                  <InfoSection title="Rooms">
                    <TableContainer>
                      <Table size="small" className="dark-table">
                        <TableHead>
                          <TableRow>
                            <TableCell>Room</TableCell>
                            <TableCell>Type</TableCell>
                            <TableCell>Meal plan</TableCell>
                            <TableCell>Status</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {roomLines.map((line) => {
                            const meal = roomMealSummary(line, data);
                            const stay = line.stayStatus ?? line.StayStatus;
                            const stayLabel = ROOM_STAY_STATUS_LABEL[stay] || "Pending";
                            return (
                              <TableRow key={line.id ?? line.Id}>
                                <TableCell>{line.physicalRoomNumber ?? line.PhysicalRoomNumber ?? "Unassigned"}</TableCell>
                                <TableCell>{line.roomTypeName ?? line.RoomTypeName}</TableCell>
                                <TableCell>
                                  {meal.packageName ? `${meal.packageName} · ` : ""}
                                  {meal.name}
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    size="small"
                                    label={stayLabel}
                                    color={stay === ROOM_STAY_STATUS.CheckedIn ? "success" : "default"}
                                    variant="outlined"
                                  />
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </TableContainer>
                    {roomLines.map((line) => {
                      const meal = roomMealSummary(line, data);
                      return meal.inclusions ? (
                        <Box key={`meals-${line.id ?? line.Id}`} sx={{ mt: 1 }}>
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
                            {line.physicalRoomNumber ?? line.PhysicalRoomNumber ?? "Room"} — included meals
                          </Typography>
                          <IncludedMealsPanel snapshot={meal.inclusions} dense title="Included meals" />
                        </Box>
                      ) : null;
                    })}
                  </InfoSection>
                  <GuestStayAccessPanel bookingId={id} canManage={update} onRefreshBooking={load} />
                </Grid>
              ) : (
                <Grid item xs={12}>
                  <Alert severity="info">Whole-property booking — the full property is reserved for this stay.</Alert>
                </Grid>
              )}
            </Grid>
          )}

          {tab === 2 && (
            <>
              {!isRoomStay ? (
                <Alert severity="info" sx={{ mb: 2 }}>
                  Physical room assignment is not used for whole-property bookings.
                </Alert>
              ) : (
                <>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Use this only for room-type changes or per-room stay overrides. Everyday check-in and checkout are on the buttons above.
                  </Typography>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Booked type</TableCell>
                        <TableCell>Package &amp; meals</TableCell>
                        <TableCell align="right">Qty</TableCell>
                        <TableCell>Physical room</TableCell>
                        <TableCell>Stay</TableCell>
                        <TableCell>Actions</TableCell>
                        <TableCell>Change type</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {roomLines.map((line) => {
                        const lineId = line.id ?? line.Id;
                        const options = roomsForLine(line, lineId);
                        const meal = roomMealSummary(line, data);
                        return (
                          <TableRow key={lineId}>
                            <TableCell>{line.roomTypeName ?? line.RoomTypeName}</TableCell>
                            <TableCell>
                              {meal.packageName ? <Typography variant="body2">{meal.packageName}</Typography> : null}
                              <Typography variant="body2">{meal.name}</Typography>
                              {meal.inclusions ? (
                                <IncludedMealsPanel snapshot={meal.inclusions} dense title="Included meals" />
                              ) : null}
                            </TableCell>
                            <TableCell align="right">{line.quantity ?? line.Quantity}</TableCell>
                            <TableCell>
                              <Select
                                size="small"
                                fullWidth
                                displayEmpty
                                disabled={closed || !update}
                                value={assignments[lineId]?.PhysicalRoomId ?? ""}
                                onChange={(e) =>
                                  setAssignments((m) => ({
                                    ...m,
                                    [lineId]: { ...m[lineId], PhysicalRoomId: e.target.value },
                                  }))
                                }
                              >
                                <MenuItem value="">Unassigned</MenuItem>
                                {options.map((r) => (
                                  <MenuItem key={r.id ?? r.Id} value={String(r.id ?? r.Id)}>
                                    {r.roomNumber ?? r.RoomNumber}
                                  </MenuItem>
                                ))}
                              </Select>
                            </TableCell>
                            <TableCell>
                              {ROOM_STAY_STATUS_LABEL[line.stayStatus ?? line.StayStatus] || "Pending"}
                            </TableCell>
                            <TableCell>
                              {!closed && update ? (
                                <>
                                  {(line.stayStatus ?? line.StayStatus) === ROOM_STAY_STATUS.Pending ? (
                                    <Button size="small" onClick={() => roomLineStay(lineId, BOOKING_ACTION.CheckIn)}>Check in</Button>
                                  ) : null}
                                  {(line.stayStatus ?? line.StayStatus) === ROOM_STAY_STATUS.CheckedIn ? (
                                    <Button size="small" onClick={() => roomLineStay(lineId, BOOKING_ACTION.CheckOut)}>Check out</Button>
                                  ) : null}
                                </>
                              ) : null}
                            </TableCell>
                            <TableCell>
                              <FormControlLabel
                                control={
                                  <Checkbox
                                    size="small"
                                    checked={!!typeChangeFlags[lineId]}
                                    onChange={(e) => setTypeChangeFlags((f) => ({ ...f, [lineId]: e.target.checked }))}
                                    disabled={closed || !update}
                                  />
                                }
                                label="Allow type change"
                              />
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  {!closed && update ? (
                    <Box sx={{ mt: 2, display: "flex", justifyContent: "flex-end" }}>
                      <Button variant="contained" onClick={saveAssignments} disabled={savingRooms}>
                        {savingRooms ? "Saving…" : "Save room assignments"}
                      </Button>
                    </Box>
                  ) : null}
                </>
              )}
            </>
          )}

          {tab === 1 && (
            <>
              <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "stretch", gap: 2, mb: 2.5 }}>
                <Paper
                  variant="outlined"
                  sx={{
                    p: 2,
                    flex: "1 1 220px",
                    borderRadius: 2,
                    bgcolor: balanceDue > 0.01 ? "#FFFBF5" : "#F6FDF9",
                    borderColor: balanceDue > 0.01 ? "warning.light" : "success.light",
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 1 }}>
                    <Typography variant="caption" color="text.secondary">Balance due</Typography>
                    <Typography variant="h6" fontWeight={700}>{money(balanceDue)}</Typography>
                  </Stack>
                  <LinearProgress variant="determinate" value={paidPct} sx={{ height: 6, borderRadius: 1, mb: 1.5 }} />
                  <InfoRow label="Total charges">
                    <Typography variant="body2">{money(chargesTotal)}</Typography>
                  </InfoRow>
                  <InfoRow label="Paid">
                    <Typography variant="body2">{money(amountPaid)}</Typography>
                  </InfoRow>
                </Paper>
                {!closed && update && balanceDue > 0.01 ? (
                  <Button
                    variant="contained"
                    onClick={() => {
                      setPayAmount(balanceDue > 0 ? String(balanceDue) : "");
                      setPayFormOpen(true);
                    }}
                    sx={{ alignSelf: "center" }}
                  >
                    Record payment
                  </Button>
                ) : null}
              </Box>

              {!closed && update ? (
                <Paper variant="outlined" sx={{ ...sectionCardSx, mb: 2.5 }}>
                  <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>Add extra charge</Typography>
                  <Grid container spacing={1.5} alignItems="center">
                    <Grid item xs={12} md={6}>
                      <TextField fullWidth size="small" label="Description" value={chargeDesc} onChange={(e) => setChargeDesc(e.target.value)} />
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <TextField fullWidth size="small" type="number" label="Amount" value={chargeAmount} onChange={(e) => setChargeAmount(e.target.value)} />
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <Button
                        fullWidth
                        variant="outlined"
                        onClick={addCharge}
                        disabled={chargeSubmitting || !chargeDesc.trim() || !Number(chargeAmount)}
                      >
                        {chargeSubmitting ? "Adding…" : "Add charge"}
                      </Button>
                    </Grid>
                  </Grid>
                </Paper>
              ) : null}

              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>Charges</Typography>
              <Table size="small" sx={{ mb: 3 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Category</TableCell>
                    <TableCell>Description</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Amount</TableCell>
                    {canVoidFinance ? <TableCell align="right" /> : null}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!systemChargeRows.length && !additionalCharges.length ? (
                    <TableRow>
                      <TableCell colSpan={canVoidFinance ? 6 : 5}>
                        <Typography variant="body2" color="text.secondary">No charges recorded.</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    <>
                      {systemChargeRows.map((row, i) => (
                        <TableRow key={`sys-${i}`}>
                          <TableCell>{row.source ?? row.Source ?? "Accommodation"}</TableCell>
                          <TableCell>{row.description ?? row.Description}</TableCell>
                          <TableCell>—</TableCell>
                          <TableCell>Posted</TableCell>
                          <TableCell align="right">{money(row.amount ?? row.Amount)}</TableCell>
                          {canVoidFinance ? <TableCell /> : null}
                        </TableRow>
                      ))}
                      {additionalCharges.map((c) => {
                        const chargeId = c.id ?? c.Id;
                        const voided = !!(c.isVoided ?? c.IsVoided);
                        const rsOrderId = c.roomServiceOrderId ?? c.RoomServiceOrderId;
                        const isRoomService = !!(c.isRoomServiceCharge ?? c.IsRoomServiceCharge ?? rsOrderId);
                        const canVoidCharge = (c.canVoid ?? c.CanVoid) !== false && !isRoomService;
                        return (
                          <TableRow key={`add-${chargeId}`} sx={voided ? { opacity: 0.65 } : undefined}>
                            <TableCell>{isRoomService ? "Room service" : "Additional"}</TableCell>
                            <TableCell>
                              {c.description ?? c.Description}
                              {isRoomService && rsOrderId ? (
                                <Typography variant="caption" display="block">
                                  <Link href={`/hotel-reservation/room-service-orders/?orderId=${rsOrderId}`}>
                                    View order items
                                  </Link>
                                </Typography>
                              ) : null}
                              {voided && (c.voidReason ?? c.VoidReason) ? (
                                <Typography variant="caption" display="block" color="text.secondary">
                                  {c.voidReason ?? c.VoidReason}
                                </Typography>
                              ) : null}
                            </TableCell>
                            <TableCell>{formatDateTime(c.createdOn ?? c.CreatedOn)}</TableCell>
                            <TableCell>{voided ? "Voided" : "Active"}</TableCell>
                            <TableCell align="right">{money(c.amount ?? c.Amount)}</TableCell>
                            {canVoidFinance ? (
                              <TableCell align="right">
                                {!voided && canVoidCharge ? (
                                  <Button
                                    size="small"
                                    color="error"
                                    onClick={() => {
                                      setVoidReason("");
                                      setVoidTarget({ type: "charge", id: chargeId, label: c.description ?? c.Description });
                                    }}
                                  >
                                    Void
                                  </Button>
                                ) : null}
                                {!voided && isRoomService ? (
                                  <Typography variant="caption" color="text.secondary">
                                    Reverse via room service order
                                  </Typography>
                                ) : null}
                              </TableCell>
                            ) : null}
                          </TableRow>
                        );
                      })}
                    </>
                  )}
                </TableBody>
              </Table>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>Payments</Typography>
              <Table size="small" sx={{ mb: 2 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Payment no</TableCell>
                    <TableCell>Receipt</TableCell>
                    <TableCell>Method</TableCell>
                    <TableCell>Reference</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Amount</TableCell>
                    {canVoidFinance ? <TableCell align="right"> </TableCell> : null}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(data.payments || data.Payments || []).map((p) => {
                    const paymentId = p.id ?? p.Id;
                    const recordStatus = p.recordStatus ?? p.RecordStatus;
                    const isPosted = Number(recordStatus) === PAYMENT_RECORD_STATUS.Posted;
                    const isVoided = Number(recordStatus) === PAYMENT_RECORD_STATUS.Voided;
                    return (
                      <TableRow key={paymentId} sx={isVoided ? { opacity: 0.65 } : undefined}>
                        <TableCell>{p.paymentNo ?? p.PaymentNo}</TableCell>
                        <TableCell>{p.receiptNo ?? p.ReceiptNo}</TableCell>
                        <TableCell>{PAYMENT_METHOD_LABEL[p.paymentMethod ?? p.PaymentMethod] || p.paymentMethod}</TableCell>
                        <TableCell>
                          {p.paymentReference ?? p.PaymentReference ?? "—"}
                          {(p.paySlipUrl ?? p.PaySlipUrl) ? (
                            <Typography variant="caption" display="block">
                              <Link href={p.paySlipUrl ?? p.PaySlipUrl} target="_blank" rel="noopener noreferrer">
                                View pay slip
                              </Link>
                            </Typography>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          {PAYMENT_RECORD_STATUS_LABEL[recordStatus] || recordStatus}
                          {isVoided && (p.voidReason ?? p.VoidReason) ? (
                            <Typography variant="caption" display="block" color="text.secondary">
                              {p.voidReason ?? p.VoidReason}
                            </Typography>
                          ) : null}
                        </TableCell>
                        <TableCell align="right">{money(p.amount ?? p.Amount)}</TableCell>
                        {canVoidFinance ? (
                          <TableCell align="right">
                            {isPosted ? (
                              <Button
                                size="small"
                                color="error"
                                onClick={() => {
                                  setVoidReason("");
                                  setVoidTarget({
                                    type: "payment",
                                    id: paymentId,
                                    label: p.paymentNo ?? p.PaymentNo,
                                  });
                                }}
                              >
                                Void
                              </Button>
                            ) : null}
                          </TableCell>
                        ) : null}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <Dialog open={payFormOpen} onClose={() => !paySubmitting && setPayFormOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Record payment</DialogTitle>
                <DialogContent>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Balance due {money(balanceDue)}. Use Check out for payment and close in one step.
                  </Typography>
                  <Grid container spacing={1} sx={{ mt: 0.5 }}>
                    <Grid item xs={6}>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        label="Amount"
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        inputProps={{ min: 0, step: "0.01" }}
                      />
                    </Grid>
                    <Grid item xs={6}>
                      <Select
                        fullWidth
                        size="small"
                        value={payMethod}
                        onChange={(e) => {
                          const next = e.target.value;
                          setPayMethod(next);
                          if (Number(next) !== PAYMENT_METHOD.BankTransfer) {
                            setPayPaySlipFile(null);
                          }
                        }}
                      >
                        {Object.entries(PAYMENT_METHOD_LABEL).map(([v, lbl]) => (
                          <MenuItem key={v} value={Number(v)}>{lbl}</MenuItem>
                        ))}
                      </Select>
                    </Grid>
                    <Grid item xs={12}>
                      <TextField fullWidth size="small" label="Reference" value={payRef} onChange={(e) => setPayRef(e.target.value)} />
                    </Grid>
                    {Number(payMethod) === PAYMENT_METHOD.BankTransfer ? (
                      <Grid item xs={12}>
                        <PaySlipUploadField
                          file={payPaySlipFile}
                          fileName={payPaySlipFile?.name}
                          required
                          disabled={paySubmitting}
                          onChange={setPayPaySlipFile}
                        />
                      </Grid>
                    ) : null}
                    <Grid item xs={12}>
                      <FormControlLabel control={<Checkbox checked={payAdvance} onChange={(e) => setPayAdvance(e.target.checked)} />} label="Advance" />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField fullWidth size="small" label="Remark" value={payRemark} onChange={(e) => setPayRemark(e.target.value)} />
                    </Grid>
                  </Grid>
                </DialogContent>
                <DialogActions>
                  <Button onClick={() => setPayFormOpen(false)} disabled={paySubmitting}>Back</Button>
                  <Button variant="contained" onClick={recordPayment} disabled={paySubmitting || !Number(payAmount)}>
                    {paySubmitting ? "Posting…" : "Post payment"}
                  </Button>
                </DialogActions>
              </Dialog>
            </>
          )}

          {tab === 3 && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={5}>
                <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>Booking notes</Typography>
                <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", mb: 2 }}>
                  {data.notes || data.Notes || "—"}
                </Typography>
                {!closed && update ? (
                  <>
                    <TextField
                      fullWidth
                      multiline
                      minRows={2}
                      size="small"
                      label="Add note"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                    />
                    <Button sx={{ mt: 1 }} size="small" variant="contained" onClick={addNote}>
                      Add note
                    </Button>
                  </>
                ) : null}
              </Grid>
              <Grid item xs={12} md={7}>
                <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>Activity</Typography>
                {!activities.length ? (
                  <Typography variant="body2" color="text.secondary">No activity logged yet.</Typography>
                ) : (
                  activities.map((a) => (
                    <Box key={a.id ?? a.Id} sx={{ mb: 1.5, pb: 1.5, borderBottom: "1px solid", borderColor: "divider" }}>
                      <Typography variant="body2" fontWeight={600}>{a.summary ?? a.Summary}</Typography>
                      {a.reason ?? a.Reason ? (
                        <Typography variant="caption" color="text.secondary">Reason: {a.reason ?? a.Reason}</Typography>
                      ) : null}
                      {a.detail ?? a.Detail ? (
                        <Typography variant="caption" display="block">{a.detail ?? a.Detail}</Typography>
                      ) : null}
                      <Typography variant="caption" color="text.secondary">
                        {formatDateTime(a.createdOn ?? a.CreatedOn)}
                        {a.createdByName ?? a.CreatedByName ? ` · ${a.createdByName ?? a.CreatedByName}` : ""}
                      </Typography>
                    </Box>
                  ))
                )}
              </Grid>
            </Grid>
          )}
        </Box>
      </Paper>

      <Dialog open={!!voidTarget} onClose={() => setVoidTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Void {voidTarget?.type === "charge" ? "charge" : "payment"}
          {voidTarget?.label ? ` — ${voidTarget.label}` : ""}
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            minRows={2}
            label="Reason (required)"
            required
            value={voidReason}
            onChange={(e) => setVoidReason(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setVoidTarget(null)}>Back</Button>
          <Button variant="contained" color="error" onClick={submitVoid} disabled={!voidReason.trim()}>
            Void
          </Button>
        </DialogActions>
      </Dialog>

      <CheckInDialog
        open={checkInOpen}
        bookingId={id}
        onClose={() => setCheckInOpen(false)}
        onDone={() => load()}
      />
      <CheckOutDialog
        open={checkOutOpen}
        bookingId={id}
        onClose={() => setCheckOutOpen(false)}
        onDone={() => load()}
      />

      <Dialog open={!!actionOpen} onClose={() => setActionOpen(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{actionOpen?.label}</DialogTitle>
        <DialogContent>
          {actionOpen?.action === BOOKING_ACTION.Cancel ? (
            <TextField
              fullWidth
              multiline
              minRows={2}
              label="Cancellation reason"
              required
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              sx={{ mt: 1 }}
            />
          ) : (
            <Typography variant="body2">This will update booking status for {data.bookingNo || data.BookingNo}.</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setActionOpen(null)}>Back</Button>
          <Button
            variant="contained"
            color={actionOpen?.danger ? "error" : "primary"}
            onClick={() => performAction(actionOpen.action)}
            disabled={actionOpen?.action === BOOKING_ACTION.Cancel && !actionReason.trim()}
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
