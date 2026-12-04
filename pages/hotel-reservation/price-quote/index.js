import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import PrintIcon from "@mui/icons-material/Print";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import { ToastContainer, toast } from "react-toastify";
import BASE_URL from "Base/api";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import HotelOperationsPageHeader from "@/components/hotel-reservation/HotelOperationsPageHeader";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import {
  POS_BLUE,
  POS_INK,
  POS_MUTED,
  posOutlinedButtonSx,
  posPanelSx,
  posPrimaryButtonSx,
} from "@/utils/hotel-reservation/posTheme";
import {
  BOOKING_KIND,
  BOOKING_STATUS,
  CATEGORY,
  PRICING_BASIS,
  QUOTE_DRAFT_STORAGE_KEY,
  STAY_PACKAGE_CHARGING,
  STAY_PACKAGE_CHARGING_LABEL,
  STAY_PACKAGE_SCOPE,
  stayPackagePriceLabel,
} from "@/utils/hotel-reservation/constants";
import { apiOk, money, pick } from "@/utils/hotel-reservation/api";
import IncludedMealsPanel from "@/components/hotel-reservation/IncludedMealsPanel";

import { formatOccupation } from "@/utils/hotel-reservation/format";
import { fixedSlotWindow, formatFixedSlotUsage } from "@/utils/hotel-reservation/fixedSlot";

function activeMealOptions(pkg) {
  return (pkg?.mealOptions || []).filter((o) => o.isActive !== false);
}

const formFieldControlSx = {
  "& .MuiOutlinedInput-root": { borderRadius: 2.5, minHeight: 48, bgcolor: "#fff", fontWeight: 600 },
};

const emptyRow = () => ({ StayPackageId: "", StayPackageMealOptionId: "", Quantity: 1 });

function todayPlus(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function withSeconds(local) {
  if (!local) return local;
  return String(local).length === 16 ? `${local}:00` : String(local);
}

function addHoursLocal(localValue, hours) {
  const [date, time] = String(localValue).split("T");
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = (time || "00:00").split(":").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
  dt.setHours(dt.getHours() + Number(hours));
  const p = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}T${p(dt.getHours())}:${p(dt.getMinutes())}:00`;
}

function packageWindow(pkg, form) {
  if (!pkg) return null;
  const charging = Number(pkg.chargingType ?? pkg.ChargingType);
  if (charging === STAY_PACKAGE_CHARGING.FixedTimeSlot) {
    if (!form.date) return null;
    const span = fixedSlotWindow(
      form.date,
      pkg.slotStart || "09:00",
      pkg.slotEnd || "17:00",
      pkg.slotEndsNextDay,
    );
    if (!span) return null;
    return { ...span, hours: null, nights: null, charging };
  }
  if (charging === STAY_PACKAGE_CHARGING.Nightly) {
    if (!form.date || !form.departure) return null;
    const nights = Math.round((new Date(form.departure) - new Date(form.date)) / 86400000);
    if (nights < 1) return null;
    const cin = String(pkg.checkInTime || "14:00").slice(0, 5);
    const cout = String(pkg.checkOutTime || "11:00").slice(0, 5);
    return { start: `${form.date}T${cin}:00`, end: `${form.departure}T${cout}:00`, hours: null, nights, charging };
  }
  if (!form.start || Number(form.hours) < 1) return null;
  return {
    start: withSeconds(form.start),
    end: addHoursLocal(form.start, form.hours),
    hours: Number(form.hours),
    nights: null,
    charging,
  };
}

export default function HotelReservationPriceQuote() {
  const router = useRouter();
  const { navigate, print } = IsPermissionEnabled(CATEGORY.pricePreview);
  const { create: canCreateBooking } = IsPermissionEnabled(CATEGORY.booking);
  const [properties, setProperties] = useState([]);
  const [packages, setPackages] = useState([]);
  const [propertyId, setPropertyId] = useState("");
  const [rows, setRows] = useState([emptyRow()]);
  const [date, setDate] = useState(todayPlus(0));
  const [departure, setDeparture] = useState(todayPlus(1));
  const [start, setStart] = useState(`${todayPlus(0)}T10:00`);
  const [hours, setHours] = useState(4);
  const [mealOptionId, setMealOptionId] = useState("");
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(false);
  const printRef = useRef(null);
  const hdr = useMemo(() => ({ Authorization: `Bearer ${typeof window !== "undefined" ? localStorage.getItem("token") : ""}` }), []);

  useEffect(() => {
    if (!navigate) return;
    fetch(`${BASE_URL}/HotelReservationProperty/GetActiveProperties`, { headers: hdr })
      .then((r) => r.json())
      .then((d) => {
        const props = d.result || d.Result || [];
        setProperties(props);
        if (props.length === 1) setPropertyId(String(props[0].id));
      });
  }, [navigate, hdr]);

  useEffect(() => {
    const q = router.query.propertyId;
    if (q) setPropertyId(String(q));
  }, [router.query.propertyId]);

  useEffect(() => {
    if (!propertyId) {
      setPackages([]);
      return;
    }
    fetch(`${BASE_URL}/HotelReservationStayPackage/GetActiveStayPackages?propertyId=${propertyId}`, { headers: hdr })
      .then((r) => r.json())
      .then((d) => setPackages(apiOk(d) ? d.result || d.Result || [] : []));
  }, [propertyId, hdr]);

  const selected = packages.find((p) => String(p.id) === String(rows[0]?.StayPackageId));
  const charging = selected ? Number(selected.chargingType) : null;
  const whole = selected && Number(selected.inventoryScope) === STAY_PACKAGE_SCOPE.WholeProperty;
  const windowForPackage = packageWindow(selected, { date, departure, start, hours });
  const compatible = packages.filter((p) => {
    if (!selected || String(p.id) === String(selected.id)) return true;
    if (Number(p.chargingType) !== charging) return false;
    if (Number(p.inventoryScope) !== Number(selected.inventoryScope)) return false;
    if (Number(p.inventoryScope) === STAY_PACKAGE_SCOPE.WholeProperty) return false;
    if (charging === STAY_PACKAGE_CHARGING.Nightly
      && (`${p.checkInTime}` !== `${selected.checkInTime}` || `${p.checkOutTime}` !== `${selected.checkOutTime}`)) return false;
    if (charging === STAY_PACKAGE_CHARGING.FixedTimeSlot
      && (`${p.slotStart}` !== `${selected.slotStart}`
        || `${p.slotEnd}` !== `${selected.slotEnd}`
        || !!p.slotEndsNextDay !== !!selected.slotEndsNextDay)) return false;
    return true;
  });

  const calculate = () => {
    if (!selected || !windowForPackage) {
      toast.error("Select a package and the dates it needs");
      return;
    }
    const roomLines = whole ? [] : rows.filter((r) => r.StayPackageId).flatMap((row) => {
      const pkg = packages.find((p) => String(p.id) === String(row.StayPackageId));
      const qty = Math.max(1, Number(row.Quantity) || 1);
      return Array.from({ length: qty }, () => ({
        RoomTypeId: Number(pkg?.roomTypeId),
        StayPackageId: Number(row.StayPackageId),
        StayPackageMealOptionId: row.StayPackageMealOptionId ? Number(row.StayPackageMealOptionId) : null,
        Quantity: 1,
      }));
    });
    setLoading(true);
    fetch(`${BASE_URL}/HotelReservationBooking/SaveBooking`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...hdr },
      body: JSON.stringify({
        PropertyId: Number(propertyId),
        BookingKind: whole ? BOOKING_KIND.WholeProperty : BOOKING_KIND.RoomStay,
        MealPlanId: 0,
        StayPackageMealOptionId: whole && mealOptionId ? Number(mealOptionId) : null,
        Basis: charging === STAY_PACKAGE_CHARGING.Nightly ? PRICING_BASIS.Night : PRICING_BASIS.Hour,
        Units: windowForPackage.nights || windowForPackage.hours || 1,
        CheckIn: windowForPackage.start,
        CheckOut: windowForPackage.end,
        StayPackageId: Number(selected.id),
        DurationHours: windowForPackage.hours,
        GuestName: "Quote",
        Status: BOOKING_STATUS.Confirmed,
        RoomLines: roomLines,
        PreviewOnly: true,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        const preview = d.result || d.Result;
        const q = preview?.proposedQuote || preview?.ProposedQuote;
        if (q) setQuote(q);
        else toast.error(d.message || d.Message || "Could not calculate the quote");
      })
      .finally(() => setLoading(false));
  };

  const transferToBooking = () => {
    const draft = {
      propertyId,
      mealPlanId: selected?.mealPlanId || null,
      bookingKind: whole ? BOOKING_KIND.WholeProperty : BOOKING_KIND.RoomStay,
      occupationMode: 2,
      stayPackageId: selected?.id,
      packageDate: date,
      packageDeparture: departure,
      packageStart: start,
      durationHours: hours,
      quotedTotal: pick(quote, "total", "Total"),
      roomLines: whole ? [] : rows.filter((r) => r.StayPackageId).map((row) => {
        const pkg = packages.find((p) => String(p.id) === String(row.StayPackageId));
        return { RoomTypeId: pkg?.roomTypeId, StayPackageId: row.StayPackageId, Quantity: Number(row.Quantity) || 1 };
      }),
    };
    sessionStorage.setItem(QUOTE_DRAFT_STORAGE_KEY, JSON.stringify(draft));
    router.push("/hotel-reservation/bookings/edit/?fromQuote=1");
  };

  if (!navigate) return <AccessDenied />;

  return (
    <>
      <ToastContainer />
      <HotelOperationsPageHeader
        title="Price quote"
        subtitle="Preview pricing without reserving a room"
      />

      <Paper sx={{ ...posPanelSx, p: { xs: 2, sm: 2.5 }, mb: 2 }} ref={printRef}>
        <Typography variant="body2" sx={{ mb: 2, color: POS_MUTED, fontWeight: 600 }}>
          A quote uses the same stay packages as a booking. It does not reserve a room.
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small" sx={formFieldControlSx}>
              <InputLabel>Property</InputLabel>
              <Select value={propertyId} label="Property" onChange={(e) => { setPropertyId(e.target.value); setRows([emptyRow()]); setQuote(null); }}>
                {properties.map((p) => <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12}>
            {rows.map((row, idx) => (
              <Box key={idx} display="flex" gap={1} flexWrap="wrap" sx={{ mb: 1 }}>
                <FormControl size="small" sx={{ minWidth: 280, ...formFieldControlSx }}>
                  <InputLabel>Package</InputLabel>
                  <Select
                    value={row.StayPackageId}
                    label="Package"
                    onChange={(e) => {
                      const next = [...rows];
                      next[idx] = { ...next[idx], StayPackageId: e.target.value };
                      const pkg = packages.find((p) => String(p.id) === String(e.target.value));
                      const opts = activeMealOptions(pkg);
                      next[idx].StayPackageMealOptionId = opts.length === 1 ? String(opts[0].id) : "";
                      if (pkg && Number(pkg.minimumHours) > Number(hours)) setHours(Number(pkg.minimumHours));
                      if (opts.length === 1) setMealOptionId(String(opts[0].id));
                      setRows(Number(pkg?.inventoryScope) === STAY_PACKAGE_SCOPE.WholeProperty ? [next[idx]] : next);
                      setQuote(null);
                    }}
                  >
                    <MenuItem value="">Select package</MenuItem>
                    {(idx === 0 ? packages : compatible).map((p) => (
                      <MenuItem key={p.id} value={String(p.id)}>
                        {p.name} · {STAY_PACKAGE_CHARGING_LABEL[p.chargingType]} · {stayPackagePriceLabel(p)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                {row.StayPackageId ? (
                  <FormControl size="small" sx={{ minWidth: 220, ...formFieldControlSx }}>
                    <InputLabel>Meal option</InputLabel>
                    <Select
                      value={row.StayPackageMealOptionId || ""}
                      label="Meal option"
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx] = { ...next[idx], StayPackageMealOptionId: e.target.value };
                        setRows(next);
                        setQuote(null);
                      }}
                    >
                      {activeMealOptions(packages.find((p) => String(p.id) === String(row.StayPackageId))).map((o) => (
                        <MenuItem key={o.id} value={String(o.id)}>{o.mealPlanName} · {money(o.unitPrice)}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                ) : null}
                {!whole && selected ? (
                  <TextField
                    size="small"
                    type="number"
                    label="Rooms"
                    value={row.Quantity}
                    sx={{ width: 100, ...formFieldControlSx }}
                    onChange={(e) => { const next = [...rows]; next[idx] = { ...next[idx], Quantity: e.target.value }; setRows(next); }}
                    inputProps={{ min: 1 }}
                  />
                ) : null}
                {idx > 0 ? (
                  <Button size="small" color="error" onClick={() => setRows(rows.filter((_, i) => i !== idx))} sx={{ fontWeight: 700, textTransform: "none" }}>
                    Remove
                  </Button>
                ) : null}
              </Box>
            ))}
            {selected && !whole ? (
              <Button size="small" onClick={() => setRows([...rows, emptyRow()])} sx={{ fontWeight: 700, textTransform: "none", color: POS_BLUE }}>
                Add another room
              </Button>
            ) : null}
          </Grid>
          {charging === STAY_PACKAGE_CHARGING.FixedTimeSlot ? (
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Date"
                InputLabelProps={{ shrink: true }}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                sx={formFieldControlSx}
                helperText={windowForPackage
                  ? formatOccupation(windowForPackage.start, windowForPackage.end, { occupationMode: 2 })
                  : (selected?.slotUsageLabel || (selected ? formatFixedSlotUsage(selected.slotStart, selected.slotEnd, selected.slotEndsNextDay) : "Uses the package times on the selected date"))}
              />
            </Grid>
          ) : null}
          {charging === STAY_PACKAGE_CHARGING.Hourly ? (
            <>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  size="small"
                  type="datetime-local"
                  label="Start"
                  InputLabelProps={{ shrink: true }}
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                  sx={formFieldControlSx}
                />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Hours"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  inputProps={{ min: selected?.minimumHours || 1, step: 1 }}
                  sx={formFieldControlSx}
                />
              </Grid>
            </>
          ) : null}
          {charging === STAY_PACKAGE_CHARGING.Nightly ? (
            <>
              <Grid item xs={6} sm={3}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="Arrival"
                  InputLabelProps={{ shrink: true }}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  sx={formFieldControlSx}
                />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="Departure"
                  InputLabelProps={{ shrink: true }}
                  value={departure}
                  onChange={(e) => setDeparture(e.target.value)}
                  sx={formFieldControlSx}
                  helperText={selected ? `Occupied ${String(selected.checkInTime || "14:00").slice(0, 5)}–${String(selected.checkOutTime || "11:00").slice(0, 5)}` : " "}
                />
              </Grid>
            </>
          ) : null}
        </Grid>
        {selected ? (
          <Alert severity="info" sx={{ mt: 2, borderRadius: 2.5, fontWeight: 600 }}>
            {selected.name}. Price is {stayPackagePriceLabel(selected)}
            {selected.mealPlanName ? `. Meals: ${selected.mealPlanName}` : ""}.
            {whole ? " This package takes every room at the property." : " Each room keeps the package selected on its own row."}
          </Alert>
        ) : null}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2.5 }}>
          <Button
            variant="contained"
            onClick={calculate}
            disabled={loading}
            sx={posPrimaryButtonSx}
            startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}
          >
            {loading ? "Calculating…" : "Calculate quote"}
          </Button>
          {print && quote ? (
            <Button variant="outlined" startIcon={<PrintIcon />} onClick={() => window.print()} sx={posOutlinedButtonSx}>
              Print
            </Button>
          ) : null}
          {quote && canCreateBooking ? (
            <Button
              variant="outlined"
              startIcon={<EventAvailableIcon />}
              onClick={transferToBooking}
              sx={{
                ...posOutlinedButtonSx,
                borderColor: "#86EFAC",
                color: "#15803D",
                "&:hover": { borderColor: "#4ADE80", bgcolor: "#F0FDF4" },
              }}
            >
              Create booking
            </Button>
          ) : null}
        </Stack>
        {quote ? (
          <Box sx={{ ...posPanelSx, mt: 2.5, p: 2, bgcolor: "#F8FAFC" }}>
            <Typography variant="body2" sx={{ color: POS_MUTED, fontWeight: 700 }}>
              {pick(quote, "packageName", "PackageName")} · {pick(quote, "priceBasis", "PriceBasis")}
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 800, color: POS_INK, mt: 0.5, letterSpacing: -0.3 }}>
              {money(pick(quote, "total", "Total"))}
            </Typography>
            <Divider sx={{ my: 2, borderColor: "#E2E8F0" }} />
            {(pick(quote, "lines", "Lines") || []).map((line, i) => (
              <Box key={i} sx={{ mb: 1.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, color: POS_INK }}>
                  {line.description || line.Description} · {money(line.lineTotal ?? line.LineTotal)}
                </Typography>
                <IncludedMealsPanel
                  snapshot={line.mealInclusions || line.MealInclusions || pick(quote, "mealInclusions", "MealInclusions")}
                  dense
                  title="Included meals"
                />
              </Box>
            ))}
            {!(pick(quote, "lines", "Lines") || []).length && pick(quote, "mealInclusions", "MealInclusions") ? (
              <IncludedMealsPanel snapshot={pick(quote, "mealInclusions", "MealInclusions")} title="Included meals" />
            ) : null}
          </Box>
        ) : null}
      </Paper>
    </>
  );
}
