import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
  IconButton,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import ApartmentOutlinedIcon from "@mui/icons-material/ApartmentOutlined";
import HolidayVillageOutlinedIcon from "@mui/icons-material/HolidayVillageOutlined";
import KingBedOutlinedIcon from "@mui/icons-material/KingBedOutlined";
import CardGiftcardOutlinedIcon from "@mui/icons-material/CardGiftcardOutlined";
import RestaurantOutlinedIcon from "@mui/icons-material/RestaurantOutlined";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import NightsStayOutlinedIcon from "@mui/icons-material/NightsStayOutlined";
import RemoveIcon from "@mui/icons-material/Remove";
import AddIcon from "@mui/icons-material/Add";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import CloseIcon from "@mui/icons-material/Close";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { ToastContainer, toast } from "react-toastify";
import BASE_URL from "Base/api";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import PaySlipUploadField from "@/components/hotel-reservation/PaySlipUploadField";
import { uploadBookingPaySlip, validatePaySlipFile } from "@/utils/hotel-reservation/paySlip";
import {
  BOOKING_KIND,
  BOOKING_STATUS,
  BOOKING_STATUS_LABEL,
  CATEGORY,
  PAYMENT_METHOD,
  PAYMENT_METHOD_LABEL,
  PRICING_BASIS,
  PRICING_MODE,
  QUOTE_DRAFT_STORAGE_KEY,
  OCCUPATION_MODE,
  STAY_PACKAGE_CHARGING,
  STAY_PACKAGE_CHARGING_LABEL,
  STAY_PACKAGE_SCOPE,
  stayPackagePriceLabel,
} from "@/utils/hotel-reservation/constants";
import { apiOk, clientRef, money, pick } from "@/utils/hotel-reservation/api";
import { formatOccupation, formatStayRange } from "@/utils/hotel-reservation/format";
import { fixedSlotWindow, formatFixedSlotUsage } from "@/utils/hotel-reservation/fixedSlot";
import {
  activeMealOptions,
  selectedMealOption,
  BOOKING_ALL_UNITS_VALUE,
  bookingScopeOptionsForUnit,
  inventoryKeyFromLineFields,
  lineSelectionFromPackage,
  packageInventoryKey,
  packageCompactLabel,
  packageDisplayName,
  packageDropdownLabel,
  packageMealSelections,
  packagePriceLine,
  packageScheduleLabel,
  resolveLineInventoryFields,
  roomTypeChoicesForLine,
} from "@/utils/hotel-reservation/packageSelection";
import { formatAccommodationUnitOption } from "@/utils/hotel-reservation/formatAccommodationUnit";
import { usePhysicalRoomLookups } from "@/utils/hotel-reservation/usePhysicalRoomLookups";
import IncludedMealsPanel from "@/components/hotel-reservation/IncludedMealsPanel";
import { buildPackageMealInclusionSnapshot } from "@/utils/hotel-reservation/packageMealInclusionPreview";
import { panelSx, sectionCardSx } from "@/utils/hotel-reservation/panelSx";
import HotelBookingLeaveDialog from "@/components/hotel-reservation/HotelBookingLeaveDialog";
import HotelOperationsPageHeader from "@/components/hotel-reservation/HotelOperationsPageHeader";
import { useHotelOperationsNav } from "@/components/hotel-reservation/HotelOperationsNavContext";
import {
  POS_MUTED,
  posOutlinedButtonSx,
  posPanelSx,
  posPrimaryButtonSx,
} from "@/utils/hotel-reservation/posTheme";

const emptyRoomLine = () => ({
  AccommodationUnitId: BOOKING_ALL_UNITS_VALUE,
  BookingScope: "",
  RoomTypeId: "",
  StayPackageId: "",
  StayPackageMealOptionId: "",
  Quantity: 1,
  PhysicalRoomId: "",
});

function clearLinePackageFields(row) {
  return {
    ...row,
    StayPackageId: "",
    StayPackageMealOptionId: "",
    PhysicalRoomId: "",
    MealPlanNameSnapshot: "",
  };
}

function packageMealOptions(pkg) {
  return activeMealOptions(pkg);
}

function autoPickMealOption(pkg) {
  const opts = packageMealOptions(pkg);
  return opts.length === 1 ? opts[0] : null;
}

function MealOptionField({ package: pkg, value, onChange, disabled }) {
  const options = packageMealOptions(pkg);
  if (!pkg || options.length === 0) {
    return (
      <Typography variant="caption" color="error">
        {pkg?.requiresManualMealOptions ? "Package needs meal options configured." : "No active meal options."}
      </Typography>
    );
  }
  if (options.length === 1) return null;
  return (
    <FormControl fullWidth size="small" disabled={disabled} required>
      <InputLabel>Meal option</InputLabel>
      <Select value={value || ""} label="Meal option" onChange={(e) => onChange(e.target.value)}>
        <MenuItem value="">Select meal option</MenuItem>
        {options.map((o) => (
          <MenuItem key={o.id} value={String(o.id)}>
            {o.mealPlanName} · {money(o.unitPrice)} {o.priceUnitLabel || ""}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}

function PackageRowMeta({
  pkg, mealOptionId, onMealChange, disabled, mealPlansWithMeals, mealsMaster, quoteLineSnapshot,
}) {
  if (!pkg) return null;
  const options = packageMealOptions(pkg);
  const timeLabel = packageScheduleLabel(pkg) || "—";
  const priceLabel = packagePriceLine(pkg, mealOptionId || options[0]?.id);
  const showMeal = options.length > 1;
  const selectedOpt = options.find((o) => String(o.id) === String(mealOptionId)) || options[0];
  return (
    <Box
      sx={{
        mt: 0.25,
        pt: 2,
        borderTop: 1,
        borderColor: "divider",
        width: "100%",
        minWidth: 0,
      }}
    >
      <StepCaption>Meal &amp; rate</StepCaption>
      <Stack spacing={1.5}>
        {showMeal ? (
          <MealOptionField package={pkg} value={mealOptionId} onChange={onMealChange} disabled={disabled} />
        ) : selectedOpt?.mealPlanName ? (
          <Typography variant="body2" color="text.secondary">
            Meal: <strong>{selectedOpt.mealPlanName}</strong>
          </Typography>
        ) : null}
        <Box
          sx={{
            p: 1.5,
            borderRadius: 1.5,
            bgcolor: (theme) => (theme.palette.mode === "dark" ? "rgba(255,255,255,0.06)" : "grey.100"),
            display: "flex",
            flexDirection: "column",
            gap: 1,
          }}
        >
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
            <Chip size="small" variant="outlined" label={timeLabel} />
            <Chip
              size="small"
              color="primary"
              variant="outlined"
              label={priceLabel}
              sx={{ fontWeight: 600, maxWidth: "100%", height: "auto", "& .MuiChip-label": { whiteSpace: "normal", py: 0.25 } }}
            />
          </Stack>
          {(mealOptionId || options.length === 1) ? (
            <IncludedMealsPanel
              snapshot={
                quoteLineSnapshot
                || buildPackageMealInclusionSnapshot(
                  pkg,
                  selectedOpt?.mealPlanId,
                  mealPlansWithMeals,
                  mealsMaster,
                )
              }
              dense
              title="Included meals"
            />
          ) : null}
        </Box>
      </Stack>
    </Box>
  );
}

function pad2(n) {
  return String(n).padStart(2, "0");
}
function toDateOnlyInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function toInputValue(iso, basis) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const date = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  if (Number(basis) === PRICING_BASIS.Hour) return `${date}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return date;
}
function toDateTimeLocal(iso) {
  if (!iso) return "";
  const s = String(iso);
  if (s.includes("T")) return s.slice(0, 16);
  return `${s.slice(0, 10)}T00:00`;
}
function todayPlus(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toDateOnlyInput(d);
}
function nightCount(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  return Math.max(0, Math.round((new Date(checkOut) - new Date(checkIn)) / 86400000));
}
function nightsLabel(n) {
  if (!n) return "";
  return `${n} night${n === 1 ? "" : "s"}`;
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
    if (!form.PackageDate) return null;
    const span = fixedSlotWindow(
      form.PackageDate,
      pkg.slotStart || pkg.SlotStart || "09:00",
      pkg.slotEnd || pkg.SlotEnd || "17:00",
      pkg.slotEndsNextDay || pkg.SlotEndsNextDay,
    );
    if (!span) return null;
    return { ...span, hours: null, nights: null, charging };
  }
  if (charging === STAY_PACKAGE_CHARGING.Nightly) {
    const arrival = String(form.PackageDate || "").slice(0, 10);
    const departure = String(form.PackageDeparture || "").slice(0, 10);
    if (!arrival || !departure) return null;
    const nights = Math.round((new Date(departure) - new Date(arrival)) / 86400000);
    if (nights < 1) return null;
    const cin = String(pkg.checkInTime || pkg.CheckInTime || "14:00").slice(0, 5);
    const cout = String(pkg.checkOutTime || pkg.CheckOutTime || "11:00").slice(0, 5);
    return { start: `${arrival}T${cin}:00`, end: `${departure}T${cout}:00`, hours: null, nights, charging };
  }
  if (!form.PackageStart || Number(form.DurationHours) < 1) return null;
  return {
    start: withSeconds(form.PackageStart),
    end: addHoursLocal(form.PackageStart, form.DurationHours),
    hours: Number(form.DurationHours),
    nights: null,
    charging,
  };
}
function unitPriceColumnLabel(basis) {
  if (Number(basis) === PRICING_BASIS.Hour) return "Rate per hour";
  if (Number(basis) === PRICING_BASIS.Month) return "Rate per month";
  return "Rate per night";
}

function SectionTitle({ children, action }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1,
        mb: 1.5,
      }}
    >
      <Typography variant="subtitle2" fontWeight={700} letterSpacing={0.2}>
        {children}
      </Typography>
      {action || null}
    </Box>
  );
}

function FormSection({ title, children, sx }) {
  return (
    <Paper variant="outlined" sx={{ ...sectionCardSx, mb: 2.5, ...sx }}>
      <Typography
        variant="overline"
        color="text.secondary"
        fontWeight={600}
        sx={{ letterSpacing: 0.6, lineHeight: 1.4, display: "block", mb: 2 }}
      >
        {title}
      </Typography>
      {children}
    </Paper>
  );
}

function FieldGroupLabel({ children, sx }) {
  return (
    <Typography
      variant="caption"
      color="text.secondary"
      fontWeight={600}
      sx={{ display: "block", mb: 1, textTransform: "uppercase", letterSpacing: 0.6, ...sx }}
    >
      {children}
    </Typography>
  );
}

function StepCaption({ children }) {
  return (
    <Typography
      variant="overline"
      color="text.secondary"
      sx={{ display: "block", mb: 1, lineHeight: 1.6, letterSpacing: 0.8 }}
    >
      {children}
    </Typography>
  );
}

/** CSS grid — avoids nested MUI Grid extra left gutter */
function FormFieldGrid({ children, mdColumns = 2, smColumns, sx }) {
  const isMulti = typeof mdColumns === "number" ? mdColumns > 1 : Boolean(mdColumns);
  const md = typeof mdColumns === "number" ? `repeat(${mdColumns}, minmax(0, 1fr))` : mdColumns;
  const sm = smColumns || (isMulti ? "repeat(2, minmax(0, 1fr))" : "1fr");
  return (
    <Box
      sx={{
        display: "grid",
        width: "100%",
        gap: 2,
        gridTemplateColumns: {
          xs: "1fr",
          sm,
          md: md,
        },
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

function lineAvailabilityMessage(type) {
  if (!type) return null;
  const avail = pick(type, "isAvailable", "IsAvailable");
  const min = pick(type, "minAvailableAcrossStay", "MinAvailableAcrossStay");
  if (avail === false) return "Not available for these dates";
  if (min != null) {
    return `${min} room${min === 1 ? "" : "s"} available for this stay`;
  }
  return "Available for this stay";
}

function BookingSummaryPanel({
  id,
  form,
  isRoomStay,
  isPackage,
  packageLabel,
  nights,
  selectedProperty,
  mealPlans,
  mealSelections,
  packageWindow,
  quote,
  quoteTotal,
  priceBreakdownOpen,
  onToggleBreakdown,
  advanceOn,
  advanceAmount,
  unitPriceLabel,
  roomTypeNames,
  packageInventoryLines,
}) {
  const meal = mealPlans.find((p) => String(p.id) === String(form.MealPlanId));
  const stayText = isPackage
    ? (packageWindow ? formatOccupation(packageWindow.start, packageWindow.end, { occupationMode: OCCUPATION_MODE.StayPackage }) : "Select a package and stay dates")
    : isRoomStay
    ? formatStayRange(form.CheckIn, form.CheckOut, { units: nights, basis: PRICING_BASIS.Night })
    : formatStayRange(form.CheckIn, null, { units: form.Units, basis: form.Basis });
  const total = quoteTotal ?? form.Total;
  const advanceNum = advanceOn ? Math.max(0, Number(advanceAmount) || 0) : 0;
  const balanceAfterAdvance = total != null ? Math.max(0, Number(total) - advanceNum) : null;
  const quoteLines = pick(quote, "lines", "Lines") || [];
  const roomCount = isRoomStay
    ? (form.RoomLines || []).filter((l) => l.RoomTypeId).reduce((s, l) => s + Math.max(1, Number(l.Quantity) || 1), 0)
    : 0;
  const concisePrice = useMemo(() => {
    if (isPackage && packageLabel) return packageLabel;
    if (!quoteLines.length && form.Total == null) return null;
    if (!isRoomStay) {
      const u = form.Units || 1;
      const word = Number(form.Basis) === PRICING_BASIS.Hour ? "hour" : Number(form.Basis) === PRICING_BASIS.Month ? "month" : "night";
      return `Whole property · ${u} ${word}${u === 1 ? "" : "s"}`;
    }
    const names = roomTypeNames.length ? roomTypeNames.join(", ") : "Selected rooms";
    return `${names} · ${roomCount} room${roomCount === 1 ? "" : "s"} × ${nightsLabel(nights) || "—"}`;
  }, [quoteLines.length, form, isRoomStay, isPackage, packageLabel, roomCount, nights, roomTypeNames]);

  const totalNum = total != null ? Number(total) : null;
  const advancePct = totalNum && totalNum > 0 && advanceOn ? Math.min(100, (advanceNum / totalNum) * 100) : 0;

  return (
    <Paper sx={{ ...panelSx }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="subtitle1" fontWeight={700}>
          Booking summary
        </Typography>
        <Chip size="small" label={id ? "Edit" : "New"} color={id ? "default" : "primary"} variant={id ? "outlined" : "filled"} />
      </Stack>
      <Chip
        size="small"
        label={selectedProperty?.name || "Select property"}
        variant="outlined"
        sx={{ mb: 1.5, maxWidth: "100%", height: "auto", "& .MuiChip-label": { whiteSpace: "normal" } }}
      />
      <Typography variant="body2" fontWeight={600} sx={{ mb: 1, lineHeight: 1.5 }}>
        {stayText}
      </Typography>
      {isPackage && packageInventoryLines?.length ? (
        <Stack spacing={0.35} sx={{ mb: 0.75 }}>
          {packageInventoryLines.map((text, i) => (
            <Typography key={i} variant="body2">
              {text}
            </Typography>
          ))}
        </Stack>
      ) : null}
      {isRoomStay && !isPackage && roomTypeNames.length ? (
        <Typography variant="body2" sx={{ mb: 0.5 }}>
          {roomTypeNames.join(" · ")}
        </Typography>
      ) : null}
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Meal plan: {isPackage
          ? (mealSelections.length ? [...new Set(mealSelections.map((m) => m.name))].join(" / ") : "Select a package and meal option")
          : meal?.name || "—"}
      </Typography>
      <Divider sx={{ mb: 1.5 }} />
      {concisePrice ? (
        <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>
          {concisePrice}
        </Typography>
      ) : (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Pricing updates when stay and rooms are complete.
        </Typography>
      )}
      <Paper
        variant="outlined"
        sx={{
          p: 2,
          borderRadius: 2,
          mb: 1,
          bgcolor: totalNum != null ? "#F8F9FC" : "transparent",
          borderColor: "#EEF0F4",
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="baseline">
          <Typography variant="caption" color="text.secondary">Stay total</Typography>
          <Typography variant="h6" fontWeight={700} color="primary.main">
            {money(total)}
          </Typography>
        </Stack>
        {!id && advanceOn && totalNum != null ? (
          <>
            <LinearProgress variant="determinate" value={advancePct} sx={{ height: 6, borderRadius: 1, my: 1.25 }} />
            <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
              <Typography variant="body2" color="text.secondary">Advance</Typography>
              <Typography variant="body2">− {money(advanceNum)}</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="body2" fontWeight={600}>Balance after advance</Typography>
              <Typography variant="body2" fontWeight={700}>
                {balanceAfterAdvance != null ? money(balanceAfterAdvance) : "—"}
              </Typography>
            </Stack>
          </>
        ) : null}
      </Paper>
      {quoteLines.length ? (
        <Box sx={{ mt: 1.5 }}>
          <Button size="small" onClick={onToggleBreakdown}>
            {priceBreakdownOpen ? "Hide" : "Show"} price breakdown
          </Button>
          <Collapse in={priceBreakdownOpen}>
            <Table size="small" sx={{ mt: 1 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Description</TableCell>
                  <TableCell align="right">Qty</TableCell>
                  <TableCell align="right">{unitPriceLabel}</TableCell>
                  <TableCell align="right">Total</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {quoteLines.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell sx={{ whiteSpace: "normal" }}>{row.description || row.Description}</TableCell>
                    <TableCell align="right">{row.quantity ?? row.Quantity}</TableCell>
                    <TableCell align="right">{money(row.unitPrice ?? row.UnitPrice)}</TableCell>
                    <TableCell align="right">{money(row.lineTotal ?? row.LineTotal)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Collapse>
        </Box>
      ) : null}
    </Paper>
  );
}




const NAVY = "#0B1730";
const BLUE = "#2563EB";
const INK = "#0F172A";
const MUTED = "#64748B";

const fieldCardSx = {
  bgcolor: "#fff",
  border: "1px solid #E6EBF2",
  borderRadius: 3,
  px: 1.75,
  py: 1.25,
  minHeight: 84,
  boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  position: "relative",
};

function lkr(n) {
  if (n == null || n === "" || Number.isNaN(Number(n))) return "—";
  const num = Number(n);
  const digits = Number.isInteger(num) ? 0 : 2;
  return `LKR ${num.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

function prettyDate(iso) {
  if (!iso) return "Select";
  const day = String(iso).slice(0, 10);
  const d = new Date(`${day}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "Select";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function stayLabel(scope) {
  const n = Number(scope);
  if (n === STAY_PACKAGE_SCOPE.WholeProperty) return "Entire property";
  if (n === STAY_PACKAGE_SCOPE.WholeUnit) return "Entire unit";
  if (n === STAY_PACKAGE_SCOPE.IndividualRoom) return "Individual room";
  return "";
}

function FieldLabel({ icon: Icon, children }) {
  return (
    <Stack direction="row" spacing={0.6} alignItems="center" sx={{ color: MUTED, mb: 0.35 }}>
      {Icon ? <Icon sx={{ fontSize: 16 }} /> : null}
      <Typography variant="caption" fontWeight={700} sx={{ fontSize: 12.5 }}>
        {children}
      </Typography>
    </Stack>
  );
}

function TouchSelect({ icon, label, value, onChange, disabled, placeholder, allowEmpty, children }) {
  return (
    <Box sx={{ ...fieldCardSx, opacity: disabled ? 0.65 : 1 }}>
      <FieldLabel icon={icon}>{label}</FieldLabel>
      <Select
        value={value ?? ""}
        onChange={onChange}
        disabled={disabled}
        displayEmpty
        variant="standard"
        disableUnderline
        IconComponent={KeyboardArrowDownIcon}
        renderValue={(selected) => {
          const match = React.Children.toArray(children).find((child) => String(child?.props?.value) === String(selected));
          const empty = selected === "" || selected == null;
          if ((empty && !allowEmpty) || !match) {
            return <Typography sx={{ color: "#94A3B8", fontWeight: 700 }}>{placeholder}</Typography>;
          }
          return (
            <Typography noWrap fontWeight={800} sx={{ color: INK, fontSize: 15.5, pr: 2 }}>
              {match.props.children}
            </Typography>
          );
        }}
        sx={{
          width: "100%",
          "& .MuiSelect-select": { py: 0.25, pr: "24px !important" },
          "& .MuiSelect-icon": { color: MUTED, right: 0 },
        }}
        MenuProps={{
          PaperProps: {
            sx: {
              maxHeight: 420,
              borderRadius: 2,
              mt: 0.5,
              "& .MuiMenuItem-root": { minHeight: 52, fontSize: 16, fontWeight: 650 },
            },
          },
        }}
      >
        {children}
      </Select>
    </Box>
  );
}

function DateCard({ icon, label, value, onChange, disabled }) {
  return (
    <Box sx={{ ...fieldCardSx, opacity: disabled ? 0.65 : 1, minWidth: 200 }}>
      <FieldLabel icon={icon}>{label}</FieldLabel>
      <TextField
        type="date"
        fullWidth
        disabled={disabled}
        value={value ? String(value).slice(0, 10) : ""}
        onChange={onChange}
        inputProps={{ "aria-label": label }}
        sx={{
          "& .MuiInputBase-root": {
            px: 0,
            minHeight: 52,
            fontWeight: 800,
            fontSize: 16,
            color: value ? INK : "#94A3B8",
          },
          "& input": {
            py: 1.25,
            cursor: disabled ? "not-allowed" : "pointer",
          },
          "& fieldset": { border: "none" },
        }}
      />
    </Box>
  );
}

function StepperField({ icon, label, value, onChange, min = 0, max = 99, disabled }) {
  const n = Math.max(0, Number(value) || 0);
  return (
    <Box sx={{ ...fieldCardSx, minWidth: 148, opacity: disabled ? 0.65 : 1 }}>
      <FieldLabel icon={icon}>{label}</FieldLabel>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <IconButton
          size="small"
          disabled={disabled || n <= min}
          onClick={() => onChange(Math.max(min, n - 1))}
          sx={{ bgcolor: "#F1F5F9", width: 36, height: 36 }}
        >
          <RemoveIcon fontSize="small" />
        </IconButton>
        <Typography fontWeight={800} sx={{ fontSize: 18, minWidth: 24, textAlign: "center" }}>
          {n}
        </Typography>
        <IconButton
          size="small"
          disabled={disabled || n >= max}
          onClick={() => onChange(Math.min(max, n + 1))}
          sx={{ bgcolor: "#F1F5F9", width: 36, height: 36 }}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Stack>
    </Box>
  );
}

function SummaryRow({ icon: Icon, label, value }) {
  return (
    <Stack direction="row" alignItems="center" spacing={1.25} sx={{ py: 0.7 }}>
      <Icon sx={{ fontSize: 18, color: MUTED }} />
      <Typography variant="body2" sx={{ color: MUTED, width: 92, flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={700} sx={{ color: INK, textAlign: "right", flex: 1, lineHeight: 1.35 }}>
        {value || "—"}
      </Typography>
    </Stack>
  );
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "00", "enter"];

function NewBookingTouchScreen({
  form,
  setForm,
  setScheduleTouched,
  properties,
  packages,
  unitSelectOptions,
  selectedPackage,
  windowForPackage,
  mealSelections,
  roomsForLine,
  quoteTotal,
  guestOptions,
  searchGuests,
  setCreateGuestProfile,
  advanceAmount,
  setAdvanceAmount,
  setAdvanceOn,
  advanceMethod,
  setAdvanceMethod,
  advancePaySlipFile,
  setAdvancePaySlipFile,
  saving,
  onSaveDraft,
  onConfirm,
  blockedMessage,
  fromPriceQuote,
  quotedTotal,
  onNavigateRequest,
}) {
  const line = form.RoomLines?.[0] || {
    AccommodationUnitId: BOOKING_ALL_UNITS_VALUE,
    BookingScope: "",
    RoomTypeId: "",
    StayPackageId: "",
    StayPackageMealOptionId: "",
    Quantity: 1,
    PhysicalRoomId: "",
  };
  const accommodationUnitId = line.AccommodationUnitId ?? BOOKING_ALL_UNITS_VALUE;
  const bookingScope = line.BookingScope ?? "";
  const roomTypeId = line.RoomTypeId ?? "";
  const showRoomType = Number(bookingScope) === STAY_PACKAGE_SCOPE.IndividualRoom;
  const scopeOptions = bookingScopeOptionsForUnit(accommodationUnitId).map((opt) => ({
    ...opt,
    label: Number(opt.value) === STAY_PACKAGE_SCOPE.IndividualRoom ? "Individual room" : opt.label,
  }));
  const roomTypeChoices = showRoomType ? roomTypeChoicesForLine(packages, accommodationUnitId) : new Map();
  const linePackage = packages.find((p) => String(p.id) === String(line.StayPackageId)) || selectedPackage;
  const inventoryKey = inventoryKeyFromLineFields({
    AccommodationUnitId: accommodationUnitId,
    BookingScope: bookingScope,
    RoomTypeId: roomTypeId,
  });
  const packageChoices = packages.filter((p) => !inventoryKey || packageInventoryKey(p) === inventoryKey);
  const mealOptions = activeMealOptions(linePackage);
  const mealOptionId = line.StayPackageMealOptionId || form.StayPackageMealOptionId;
  const selectedOpt = selectedMealOption(linePackage, mealOptionId);
  const charging = Number(linePackage?.chargingType ?? linePackage?.ChargingType);
  const nights = windowForPackage?.nights
    || (form.PackageDate && form.PackageDeparture
      ? Math.max(0, Math.round((new Date(form.PackageDeparture) - new Date(form.PackageDate)) / 86400000))
      : 0);
  const total = quoteTotal ?? form.Total;
  const advanceNum = Math.max(0, Number(advanceAmount) || 0);
  const balance = total != null ? Math.max(0, Number(total) - advanceNum) : null;

  const unitLabel = accommodationUnitId
    ? (unitSelectOptions.get(String(accommodationUnitId)) || linePackage?.accommodationUnitName || "Villa")
    : (form.PropertyId ? "All units" : "");
  const roomTypeName = roomTypeId
    ? (roomTypeChoices.get(String(roomTypeId)) || linePackage?.roomTypeName || "Room")
    : "";
  const assignedRoom = (roomsForLine(roomTypeId, 0, accommodationUnitId) || [])
    .find((r) => String(pick(r, "physicalRoomId", "PhysicalRoomId")) === String(line.PhysicalRoomId));
  const roomNumber = assignedRoom ? pick(assignedRoom, "roomNumber", "RoomNumber") : "";
  const roomReady = assignedRoom && pick(assignedRoom, "isAvailable", "IsAvailable") !== false;

  const steps = useMemo(() => {
    const done = [
      Boolean(form.PropertyId),
      Boolean(bookingScope),
      Boolean(line.StayPackageId) && (!showRoomType || Boolean(roomTypeId)),
      Boolean(String(form.GuestName || "").trim()),
      advanceNum > 0,
    ];
    return ["Property", "Villa / Unit", "Room & Package", "Guest", "Payment"].map((label, i) => ({
      n: i + 1,
      label,
      done: done[i],
    }));
  }, [form.PropertyId, form.GuestName, bookingScope, line.StayPackageId, showRoomType, roomTypeId, advanceNum]);

  const resetLead = (partial) => ({
    ...partial,
    StayPackageId: "",
    StayPackageMealOptionId: "",
    MealPlanId: "",
    Total: null,
  });

  const onProperty = (e) => {
    setScheduleTouched(true);
    setForm((f) => ({
      ...f,
      PropertyId: e.target.value,
      RoomLines: [{
        AccommodationUnitId: BOOKING_ALL_UNITS_VALUE,
        BookingScope: "",
        RoomTypeId: "",
        StayPackageId: "",
        StayPackageMealOptionId: "",
        Quantity: 1,
        PhysicalRoomId: "",
      }],
      StayPackageId: "",
      StayPackageMealOptionId: "",
      MealPlanId: "",
      Total: null,
    }));
  };

  const onUnit = (e) => {
    const unitId = e.target.value;
    setScheduleTouched(true);
    setForm((f) => resetLead({
      ...f,
      RoomLines: [{
        AccommodationUnitId: unitId,
        BookingScope: "",
        RoomTypeId: "",
        StayPackageId: "",
        StayPackageMealOptionId: "",
        Quantity: 1,
        PhysicalRoomId: "",
      }],
    }));
  };

  const onScope = (e) => {
    const scope = e.target.value;
    setScheduleTouched(true);
    setForm((f) => resetLead({
      ...f,
      RoomLines: [{
        ...line,
        AccommodationUnitId: accommodationUnitId,
        BookingScope: scope,
        RoomTypeId: Number(scope) === STAY_PACKAGE_SCOPE.IndividualRoom ? line.RoomTypeId : "",
        StayPackageId: "",
        StayPackageMealOptionId: "",
        PhysicalRoomId: "",
      }],
    }));
  };

  const onRoomType = (e) => {
    setScheduleTouched(true);
    setForm((f) => resetLead({
      ...f,
      RoomLines: [{
        ...line,
        AccommodationUnitId: accommodationUnitId,
        BookingScope: bookingScope,
        RoomTypeId: e.target.value,
        StayPackageId: "",
        StayPackageMealOptionId: "",
        PhysicalRoomId: "",
      }],
    }));
  };

  const onPackage = (e) => {
    const pkg = packages.find((p) => String(p.id) === String(e.target.value));
    const auto = (activeMealOptions(pkg).length === 1) ? activeMealOptions(pkg)[0] : null;
    const fromPkg = lineSelectionFromPackage(pkg);
    setScheduleTouched(true);
    setForm((f) => ({
      ...f,
      StayPackageId: e.target.value,
      StayPackageMealOptionId: auto ? String(auto.id) : "",
      MealPlanId: auto ? String(auto.mealPlanId) : "",
      Total: null,
      DurationHours: pkg?.minimumHours || f.DurationHours || 1,
      RoomLines: [{
        ...line,
        ...fromPkg,
        StayPackageId: e.target.value,
        StayPackageMealOptionId: auto ? String(auto.id) : "",
        PhysicalRoomId: "",
        RoomTypeId: fromPkg.RoomTypeId || (pkg?.roomTypeId ? String(pkg.roomTypeId) : line.RoomTypeId),
        Quantity: line.Quantity || 1,
      }],
    }));
  };

  const onMeal = (e) => {
    const optionId = e.target.value;
    setScheduleTouched(true);
    setForm((f) => {
      const next = [...(f.RoomLines.length ? f.RoomLines : [line])];
      next[0] = { ...line, StayPackageMealOptionId: optionId };
      return {
        ...f,
        RoomLines: next,
        StayPackageMealOptionId: optionId,
        MealPlanId: String(selectedMealOption(linePackage, optionId)?.mealPlanId || ""),
        Total: null,
      };
    });
  };

  const pressKey = (key) => {
    if (key === "enter") {
      setAdvanceOn(Number(advanceAmount) > 0);
      return;
    }
    setAdvanceAmount((prev) => {
      const raw = String(prev || "");
      const next = `${raw}${key}`.replace(/^0+(?=\d)/, "");
      return next.slice(0, 12);
    });
    setAdvanceOn(true);
  };

  const arrival = charging === STAY_PACKAGE_CHARGING.Hourly
    ? String(form.PackageStart || "").slice(0, 10)
    : form.PackageDate;
  const setArrival = (value) => {
    setScheduleTouched(true);
    if (charging === STAY_PACKAGE_CHARGING.Hourly) {
      const time = String(form.PackageStart || "T10:00").slice(10) || "T10:00";
      setForm((f) => ({ ...f, PackageStart: `${value}${time.startsWith("T") ? time : "T10:00"}`, Total: null }));
      return;
    }
    setForm((f) => {
      const dep = String(f.PackageDeparture || "").slice(0, 10);
      let nextDep = dep;
      if (!dep || dep <= value) {
        nextDep = toDateOnlyInput(addDays(parseIso(value), 1));
      }
      return { ...f, PackageDate: value, PackageDeparture: nextDep, Total: null };
    });
  };

  const setDeparture = (value) => {
    setScheduleTouched(true);
    const arr = String(form.PackageDate || arrival || "").slice(0, 10);
    const safe = arr && value <= arr ? toDateOnlyInput(addDays(parseIso(arr), 1)) : value;
    setForm((f) => ({ ...f, PackageDeparture: safe, Total: null }));
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", lg: "row" },
        gap: 2,
        width: "100%",
      }}
    >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
            <IconButton
              aria-label="Back to bookings"
              onClick={() => onNavigateRequest?.("/hotel-reservation/bookings/")}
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
            <Typography variant="body2" color="text.secondary" fontWeight={700}>
              Bookings list
            </Typography>
          </Stack>
          <Typography variant="h4" fontWeight={800} sx={{ color: INK, letterSpacing: -0.4, mb: 2 }}>
            New Booking
          </Typography>

          <Stack direction="row" alignItems="flex-start" sx={{ mb: 2.5, px: { xs: 0, md: 1 } }}>
            {steps.map((step, i) => (
              <Box key={step.label} sx={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", position: "relative" }}>
                {i < steps.length - 1 ? (
                  <Box
                    sx={{
                      position: "absolute",
                      top: 15,
                      left: "50%",
                      width: "100%",
                      height: 3,
                      borderRadius: 2,
                      bgcolor: step.done ? BLUE : "#E2E8F0",
                    }}
                  />
                ) : null}
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    zIndex: 1,
                    bgcolor: step.done ? BLUE : "#E5EAF1",
                    color: step.done ? "#fff" : "#94A3B8",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: 14,
                  }}
                >
                  {step.n}
                </Box>
                <Typography
                  variant="caption"
                  sx={{ mt: 0.6, fontWeight: 700, color: step.done ? BLUE : "#94A3B8", textAlign: "center", fontSize: 12 }}
                >
                  {step.label}
                </Typography>
              </Box>
            ))}
          </Stack>

          {fromPriceQuote ? (
            <Typography variant="body2" sx={{ mb: 1.5, color: MUTED }}>
              Loaded from a price quote{quotedTotal != null ? ` · quoted ${lkr(quotedTotal)}` : ""}. Totals are re-checked in the summary.
            </Typography>
          ) : null}
          {blockedMessage ? (
            <Typography variant="body2" sx={{ mb: 1.5, color: "#B45309", fontWeight: 700 }}>
              {blockedMessage}
            </Typography>
          ) : null}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr" },
              gap: 1.5,
              mb: 1.5,
            }}
          >
            <TouchSelect icon={ApartmentOutlinedIcon} label="Property" value={form.PropertyId} onChange={onProperty} placeholder="Select property" disabled={!properties.length}>
              <MenuItem value="">Select property</MenuItem>
              {properties.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>
              ))}
            </TouchSelect>
            <TouchSelect
              icon={HolidayVillageOutlinedIcon}
              label="Villa / Unit"
              value={accommodationUnitId}
              onChange={onUnit}
              disabled={!form.PropertyId}
              placeholder="Select unit"
              allowEmpty
            >
              <MenuItem value={BOOKING_ALL_UNITS_VALUE}>All units / Entire property</MenuItem>
              {Array.from(unitSelectOptions, ([id, label]) => (
                <MenuItem key={id} value={id}>{label}</MenuItem>
              ))}
            </TouchSelect>
            <TouchSelect
              icon={MeetingRoomOutlinedIcon}
              label="Stay"
              value={bookingScope}
              onChange={onScope}
              disabled={!form.PropertyId}
              placeholder="Select stay"
            >
              <MenuItem value="">Select stay</MenuItem>
              {scopeOptions.map((opt) => (
                <MenuItem key={opt.value} value={String(opt.value)}>{opt.label}</MenuItem>
              ))}
            </TouchSelect>

            {showRoomType ? (
              <TouchSelect icon={KingBedOutlinedIcon} label="Room type" value={roomTypeId} onChange={onRoomType} disabled={!bookingScope} placeholder="Select room type">
                <MenuItem value="">Select room type</MenuItem>
                {Array.from(roomTypeChoices, ([id, name]) => (
                  <MenuItem key={id} value={id}>{name}</MenuItem>
                ))}
              </TouchSelect>
            ) : (
              <Box sx={{ ...fieldCardSx, opacity: 0.7 }}>
                <FieldLabel icon={KingBedOutlinedIcon}>Room type</FieldLabel>
                <Typography fontWeight={800} sx={{ color: bookingScope ? INK : "#94A3B8" }}>
                  {stayLabel(bookingScope) || "Select stay first"}
                </Typography>
              </Box>
            )}

            <TouchSelect
              icon={CardGiftcardOutlinedIcon}
              label="Package"
              value={line.StayPackageId || ""}
              onChange={onPackage}
              disabled={!inventoryKey}
              placeholder="Select package"
            >
              <MenuItem value="">Select package</MenuItem>
              {packageChoices.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>{packageCompactLabel(p)}</MenuItem>
              ))}
            </TouchSelect>

            {mealOptions.length > 1 ? (
              <TouchSelect icon={RestaurantOutlinedIcon} label="Meal option" value={String(mealOptionId || "")} onChange={onMeal} placeholder="Select meal">
                <MenuItem value="">Select meal option</MenuItem>
                {mealOptions.map((o) => (
                  <MenuItem key={o.id} value={String(o.id)}>
                    {o.mealPlanName} · {money(o.unitPrice)}
                  </MenuItem>
                ))}
              </TouchSelect>
            ) : (
              <Box sx={fieldCardSx}>
                <FieldLabel icon={RestaurantOutlinedIcon}>Meal option</FieldLabel>
                <Typography fontWeight={800} noWrap sx={{ color: selectedOpt?.mealPlanName ? INK : "#94A3B8" }}>
                  {selectedOpt?.mealPlanName || (line.StayPackageId ? "Included" : "Select package")}
                </Typography>
              </Box>
            )}
          </Box>

          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 1.5,
              alignItems: "stretch",
              mb: 1.5,
              "& > *": { flex: "1 1 200px" },
            }}
          >
            <DateCard
              icon={CalendarMonthOutlinedIcon}
              label="Arrival"
              value={arrival}
              onChange={(e) => setArrival(e.target.value)}
            />
            {charging === STAY_PACKAGE_CHARGING.Hourly ? (
              <StepperField
                icon={NightsStayOutlinedIcon}
                label="Hours"
                value={form.DurationHours}
                min={linePackage?.minimumHours || 1}
                max={72}
                onChange={(n) => {
                  setScheduleTouched(true);
                  setForm((f) => ({ ...f, DurationHours: n }));
                }}
              />
            ) : charging === STAY_PACKAGE_CHARGING.FixedTimeSlot ? (
              <Box sx={{ ...fieldCardSx, alignSelf: "center", minHeight: 56, px: 2 }}>
                <Typography fontWeight={800} sx={{ color: BLUE, whiteSpace: "nowrap" }}>
                  {windowForPackage ? "Fixed slot" : "Select date"}
                </Typography>
              </Box>
            ) : (
              <>
                <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", justifyContent: "center", color: MUTED, fontWeight: 700, flex: "0 0 24px !important" }}>—</Box>
                <DateCard
                  icon={CalendarMonthOutlinedIcon}
                  label="Departure"
                  value={form.PackageDeparture}
                  onChange={(e) => setDeparture(e.target.value)}
                />
                <Box sx={{ ...fieldCardSx, alignItems: "center", justifyContent: "center", minWidth: 110, borderColor: "#BFDBFE", bgcolor: "#F8FBFF" }}>
                  <NightsStayOutlinedIcon sx={{ color: BLUE, fontSize: 18, mb: 0.25 }} />
                  <Typography fontWeight={800} sx={{ color: BLUE, whiteSpace: "nowrap" }}>
                    {nights ? `${nights} night${nights === 1 ? "" : "s"}` : "Nights"}
                  </Typography>
                </Box>
              </>
            )}
            <StepperField
              icon={KingBedOutlinedIcon}
              label="Quantity"
              value={line.Quantity || 1}
              min={1}
              disabled={!showRoomType}
              onChange={(n) => {
                setScheduleTouched(true);
                setForm((f) => {
                  const next = [...(f.RoomLines.length ? f.RoomLines : [line])];
                  next[0] = { ...line, Quantity: n };
                  return { ...f, RoomLines: next };
                });
              }}
            />
            <StepperField
              icon={PeopleAltOutlinedIcon}
              label="Guests"
              value={form.Adults}
              min={1}
              max={30}
              onChange={(n) => setForm((f) => ({ ...f, Adults: String(n) }))}
            />
          </Box>

          {showRoomType && line.StayPackageId ? (
            <Box sx={{ mb: 1.5, maxWidth: 420 }}>
              <TouchSelect
                icon={MeetingRoomOutlinedIcon}
                label="Room number"
                value={line.PhysicalRoomId || ""}
                onChange={(e) => setForm((f) => {
                  const next = [...(f.RoomLines.length ? f.RoomLines : [line])];
                  next[0] = { ...line, PhysicalRoomId: e.target.value };
                  return { ...f, RoomLines: next };
                })}
                placeholder="Assign at check-in"
              >
                <MenuItem value="">Assign at check-in</MenuItem>
                {roomsForLine(roomTypeId, 0, accommodationUnitId).map((r) => {
                  const pid = String(pick(r, "physicalRoomId", "PhysicalRoomId"));
                  const avail = pick(r, "isAvailable", "IsAvailable");
                  const reason = pick(r, "unavailableReason", "UnavailableReason");
                  return (
                    <MenuItem key={pid} value={pid} disabled={avail === false}>
                      {pick(r, "roomNumber", "RoomNumber")}
                      {avail === false && reason ? ` — ${reason}` : ""}
                    </MenuItem>
                  );
                })}
              </TouchSelect>
            </Box>
          ) : null}

          <Box sx={{ ...fieldCardSx, minHeight: 0, p: 2, mb: 2 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.25 }}>
              <PeopleAltOutlinedIcon sx={{ color: BLUE }} />
              <Typography fontWeight={800} sx={{ color: INK }}>Guest</Typography>
            </Stack>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1.1fr 0.9fr 1.2fr" }, gap: 1.5 }}>
              <Box>
                <Typography variant="caption" fontWeight={700} sx={{ color: MUTED }}>Name *</Typography>
                <Autocomplete
                  freeSolo
                  options={guestOptions}
                  getOptionLabel={(o) => (typeof o === "string" ? o : o.guestName || o.GuestName || "")}
                  inputValue={form.GuestName}
                  onInputChange={(_, v, reason) => {
                    setForm((f) => ({
                      ...f,
                      GuestName: v,
                      GuestProfileId: reason === "input" ? null : f.GuestProfileId,
                    }));
                    if (reason === "input") setCreateGuestProfile(true);
                    searchGuests(v);
                  }}
                  onChange={(_, v) => {
                    if (v && typeof v === "object") {
                      const pid = v.guestProfileId ?? v.GuestProfileId ?? null;
                      setForm((f) => ({
                        ...f,
                        GuestName: v.guestName || v.GuestName || "",
                        GuestPhone: v.guestPhone || v.GuestPhone || "",
                        GuestEmail: v.guestEmail || v.GuestEmail || "",
                        GuestProfileId: pid,
                      }));
                      setCreateGuestProfile(!pid);
                    }
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      variant="standard"
                      placeholder="Guest name"
                      InputProps={{ ...params.InputProps, disableUnderline: true }}
                      sx={{ "& input": { fontWeight: 800, fontSize: 16, py: 0.75 } }}
                    />
                  )}
                />
              </Box>
              <Box>
                <Typography variant="caption" fontWeight={700} sx={{ color: MUTED }}>Phone *</Typography>
                <TextField
                  fullWidth
                  variant="standard"
                  placeholder="077 123 4567"
                  value={form.GuestPhone}
                  onChange={(e) => setForm((f) => ({ ...f, GuestPhone: e.target.value }))}
                  InputProps={{ disableUnderline: true }}
                  sx={{ "& input": { fontWeight: 800, fontSize: 16, py: 0.75 } }}
                />
              </Box>
              <Box>
                <Typography variant="caption" fontWeight={700} sx={{ color: MUTED }}>Email *</Typography>
                <TextField
                  fullWidth
                  variant="standard"
                  placeholder="name@email.com"
                  value={form.GuestEmail}
                  onChange={(e) => setForm((f) => ({ ...f, GuestEmail: e.target.value }))}
                  InputProps={{ disableUnderline: true }}
                  sx={{ "& input": { fontWeight: 800, fontSize: 16, py: 0.75 } }}
                />
              </Box>
            </Box>
          </Box>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
            <Button
              startIcon={<ArrowBackIcon />}
              onClick={() => onNavigateRequest?.("/hotel-reservation/bookings/")}
              sx={{
                minHeight: 52,
                px: 2.5,
                borderRadius: 2.5,
                color: INK,
                bgcolor: "#fff",
                border: "1px solid #E2E8F0",
                fontWeight: 800,
                textTransform: "none",
              }}
            >
              Back
            </Button>
            <Button
              variant="outlined"
              startIcon={<SaveOutlinedIcon />}
              disabled={saving}
              onClick={onSaveDraft}
              sx={{
                minHeight: 52,
                px: 2.5,
                borderRadius: 2.5,
                fontWeight: 800,
                textTransform: "none",
                borderColor: "#BFDBFE",
                color: BLUE,
              }}
            >
              Save Draft
            </Button>
            <Button
              variant="contained"
              startIcon={<CheckCircleOutlineIcon />}
              disabled={saving}
              onClick={onConfirm}
              sx={{
                minHeight: 52,
                px: 3,
                borderRadius: 2.5,
                fontWeight: 800,
                textTransform: "none",
                bgcolor: BLUE,
                boxShadow: "none",
                "&:hover": { bgcolor: "#1D4ED8", boxShadow: "none" },
              }}
            >
              {saving ? "Saving…" : "Confirm Booking"}
            </Button>
          </Stack>
        </Box>

        <Box
          sx={{
            width: { xs: "100%", lg: 360 },
            flexShrink: 0,
            bgcolor: "#fff",
            borderRadius: 3.5,
            border: "1px solid #E6EBF2",
            boxShadow: "0 10px 30px rgba(15,23,42,0.06)",
            p: 2,
            alignSelf: "flex-start",
            position: { lg: "sticky" },
            top: { lg: 16 },
          }}
        >
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <CalendarMonthOutlinedIcon sx={{ color: BLUE }} />
              <Typography fontWeight={800}>Booking Summary</Typography>
            </Stack>
            <Box
              sx={{
                px: 1,
                py: 0.35,
                borderRadius: 2,
                bgcolor: roomReady ? "#DCFCE7" : "#F1F5F9",
                color: roomReady ? "#15803D" : MUTED,
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              {roomReady ? "Ready room" : "New"}
            </Box>
          </Stack>

          <Typography fontWeight={800} sx={{ fontSize: 16 }}>
            {[unitLabel, roomNumber ? `Room ${roomNumber}` : null].filter(Boolean).join(" • ") || "Select a stay"}
          </Typography>
          <Typography variant="body2" sx={{ color: MUTED, mb: 1 }}>
            {roomTypeName || (linePackage ? packageCompactLabel(linePackage) : "") || "Room & package"}
          </Typography>

          <SummaryRow icon={CardGiftcardOutlinedIcon} label="Package" value={linePackage ? packageCompactLabel(linePackage) : ""} />
          <SummaryRow icon={RestaurantOutlinedIcon} label="Meal option" value={selectedOpt?.mealPlanName || mealSelections?.[0]?.name} />
          <SummaryRow
            icon={CalendarMonthOutlinedIcon}
            label="Stay"
            value={arrival && (charging === STAY_PACKAGE_CHARGING.Nightly || !charging)
              ? `${prettyDate(arrival)} – ${prettyDate(form.PackageDeparture)}`
              : prettyDate(arrival)}
          />
          <SummaryRow
            icon={NightsStayOutlinedIcon}
            label={charging === STAY_PACKAGE_CHARGING.Hourly ? "Hours" : "Nights"}
            value={charging === STAY_PACKAGE_CHARGING.Hourly
              ? `${form.DurationHours || 0} hour${Number(form.DurationHours) === 1 ? "" : "s"}`
              : (nights ? `${nights} night${nights === 1 ? "" : "s"}` : "")}
          />
          <SummaryRow
            icon={PeopleAltOutlinedIcon}
            label="Guests"
            value={form.Adults ? `${form.Adults} adult${Number(form.Adults) === 1 ? "" : "s"}` : ""}
          />

          <Box sx={{ mt: 1.25, p: 1.25, borderRadius: 2, bgcolor: "#E8F1FF" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography fontWeight={800} color={BLUE}>Total</Typography>
              <Typography fontWeight={800} sx={{ fontSize: 20 }}>{lkr(total)}</Typography>
            </Stack>
          </Box>
          <Stack direction="row" justifyContent="space-between" sx={{ px: 0.5, py: 1 }}>
            <Typography variant="body2" sx={{ color: MUTED }}>Advance (Deposit)</Typography>
            <Typography variant="body2" fontWeight={700}>{lkr(advanceNum || 0)}</Typography>
          </Stack>
          <Box sx={{ mb: 1.5, p: 1.25, borderRadius: 2, bgcolor: "#DCFCE7" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography fontWeight={800} sx={{ color: "#15803D" }}>Balance</Typography>
              <Typography fontWeight={800} sx={{ color: "#15803D", fontSize: 18 }}>
                {balance != null ? lkr(balance) : "—"}
              </Typography>
            </Stack>
          </Box>

          <Typography variant="caption" fontWeight={700} sx={{ color: MUTED }}>Advance Amount</Typography>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ border: "1px solid #E2E8F0", borderRadius: 2, px: 1.5, py: 1, mb: 1.25 }}>
            <Typography fontWeight={800}>{advanceNum ? lkr(advanceNum) : "LKR 0"}</Typography>
            <IconButton
              size="small"
              aria-label="Clear advance"
              onClick={() => {
                setAdvanceAmount("");
                setAdvanceOn(false);
              }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>

          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 1 }}>
            {KEYS.map((key) => (
              <Button
                key={key}
                onClick={() => pressKey(key)}
                sx={{
                  minHeight: 58,
                  borderRadius: 2.25,
                  fontSize: key === "enter" ? 16 : 22,
                  fontWeight: 800,
                  textTransform: "none",
                  color: key === "enter" ? "#fff" : INK,
                  bgcolor: key === "enter" ? BLUE : "#fff",
                  border: "1px solid #E6EBF2",
                  boxShadow: "0 1px 2px rgba(15,23,42,0.06)",
                  "&:hover": { bgcolor: key === "enter" ? "#1D4ED8" : "#F8FAFC" },
                }}
              >
                {key === "enter" ? "Enter" : key}
              </Button>
            ))}
          </Box>

          <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mt: 1.25 }}>
            {Object.entries(PAYMENT_METHOD_LABEL).map(([value, label]) => {
              const selected = Number(advanceMethod) === Number(value);
              return (
                <Button
                  key={value}
                  size="small"
                  onClick={() => {
                    setAdvanceMethod(Number(value));
                    if (Number(value) !== PAYMENT_METHOD.BankTransfer) setAdvancePaySlipFile(null);
                  }}
                  sx={{
                    minHeight: 36,
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: 800,
                    fontSize: 12,
                    color: selected ? "#fff" : MUTED,
                    bgcolor: selected ? NAVY : "#F8FAFC",
                    border: "1px solid #E2E8F0",
                  }}
                >
                  {label}
                </Button>
              );
            })}
          </Stack>
          {Number(advanceMethod) === PAYMENT_METHOD.BankTransfer ? (
            <Box sx={{ mt: 1.25 }}>
              <PaySlipUploadField
                file={advancePaySlipFile}
                fileName={advancePaySlipFile?.name}
                required
                disabled={saving}
                onChange={setAdvancePaySlipFile}
              />
            </Box>
          ) : null}
        </Box>
    </Box>
  );
}

export default function HotelReservationBookingEdit() {
  const router = useRouter();
  const id = router.query.id ? Number(router.query.id) : 0;
  const { navigate, create, update, permissionsLoading } = IsPermissionEnabled(CATEGORY.booking);
  const [properties, setProperties] = useState([]);
  const [mealPlans, setMealPlans] = useState([]);
  const [mealPlansWithMeals, setMealPlansWithMeals] = useState([]);
  const [mealsMaster, setMealsMaster] = useState([]);
  const [packages, setPackages] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [guestOptions, setGuestOptions] = useState([]);
  const [quote, setQuote] = useState(null);
  const [priceLines, setPriceLines] = useState([]);
  const [repriceOpen, setRepriceOpen] = useState(false);
  const [repricePreview, setRepricePreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [fromPriceQuote, setFromPriceQuote] = useState(false);
  const [quotedTotal, setQuotedTotal] = useState(null);
  const [showAnotherRoom, setShowAnotherRoom] = useState(false);
  const [advanceOn, setAdvanceOn] = useState(false);
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [advanceMethod, setAdvanceMethod] = useState(PAYMENT_METHOD.Cash);
  const [advanceRef, setAdvanceRef] = useState("");
  const [advancePaySlipFile, setAdvancePaySlipFile] = useState(null);
  const [showNotes, setShowNotes] = useState(false);
  const [priceBreakdownOpen, setPriceBreakdownOpen] = useState(false);
  const advanceClientRef = useRef(clientRef());
  const quoteRequestRef = useRef(0);
  const propertyRoomsRequestRef = useRef(0);
  const [propertyPhysicalRooms, setPropertyPhysicalRooms] = useState([]);

  const [createGuestProfile, setCreateGuestProfile] = useState(true);

  const [form, setForm] = useState({
    BookingKind: BOOKING_KIND.RoomStay,
    PropertyId: "",
    MealPlanId: "",
    Basis: PRICING_BASIS.Night,
    Units: 1,
    CheckIn: todayPlus(0),
    CheckOut: todayPlus(1),
    Adults: "2",
    Children: "0",
    GuestName: "",
    GuestPhone: "",
    GuestEmail: "",
    GuestProfileId: null,
    Notes: "",
    Status: BOOKING_STATUS.Draft,
    BookingNo: "",
    Total: null,
    RoomLines: [emptyRoomLine()],
    OccupationMode: OCCUPATION_MODE.StayPackage,
    StayPackageId: "",
    StayPackageMealOptionId: "",
    PackageName: "",
    ChargingTypeSnapshot: "",
    AgreedRate: "",
    PackageDate: todayPlus(0),
    PackageDeparture: todayPlus(1),
    PackageStart: `${todayPlus(0)}T10:00`,
    DurationHours: 4,
    PackageRoomQuantity: 1,
    LoadedCheckIn: "",
    LoadedCheckOut: "",
  });
  const [scheduleTouched, setScheduleTouched] = useState(false);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [pendingLeaveHref, setPendingLeaveHref] = useState("");

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const isRoomStay = Number(form.BookingKind) === BOOKING_KIND.RoomStay;
  const isPackage = Number(form.OccupationMode) === OCCUPATION_MODE.StayPackage;
  const nights = useMemo(
    () => (isRoomStay ? nightCount(form.CheckIn, form.CheckOut) : Number(form.Units) || 0),
    [form.CheckIn, form.CheckOut, form.Units, isRoomStay],
  );
  const hdr = useMemo(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  useEffect(() => {
    if (!navigate || !form.PropertyId) {
      setPackages([]);
      return;
    }
    const q = new URLSearchParams({ propertyId: String(form.PropertyId) });
    fetch(`${BASE_URL}/HotelReservationStayPackage/GetActiveStayPackages?${q}`, { headers: hdr })
      .then((r) => r.json())
      .then((d) => setPackages(apiOk(d) ? d.result || d.Result || [] : []))
      .catch(() => setPackages([]));
  }, [navigate, form.PropertyId, hdr]);

  useEffect(() => {
    if (!form.PropertyId) {
      setPropertyPhysicalRooms([]);
      return;
    }
    const req = ++propertyRoomsRequestRef.current;
    fetch(`${BASE_URL}/HotelReservationPhysicalRoom/GetPhysicalRoomsByProperty?propertyId=${form.PropertyId}`, { headers: hdr })
      .then((r) => r.json())
      .then((d) => {
        if (req !== propertyRoomsRequestRef.current) return;
        setPropertyPhysicalRooms(apiOk(d) ? d.result || d.Result || [] : []);
      })
      .catch(() => {
        if (req === propertyRoomsRequestRef.current) setPropertyPhysicalRooms([]);
      });
  }, [form.PropertyId, hdr]);

  const selectedProperty = properties.find((p) => String(p.id) === String(form.PropertyId));
  const preserveUnitId = useMemo(() => {
    for (const line of form.RoomLines || []) {
      if (line.AccommodationUnitId) return Number(line.AccommodationUnitId);
      const pkg = packages.find((p) => String(p.id) === String(line.StayPackageId));
      if (pkg?.accommodationUnitId) return Number(pkg.accommodationUnitId);
    }
    return 0;
  }, [form.RoomLines, packages]);
  const { units: accommodationUnits } = usePhysicalRoomLookups(form.PropertyId, { preserveUnitId });
  const selectedPackageId = form.RoomLines?.[0]?.StayPackageId || form.StayPackageId;
  const selectedPackage = useMemo(() => packages.find((p) => String(p.id) === String(selectedPackageId))
    || (isPackage && form.StayPackageId ? {
      id: Number(form.StayPackageId),
      name: form.PackageName || "Stay package",
      chargingType: Number(form.ChargingTypeSnapshot) || STAY_PACKAGE_CHARGING.FixedTimeSlot,
      inventoryScope: Number(form.BookingKind) === BOOKING_KIND.WholeProperty
        ? STAY_PACKAGE_SCOPE.WholeProperty
        : STAY_PACKAGE_SCOPE.IndividualRoom,
      roomTypeId: form.RoomLines[0]?.RoomTypeId,
      roomTypeName: "",
      mealPlanId: form.MealPlanId,
      mealPlanName: "",
      slotStart: toDateTimeLocal(form.LoadedCheckIn || form.CheckIn).slice(11, 16),
      slotEnd: toDateTimeLocal(form.LoadedCheckOut || form.CheckOut).slice(11, 16),
      checkInTime: toDateTimeLocal(form.LoadedCheckIn || form.CheckIn).slice(11, 16),
      checkOutTime: toDateTimeLocal(form.LoadedCheckOut || form.CheckOut).slice(11, 16),
      nightlyRate: form.AgreedRate,
      packagePrice: form.AgreedRate,
      hourlyRate: form.AgreedRate,
      minimumHours: 1,
    } : null), [packages, selectedPackageId, isPackage, form]);
  const livePackage = packages.find((p) => String(p.id) === String(selectedPackageId));
  const computedWindow = useMemo(() => !isPackage ? null : (livePackage
    ? packageWindow(livePackage, form)
    : (form.LoadedCheckIn && form.LoadedCheckOut
      ? {
          start: withSeconds(toDateTimeLocal(form.LoadedCheckIn)),
          end: withSeconds(toDateTimeLocal(form.LoadedCheckOut)),
          hours: Number(form.DurationHours) || null,
          nights: Number(form.Units) || null,
          charging: Number(form.ChargingTypeSnapshot),
        }
      : null)), [isPackage, livePackage, form]);
  const windowForPackage = useMemo(() => id && !scheduleTouched && isPackage && form.LoadedCheckIn && form.LoadedCheckOut
    ? {
        start: withSeconds(toDateTimeLocal(form.LoadedCheckIn)),
        end: withSeconds(toDateTimeLocal(form.LoadedCheckOut)),
        hours: Number(form.DurationHours) || null,
        nights: Number(form.Units) || null,
        charging: Number(form.ChargingTypeSnapshot || selectedPackage?.chargingType),
      }
    : computedWindow, [id, scheduleTouched, isPackage, form, selectedPackage, computedWindow]);
  const packageScope = isPackage ? Number(selectedPackage?.inventoryScope) : 0;
  const wholePackage = isPackage && packageScope === STAY_PACKAGE_SCOPE.WholeProperty;
  const wholeUnitPackage = isPackage && packageScope === STAY_PACKAGE_SCOPE.WholeUnit;
  const exclusivePackage = wholePackage || wholeUnitPackage;
  const mealSelections = isPackage ? packageMealSelections(
    exclusivePackage ? [form.RoomLines[0] || {}] : form.RoomLines,
    packages, selectedPackage, form.StayPackageMealOptionId, Boolean(id && !scheduleTouched),
  ) : [];
  const selectedMealsComplete = mealSelections.length > 0 && mealSelections.every((m) => m.selected);

  const unitSelectOptions = useMemo(() => {
    const map = new Map();
    accommodationUnits.forEach((u) => map.set(String(u.id), formatAccommodationUnitOption(u)));
    packages.forEach((p) => {
      if (p.accommodationUnitId && !map.has(String(p.accommodationUnitId))) {
        map.set(String(p.accommodationUnitId), p.accommodationUnitName || `Unit ${p.accommodationUnitId}`);
      }
    });
    return map;
  }, [accommodationUnits, packages]);

  const packageInventoryLines = useMemo(() => {
    if (!isPackage) return [];
    const physicalRooms = pick(availability, "physicalRooms", "PhysicalRooms") || [];
    const lines = wholePackage ? form.RoomLines.slice(0, 1) : form.RoomLines;
    return lines
      .filter((line) => line.StayPackageId || line.BookingScope || line.RoomTypeId)
      .map((line, idx) => {
        const pkg = packages.find((p) => String(p.id) === String(line.StayPackageId));
        const fields = resolveLineInventoryFields(line, pkg);
        const scope = Number(fields.BookingScope);
        const parts = [];
        if (form.RoomLines.length > 1) parts.push(`Line ${idx + 1}`);
        const unitLabel = fields.AccommodationUnitId
          ? (unitSelectOptions.get(String(fields.AccommodationUnitId)) || pkg?.accommodationUnitName || "Unit")
          : null;
        if (unitLabel) parts.push(unitLabel);
        if (scope === STAY_PACKAGE_SCOPE.WholeProperty) parts.push("Entire property");
        else if (scope === STAY_PACKAGE_SCOPE.WholeUnit) parts.push("Entire unit");
        if (scope === STAY_PACKAGE_SCOPE.IndividualRoom && fields.RoomTypeId) {
          const rt = pkg?.roomTypeName || roomTypeChoicesForLine(packages, fields.AccommodationUnitId).get(String(fields.RoomTypeId));
          if (rt) parts.push(rt);
        }
        if (pkg) parts.push(packageDisplayName(pkg));
        const physical = line.PhysicalRoomId
          ? pick(
            physicalRooms.find((r) => String(pick(r, "physicalRoomId", "PhysicalRoomId")) === String(line.PhysicalRoomId)),
            "roomNumber",
            "RoomNumber",
          )
          : null;
        if (physical) parts.push(physical);
        return parts.join(" · ");
      });
  }, [isPackage, wholePackage, form.RoomLines, packages, unitSelectOptions, availability]);

  useEffect(() => {
    if (!isPackage || !windowForPackage || (id && !scheduleTouched)) return;
    setForm((f) => {
      if (f.CheckIn === windowForPackage.start && f.CheckOut === windowForPackage.end) return f;
      return {
        ...f,
        CheckIn: windowForPackage.start,
        CheckOut: windowForPackage.end,
        BookingKind: wholePackage ? BOOKING_KIND.WholeProperty : wholeUnitPackage ? BOOKING_KIND.WholeUnit : BOOKING_KIND.RoomStay,
      };
    });
  }, [isPackage, windowForPackage, id, scheduleTouched, exclusivePackage]);
  const pricingMode = pick(selectedProperty, "pricingMode", "PricingMode");
  const supportsRoomStay = pick(availability, "supportsRoomStay", "SupportsRoomStay");
  const supportsWhole = pick(availability, "supportsWholeProperty", "SupportsWholeProperty");
  const showKindSelector =
    (supportsRoomStay !== false && supportsWhole === true) ||
    (pricingMode === PRICING_MODE.Fixed && (supportsRoomStay || (pick(availability, "physicalRooms", "PhysicalRooms") || []).length > 0));

  useEffect(() => {
    if (!navigate) return;
    Promise.all([
      fetch(`${BASE_URL}/HotelReservationProperty/GetActiveProperties`, { headers: hdr }).then((r) => r.json()),
      fetch(`${BASE_URL}/HotelReservationMealPlan/GetActiveMealPlans`, { headers: hdr }).then((r) => r.json()),
      fetch(`${BASE_URL}/HotelReservationMealPlan/GetActiveMealPlansWithMeals`, { headers: hdr }).then((r) => r.json()),
      fetch(`${BASE_URL}/HotelReservationMeal/GetActiveMeals`, { headers: hdr }).then((r) => r.json()),
    ]).then(([p, mp, mpMeals, meals]) => {
      const props = p.result || p.Result || [];
      const plans = mp.result || mp.Result || [];
      setProperties(props);
      setMealPlans(plans);
      setMealPlansWithMeals(mpMeals.result || mpMeals.Result || []);
      setMealsMaster(meals.result || meals.Result || []);
      setForm((f) => {
        const next = { ...f };
        if (!id && !f.PropertyId && props.length === 1) next.PropertyId = String(props[0].id);
        if (!id && !f.MealPlanId && plans.length && Number(f.OccupationMode) !== OCCUPATION_MODE.StayPackage) {
          const bb = plans.find((x) => /bb|breakfast/i.test(`${x.name || ""} ${x.code || ""}`));
          next.MealPlanId = String((bb || plans[0]).id);
        }
        return next;
      });
    });
  }, [navigate, hdr, id]);

  const loadAvailability = useCallback(() => {
    const checkIn = isPackage ? windowForPackage?.start : form.CheckIn;
    const checkOut = isPackage ? windowForPackage?.end : form.CheckOut;
    if (!form.PropertyId || !checkIn || !checkOut || (!isRoomStay && !isPackage)) {
      setAvailability(null);
      return;
    }
    setAvailabilityLoading(true);
    const params = new URLSearchParams({
      PropertyId: form.PropertyId,
      CheckIn: checkIn,
      CheckOut: checkOut,
      ...(isPackage ? { ExactInterval: "true" } : {}),
      ...(id ? { ExcludeBookingId: String(id) } : {}),
    });
    fetch(`${BASE_URL}/HotelReservationBooking/GetBookingAvailability?${params}`, { headers: hdr })
      .then((r) => r.json())
      .then((d) => setAvailability(apiOk(d) ? d.result || d.Result : null))
      .finally(() => setAvailabilityLoading(false));
  }, [form.PropertyId, form.CheckIn, form.CheckOut, isRoomStay, isPackage, windowForPackage?.start, windowForPackage?.end, id, hdr]);

  useEffect(() => { loadAvailability(); }, [loadAvailability]);

  useEffect(() => {
    if (!selectedProperty || id || isPackage) return;
    const mode = pick(selectedProperty, "pricingMode", "PricingMode");
    setForm((f) => {
      const nextKind = Number(mode) === PRICING_MODE.Fixed ? BOOKING_KIND.WholeProperty : BOOKING_KIND.RoomStay;
      if (Number(f.BookingKind) === nextKind) return f;
      return { ...f, BookingKind: nextKind };
    });
  }, [selectedProperty, id, isPackage]);

  function buildPayload(confirmReprice, previewOnly, status) {
    const packageRows = (form.RoomLines || []).filter((l) => l.StayPackageId);
    const packageRooms = isPackage
      ? (exclusivePackage ? [] : (packageRows.length ? packageRows : form.RoomLines))
      : form.RoomLines;
    const filtered = packageRooms.filter((l) => (l.RoomTypeId || l.StayPackageId) && Number(l.Quantity) > 0);
    const roomLines = [];
    filtered.forEach((l) => {
      const pkg = packages.find((p) => String(p.id) === String(l.StayPackageId)) || selectedPackage;
      const qty = Math.max(1, Number(l.Quantity) || 1);
      for (let i = 0; i < qty; i++) {
        roomLines.push({
          RoomTypeId: Number(l.RoomTypeId || pkg?.roomTypeId),
          StayPackageId: l.StayPackageId ? Number(l.StayPackageId) : (form.StayPackageId ? Number(form.StayPackageId) : null),
          StayPackageMealOptionId: l.StayPackageMealOptionId ? Number(l.StayPackageMealOptionId) : null,
          Quantity: 1,
          Adults: form.Adults === "" ? null : Number(form.Adults),
          Children: form.Children === "" ? null : Number(form.Children),
          PhysicalRoomId: i === 0 && l.PhysicalRoomId ? Number(l.PhysicalRoomId) : null,
        });
      }
    });
    const leadOption = selectedMealOption(selectedPackage, exclusivePackage
      ? form.StayPackageMealOptionId
      : form.RoomLines[0]?.StayPackageMealOptionId);
    const mealPlanId = isPackage
      ? (leadOption?.mealPlanId || (id && !scheduleTouched ? form.MealPlanId : 0))
      : form.MealPlanId;
    const payload = {
      Id: id || null,
      BookingKind: isPackage
        ? (wholePackage ? BOOKING_KIND.WholeProperty : wholeUnitPackage ? BOOKING_KIND.WholeUnit : BOOKING_KIND.RoomStay)
        : Number(form.BookingKind),
      PropertyId: Number(form.PropertyId),
      MealPlanId: Number(mealPlanId) || 0,
      Basis: isPackage
        ? (windowForPackage?.charging === STAY_PACKAGE_CHARGING.Nightly ? PRICING_BASIS.Night : PRICING_BASIS.Hour)
        : isRoomStay ? PRICING_BASIS.Night : Number(form.Basis),
      Units: isPackage ? (windowForPackage?.nights || windowForPackage?.hours || 1) : isRoomStay ? nights || 1 : Number(form.Units) || 1,
      CheckIn: isPackage ? windowForPackage?.start : form.CheckIn,
      CheckOut: isPackage ? windowForPackage?.end : isRoomStay ? form.CheckOut : null,
      StayPackageId: isPackage ? Number(selectedPackage?.id || form.StayPackageId) || null : null,
      StayPackageMealOptionId: isPackage && exclusivePackage && form.StayPackageMealOptionId
        ? Number(form.StayPackageMealOptionId)
        : null,
      DurationHours: isPackage ? windowForPackage?.hours : null,
      Adults: form.Adults === "" ? null : Number(form.Adults),
      Children: form.Children === "" ? null : Number(form.Children),
      GuestName: form.GuestName,
      GuestPhone: form.GuestPhone || null,
      GuestEmail: form.GuestEmail || null,
      GuestProfileId: form.GuestProfileId ? Number(form.GuestProfileId) : null,
      CreateGuestProfile: !form.GuestProfileId && createGuestProfile,
      Notes: form.Notes || null,
      Status: status ?? Number(form.Status),
      RoomLines: isPackage ? (exclusivePackage ? [] : roomLines) : isRoomStay ? roomLines : null,
      ConfirmReprice: !!confirmReprice,
      PreviewOnly: !!previewOnly,
    };
    if (!id && !previewOnly && advanceOn && Number(advanceAmount) > 0) {
      payload.AdvanceAmount = Number(advanceAmount);
      payload.AdvancePaymentMethod = Number(advanceMethod);
      payload.AdvancePaymentReference = advanceRef || null;
      payload.AdvancePaySlipUrl = null;
      payload.AdvanceClientReference = advanceClientRef.current;
    }
    return payload;
  }

  const refreshQuote = useCallback(() => {
    const requestVersion = ++quoteRequestRef.current;
    setQuote(null);
    if (!form.PropertyId) return;
    if (isPackage) {
      if (!windowForPackage || !(selectedPackage || form.StayPackageId)) return;
      if (!(id && !scheduleTouched) && !selectedMealsComplete) return;
    } else if (!form.MealPlanId || !form.CheckIn) return;
    if (isRoomStay && !isPackage && (!form.CheckOut || nights < 1)) return;
    const payload = buildPayload(false, true, BOOKING_STATUS.Confirmed);
    if ((isRoomStay || (isPackage && !exclusivePackage)) && !(payload.RoomLines || []).length) {
      setQuote(null);
      return;
    }
    fetch(`${BASE_URL}/HotelReservationBooking/SaveBooking`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...hdr },
      body: JSON.stringify({ ...payload, GuestName: payload.GuestName || "Preview", PreviewOnly: true }),
    })
      .then((r) => r.json())
      .then((d) => {
        const preview = d.result || d.Result;
        const q = preview?.proposedQuote || preview?.ProposedQuote;
        if (requestVersion === quoteRequestRef.current) setQuote(q || null);
      })
      .catch(() => {
        if (requestVersion === quoteRequestRef.current) setQuote(null);
      });
  // buildPayload reads the same form/package state listed below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, hdr, isRoomStay, isPackage, nights, id, windowForPackage, selectedPackage, exclusivePackage, packages, scheduleTouched, selectedMealsComplete]);

  useEffect(() => {
    // Invalidate in-flight results as soon as selections change, before debounce.
    quoteRequestRef.current += 1;
    setQuote(null);
    const t = setTimeout(refreshQuote, 400);
    return () => clearTimeout(t);
  }, [form.PropertyId, form.MealPlanId, form.CheckIn, form.CheckOut, form.Units, form.Basis, form.BookingKind, form.RoomLines, form.StayPackageId, form.PackageDate, form.PackageDeparture, form.PackageStart, form.DurationHours, form.PackageRoomQuantity, form.OccupationMode, scheduleTouched, refreshQuote]);

  useEffect(() => {
    if (!router.isReady || id) return;
    const q = router.query;
    let draft = null;
    try {
      const raw = sessionStorage.getItem(QUOTE_DRAFT_STORAGE_KEY);
      if (raw) {
        draft = JSON.parse(raw);
        sessionStorage.removeItem(QUOTE_DRAFT_STORAGE_KEY);
      }
    } catch {
      draft = null;
    }
    const fromQuote = q.fromQuote === "1" || Boolean(draft);
    if (fromQuote) {
      setFromPriceQuote(true);
      if (draft?.quotedTotal != null) setQuotedTotal(draft.quotedTotal);
    }
    const roomTypeFromQuery = q.roomTypeId ? String(q.roomTypeId) : "";
    const draftLines = draft?.roomLines?.length
      ? draft.roomLines.map((l) => ({
          RoomTypeId: l.RoomTypeId ? String(l.RoomTypeId) : "",
          StayPackageId: l.StayPackageId ? String(l.StayPackageId) : "",
          StayPackageMealOptionId: l.StayPackageMealOptionId ? String(l.StayPackageMealOptionId) : "",
          Quantity: l.Quantity,
          PhysicalRoomId: "",
        }))
      : null;
    if (draft) setScheduleTouched(true);
    setForm((f) => ({
      ...f,
      OccupationMode: draft ? OCCUPATION_MODE.StayPackage : f.OccupationMode,
      StayPackageId: draft?.stayPackageId ? String(draft.stayPackageId) : f.StayPackageId,
      StayPackageMealOptionId: draft?.stayPackageMealOptionId ? String(draft.stayPackageMealOptionId) : f.StayPackageMealOptionId,
      PackageDate: draft?.packageDate || f.PackageDate,
      PackageDeparture: draft?.packageDeparture || f.PackageDeparture,
      PackageStart: draft?.packageStart || f.PackageStart,
      DurationHours: draft?.durationHours || f.DurationHours,
      PropertyId: draft?.propertyId ? String(draft.propertyId) : q.propertyId ? String(q.propertyId) : f.PropertyId,
      MealPlanId: draft?.mealPlanId ? String(draft.mealPlanId) : q.mealPlanId ? String(q.mealPlanId) : f.MealPlanId,
      BookingKind: draft?.bookingKind ?? (q.bookingKind ? Number(q.bookingKind) : f.BookingKind),
      Basis: draft?.basis ?? (q.basis ? Number(q.basis) : f.Basis),
      Units: draft?.units ?? (q.units ? Number(q.units) : f.Units),
      CheckIn: draft?.checkIn ?? (q.checkIn ? String(q.checkIn) : f.CheckIn),
      CheckOut: draft?.checkOut ?? (q.checkOut ? String(q.checkOut) : f.CheckOut),
      Adults: draft?.adults ?? (q.adults ? String(q.adults) : f.Adults),
      Children: draft?.children ?? (q.children ? String(q.children) : f.Children),
      RoomLines:
        draftLines
        || (roomTypeFromQuery
          ? [{ RoomTypeId: roomTypeFromQuery, Quantity: 1, PhysicalRoomId: "" }]
          : f.RoomLines),
    }));
    if (draftLines?.length > 1) setShowAnotherRoom(true);
  }, [router.isReady, router.query, id]);

  useEffect(() => {
    if (!navigate || !id) return;
    fetch(`${BASE_URL}/HotelReservationBooking/GetBookingById?id=${id}`, { headers: hdr })
      .then((r) => r.json())
      .then((d) => {
        const item = d.result || d.Result;
        if (!item) return;
        const lines = item.roomLines || item.RoomLines || [];
        setForm({
          BookingKind: item.bookingKind ?? BOOKING_KIND.WholeProperty,
          PropertyId: String(item.propertyId),
          MealPlanId: String(item.mealPlanId),
          Basis: item.basis,
          Units: item.units,
          CheckIn: toInputValue(item.checkIn, item.basis),
          CheckOut: toDateOnlyInput(item.checkOut),
          Adults: item.adults ?? "",
          Children: item.children ?? "",
          GuestName: item.guestName || "",
          GuestPhone: item.guestPhone || "",
          GuestEmail: item.guestEmail || "",
          GuestProfileId: item.guestProfileId ?? item.GuestProfileId ?? null,
          Notes: item.notes || "",
          Status: item.status,
          BookingNo: item.bookingNo || "",
          Total: item.total,
          OccupationMode: item.occupationMode ?? item.OccupationMode ?? OCCUPATION_MODE.Nightly,
          StayPackageId: item.stayPackageId ? String(item.stayPackageId) : "",
          StayPackageMealOptionId: item.stayPackageMealOptionId ? String(item.stayPackageMealOptionId) : "",
          PackageName: item.packageNameSnapshot || "",
          ChargingTypeSnapshot: item.chargingTypeSnapshot || "",
          AgreedRate: item.agreedRate ?? "",
          PackageDate: toDateOnlyInput(item.checkIn),
          PackageDeparture: toDateOnlyInput(item.checkOut),
          PackageStart: toDateTimeLocal(item.checkIn),
          DurationHours: item.durationHours || item.units || 1,
          LoadedCheckIn: toDateTimeLocal(item.checkIn),
          LoadedCheckOut: toDateTimeLocal(item.checkOut),
          PackageRoomQuantity: lines.reduce((s, l) => s + (Number(l.quantity) || 1), 0) || 1,
          RoomLines: lines.length
            ? lines.map((l) => ({
                RoomTypeId: String(l.roomTypeId),
                StayPackageId: l.stayPackageId ? String(l.stayPackageId) : (item.stayPackageId ? String(item.stayPackageId) : ""),
                StayPackageMealOptionId: l.stayPackageMealOptionId ? String(l.stayPackageMealOptionId) : "",
                MealPlanNameSnapshot: l.mealPlanNameSnapshot || "",
                Quantity: l.quantity,
                PhysicalRoomId: l.physicalRoomId ? String(l.physicalRoomId) : "",
              }))
            : [{ ...emptyRoomLine(), StayPackageId: item.stayPackageId ? String(item.stayPackageId) : "" }],
        });
        setPriceLines(item.priceLines || item.PriceLines || []);
        if (lines.length > 1) setShowAnotherRoom(true);
        if (item.notes) setShowNotes(true);
        setCreateGuestProfile(!(item.guestProfileId ?? item.GuestProfileId));
      });
  }, [id, navigate, hdr]);

  const searchGuests = (text) => {
    if (!text || text.length < 2) {
      setGuestOptions([]);
      return;
    }
    fetch(`${BASE_URL}/HotelReservationBooking/SearchGuests?term=${encodeURIComponent(text)}`, { headers: hdr })
      .then((r) => r.json())
      .then((d) => setGuestOptions(d.result || d.Result || []));
  };

  const persist = async (confirmReprice, status, options = {}) => {
    const { redirectTo } = options;
    setSaving(true);
    try {
      const payload = buildPayload(confirmReprice, false, status);
      if (!id && advanceOn && Number(advanceAmount) > 0 && Number(advanceMethod) === PAYMENT_METHOD.BankTransfer) {
        if (!advancePaySlipFile) {
          toast.error("Pay slip is required for bank transfer");
          return;
        }
        const fileError = validatePaySlipFile(advancePaySlipFile);
        if (fileError) {
          toast.error(fileError);
          return;
        }
        const slipUrl = await uploadBookingPaySlip(advancePaySlipFile, hdr);
        if (!slipUrl) return;
        payload.AdvancePaySlipUrl = slipUrl;
      }
      const res = await fetch(`${BASE_URL}/HotelReservationBooking/SaveBooking`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...hdr },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (apiOk(d)) {
        const raw = d.result || d.Result;
        const saved = raw?.booking || raw?.Booking || raw;
        (raw?.warnings || raw?.Warnings || []).forEach((w) => toast.warning(w));
        toast.success(d.message || "Saved");
        if (redirectTo) {
          router.push(redirectTo);
          return true;
        }
        const savedId = saved?.id || saved?.Id || id;
        if (savedId) router.push(`/hotel-reservation/bookings/view/?id=${savedId}`);
        else router.push("/hotel-reservation/bookings/");
        return true;
      }
      const preview = d.result || d.Result;
      if (preview?.requiresRepriceConfirmation || preview?.RequiresRepriceConfirmation) {
        setRepricePreview(preview);
        setRepriceOpen(true);
        return false;
      }
      toast.error(d.message || "Save failed");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const validate = () => {
    if (!form.PropertyId || (!isPackage && !form.MealPlanId) || !form.GuestName || (!isPackage && !form.CheckIn)) {
      toast.error("Property, meal plan, guest name, and arrival date are required");
      return false;
    }
    if (isPackage && (!selectedPackage || !windowForPackage || (!(id && !scheduleTouched) && mealSelections.some((m) => !m.selected)))) {
      toast.error("Select a package, meal option and valid dates for every room");
      return false;
    }
    if (isRoomStay && !isPackage) {
      if (!form.CheckOut || nights < 1) {
        toast.error("Enter valid arrival and departure dates");
        return false;
      }
      if (!form.RoomLines.some((l) => l.RoomTypeId && Number(l.Quantity) > 0)) {
        toast.error("Select a room");
        return false;
      }
    }
    if (!id && advanceOn) {
      const amt = Number(advanceAmount);
      if (!amt || amt <= 0) {
        toast.error("Enter a valid advance amount");
        return false;
      }
      if (advanceMethod === "" || advanceMethod == null) {
        toast.error("Select a payment method for the advance");
        return false;
      }
      if (Number(advanceMethod) === PAYMENT_METHOD.BankTransfer && !advancePaySlipFile) {
        toast.error("Pay slip is required for bank transfer");
        return false;
      }
      if (advancePaySlipFile) {
        const fileError = validatePaySlipFile(advancePaySlipFile);
        if (fileError) {
          toast.error(fileError);
          return false;
        }
      }
    }
    return true;
  };

  const save = (status) => {
    if (!validate()) return;
    persist(false, status);
  };

  const newBookingDirty = useMemo(
    () => !id
      && Boolean(
        scheduleTouched
        || form.PropertyId
        || String(form.GuestName || "").trim()
        || String(form.GuestPhone || "").trim()
        || form.RoomLines?.[0]?.StayPackageId
        || Number(advanceAmount) > 0,
      ),
    [id, scheduleTouched, form.PropertyId, form.GuestName, form.GuestPhone, form.RoomLines, advanceAmount],
  );

  const requestHotelNav = useCallback(
    (href) => {
      if (!href) return;
      if (!newBookingDirty) {
        router.push(href);
        return;
      }
      setPendingLeaveHref(href);
      setLeaveDialogOpen(true);
    },
    [newBookingDirty, router],
  );

  const { registerNavGuard, unregisterNavGuard } = useHotelOperationsNav();

  useEffect(() => {
    if (id) {
      unregisterNavGuard();
      return undefined;
    }
    registerNavGuard({ onNavigateRequest: requestHotelNav, saving });
    return () => unregisterNavGuard();
  }, [id, saving, requestHotelNav, registerNavGuard, unregisterNavGuard]);

  if (permissionsLoading) {
    return (
      <>
        <ToastContainer />
        <Box display="flex" justifyContent="center" py={6}><CircularProgress /></Box>
      </>
    );
  }
  if (!navigate) return <AccessDenied />;
  if (!create && !id) return <AccessDenied />;
  if (id && !update) return <AccessDenied />;

  const closed = form.Status === BOOKING_STATUS.CheckedOut || form.Status === BOOKING_STATUS.Cancelled;
  const hourly = !isRoomStay && Number(form.Basis) === PRICING_BASIS.Hour;
  const availTypes = pick(availability, "roomTypes", "RoomTypes") || [];
  const physicalRooms = pick(availability, "physicalRooms", "PhysicalRooms") || [];
  const quoteTotal = pick(quote, "total", "Total");
  const visibleLines = showAnotherRoom ? form.RoomLines : form.RoomLines.slice(0, 1);
  const unitPriceLabel = isRoomStay ? unitPriceColumnLabel(PRICING_BASIS.Night) : unitPriceColumnLabel(form.Basis);

  const roomsForLine = (typeId, lineIdx, unitId) =>
    physicalRooms.filter((r) => {
      if (String(pick(r, "roomTypeId", "RoomTypeId")) !== String(typeId)) return false;
      const pid = Number(pick(r, "physicalRoomId", "PhysicalRoomId"));
      const meta = propertyPhysicalRooms.find((pr) => Number(pr.id ?? pr.Id) === pid);
      const roomUnit = meta?.accommodationUnitId ?? meta?.AccommodationUnitId;
      if (unitId && roomUnit && Number(roomUnit) !== Number(unitId)) return false;
      const taken = form.RoomLines.some((l, i) => i !== lineIdx && String(l.PhysicalRoomId) === String(pid));
      return !taken;
    });

  const roomTypeNames = form.RoomLines
    .filter((l) => l.RoomTypeId)
    .map((l) => {
      const t = availTypes.find((x) => String(pick(x, "roomTypeId", "RoomTypeId")) === String(l.RoomTypeId));
      return pick(t, "roomTypeName", "RoomTypeName") || "Room";
    });

  const summaryPanel = (
    <BookingSummaryPanel
      id={id}
      form={form}
      isRoomStay={isRoomStay || isPackage}
      isPackage={isPackage}
      packageLabel={isPackage && selectedPackage ? (
        `${packageDisplayName(selectedPackage)} · ${stayPackagePriceLabel(selectedPackage)}`
        + (windowForPackage?.nights ? ` · ${windowForPackage.nights} night(s)` : "")
        + (windowForPackage?.hours ? ` · ${windowForPackage.hours} hour(s)` : "")
      ) : null}
      nights={nights}
      selectedProperty={selectedProperty}
      mealPlans={mealPlans}
      mealSelections={mealSelections}
      packageWindow={windowForPackage}
      quote={quote}
      quoteTotal={quoteTotal}
      priceBreakdownOpen={priceBreakdownOpen}
      onToggleBreakdown={() => setPriceBreakdownOpen((v) => !v)}
      advanceOn={advanceOn}
      advanceAmount={advanceAmount}
      unitPriceLabel={unitPriceLabel}
      roomTypeNames={roomTypeNames}
      packageInventoryLines={packageInventoryLines}
    />
  );

  const formActions = (
    <Stack direction="row" flexWrap="wrap" gap={1} justifyContent="flex-end" useFlexGap>
      <Button
        component={Link}
        href={id ? `/hotel-reservation/bookings/view/?id=${id}` : "/hotel-reservation/bookings/"}
        variant="outlined"
        disabled={saving}
        sx={posOutlinedButtonSx}
      >
        {id ? "Back to reservation" : "Back"}
      </Button>
      {!closed && !id ? (
        <Button variant="outlined" onClick={() => save(BOOKING_STATUS.Draft)} disabled={saving} sx={posOutlinedButtonSx}>
          Save draft
        </Button>
      ) : null}
      {!closed ? (
        <Button
          variant="contained"
          onClick={() => save(id ? form.Status : BOOKING_STATUS.Confirmed)}
          disabled={saving}
          sx={posPrimaryButtonSx}
        >
          {saving ? "Saving…" : id ? "Save changes" : "Confirm booking"}
        </Button>
      ) : null}
    </Stack>
  );

  const pageHeading = id
    ? (form.BookingNo || "Edit booking")
    : (form.GuestName?.trim() || "New booking");
  const fullscreenCreate = !id;

  const closeLeaveDialog = () => {
    setLeaveDialogOpen(false);
    setPendingLeaveHref("");
  };

  const leaveWithoutSaving = () => {
    const href = pendingLeaveHref;
    closeLeaveDialog();
    if (href) router.push(href);
  };

  const saveDraftAndLeave = async () => {
    if (!validate()) return;
    const href = pendingLeaveHref;
    const ok = await persist(false, BOOKING_STATUS.Draft, { redirectTo: href });
    if (ok) closeLeaveDialog();
  };

  const pageBody = (
    <>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
        <IconButton
          component={Link}
          href={id ? `/hotel-reservation/bookings/view/?id=${id}` : "/hotel-reservation/bookings/"}
          aria-label={id ? "Back to reservation" : "Back to bookings"}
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
          {id ? "Reservation" : "Bookings list"}
        </Typography>
      </Stack>

      <HotelOperationsPageHeader
        title={pageHeading}
        subtitle={id ? (form.BookingNo || "Edit booking") : "Update stay and guest details"}
      />

      {fromPriceQuote && !id ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Loaded from a price quote{quotedTotal != null ? <> (quoted total <strong>{money(quotedTotal)}</strong>)</> : null}. Totals are re-checked in the summary.
        </Alert>
      ) : null}

      {id ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Status: <strong>{BOOKING_STATUS_LABEL[form.Status] || form.Status}</strong>. Check-in, payments, and checkout stay on the reservation page.
        </Alert>
      ) : null}

      {priceLines.length ? (
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
          Saved price snapshot is kept unless you confirm a reprice on save.
        </Typography>
      ) : null}

      <Grid container spacing={{ xs: 2, lg: 3 }} alignItems="flex-start">
        <Grid item xs={12} lg={8} sx={{ order: { xs: 2, lg: 1 }, minWidth: 0 }}>
          <Paper sx={{ ...panelSx, ...posPanelSx, height: "100%" }}>
            {id && !isPackage ? (
              <Alert severity="info" sx={{ mb: 2 }}>
                This booking keeps its original nightly or whole-property price. New stays are created from a stay package.
              </Alert>
            ) : null}

            {showKindSelector && !isPackage ? (
              <FormSection title="Booking type" sx={{ mb: 2 }}>
                <RadioGroup
                  row
                  value={String(form.BookingKind)}
                  onChange={(e) => setForm((f) => ({ ...f, BookingKind: Number(e.target.value) }))}
                >
                  <FormControlLabel value={String(BOOKING_KIND.RoomStay)} control={<Radio size="small" />} label="Individual rooms" disabled={closed} />
                  <FormControlLabel value={String(BOOKING_KIND.WholeProperty)} control={<Radio size="small" />} label="Whole property" disabled={closed} />
                </RadioGroup>
              </FormSection>
            ) : null}

            <FormSection title="Stay details">
            {properties.length === 1 ? (
              <Box sx={{ mb: 2, p: 1.5, borderRadius: 2, bgcolor: "#F8F9FC", border: "1px solid #EEF0F4" }}>
                <FieldGroupLabel sx={{ mb: 0.5 }}>Property</FieldGroupLabel>
                <Typography variant="body1" fontWeight={700} color="primary.main">
                  {properties[0].name}
                </Typography>
              </Box>
            ) : null}
            {isPackage ? (
              <Stack spacing={2.5} sx={{ mb: 1, width: "100%" }}>
                {properties.length !== 1 ? (
                  <FormControl fullWidth size="small" disabled={closed}>
                    <InputLabel required>Property</InputLabel>
                    <Select required value={form.PropertyId} label="Property" onChange={(e) => {
                      setScheduleTouched(true);
                      setForm((f) => ({ ...f, PropertyId: e.target.value,
                        RoomLines: [emptyRoomLine()], StayPackageId: "", StayPackageMealOptionId: "",
                        MealPlanId: "", Total: null }));
                    }}>
                      <MenuItem value="">Select property</MenuItem>
                      {properties.map((p) => (
                        <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                ) : null}
                    {(wholePackage ? form.RoomLines.slice(0, 1) : form.RoomLines).map((line, idx) => {
                      const linePackage = packages.find((p) => String(p.id) === String(line.StayPackageId))
                        || (String(line.StayPackageId) === String(selectedPackageId) ? selectedPackage : null);
                      const fields = resolveLineInventoryFields(line, linePackage);
                      const accommodationUnitId = fields.AccommodationUnitId ?? BOOKING_ALL_UNITS_VALUE;
                      const bookingScope = fields.BookingScope ?? "";
                      const roomTypeId = fields.RoomTypeId ?? "";
                      const inventoryKey = inventoryKeyFromLineFields({
                        AccommodationUnitId: accommodationUnitId,
                        BookingScope: bookingScope,
                        RoomTypeId: roomTypeId,
                      });
                      const scopeOptions = bookingScopeOptionsForUnit(accommodationUnitId);
                      const showRoomType = Number(bookingScope) === STAY_PACKAGE_SCOPE.IndividualRoom;
                      const roomTypeChoices = showRoomType ? roomTypeChoicesForLine(packages, accommodationUnitId) : new Map();
                      if (showRoomType && roomTypeId && !roomTypeChoices.has(String(roomTypeId))) {
                        const name = linePackage?.roomTypeName || `Room type ${roomTypeId}`;
                        roomTypeChoices.set(String(roomTypeId), name);
                      }
                      const choices = packages.filter((p) => {
                        if (!inventoryKey || packageInventoryKey(p) !== inventoryKey) return false;
                        if (!selectedPackage || idx === 0) return true;
                        if (Number(p.chargingType) !== Number(selectedPackage.chargingType)) return false;
                        if (Number(p.inventoryScope) !== STAY_PACKAGE_SCOPE.IndividualRoom) return false;
                        if (Number(p.chargingType) === STAY_PACKAGE_CHARGING.Nightly
                          && (`${p.checkInTime}` !== `${selectedPackage.checkInTime}` || `${p.checkOutTime}` !== `${selectedPackage.checkOutTime}`)) return false;
                        if (Number(p.chargingType) === STAY_PACKAGE_CHARGING.FixedTimeSlot
                          && (`${p.slotStart}` !== `${selectedPackage.slotStart}`
                            || `${p.slotEnd}` !== `${selectedPackage.slotEnd}`
                            || !!p.slotEndsNextDay !== !!selectedPackage.slotEndsNextDay)) return false;
                        return true;
                      });
                      const resetLead = (partial) => ({
                        ...partial,
                        ...(idx === 0 ? {
                          StayPackageId: "",
                          StayPackageMealOptionId: "",
                          MealPlanId: "",
                        } : {}),
                        Total: null,
                      });
                      return (
                        <Box key={idx} sx={{ ...sectionCardSx, mb: 1.5, bgcolor: "#FAFBFC" }}>
                          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, mb: 1 }}>
                            <FieldGroupLabel sx={{ mb: 0 }}>
                              {form.RoomLines.length > 1 || idx > 0 ? `Room line ${idx + 1}` : "Stay package"}
                            </FieldGroupLabel>
                            {idx > 0 ? (
                              <Button size="small" color="error" disabled={closed} onClick={() => setForm((f) => ({ ...f, RoomLines: f.RoomLines.filter((_, i) => i !== idx) }))}>
                                Remove
                              </Button>
                            ) : null}
                          </Box>
                          <Stack spacing={2.5} sx={{ width: "100%" }}>
                          {line.StayPackageId && linePackage ? (
                            <Typography variant="body2" sx={{ color: "text.secondary", lineHeight: 1.5 }}>
                              {[
                                fields.AccommodationUnitId
                                  ? (unitSelectOptions.get(String(fields.AccommodationUnitId)) || linePackage.accommodationUnitName)
                                  : "All units",
                                packageDisplayName(linePackage),
                              ].filter(Boolean).join(" · ")}
                            </Typography>
                          ) : null}
                          <Box>
                            <StepCaption>Unit &amp; scope</StepCaption>
                            <FormFieldGrid mdColumns={2}>
                            <FormControl fullWidth size="small" disabled={closed || !form.PropertyId} required>
                              <InputLabel>Accommodation unit</InputLabel>
                              <Select
                                value={accommodationUnitId}
                                label="Accommodation unit"
                                onChange={(e) => {
                                  const unitId = e.target.value;
                                  setScheduleTouched(true);
                                  setForm((f) => {
                                    const row = clearLinePackageFields({
                                      ...emptyRoomLine(),
                                      AccommodationUnitId: unitId,
                                    });
                                    const next = [...f.RoomLines];
                                    next[idx] = row;
                                    return resetLead({
                                      ...f,
                                      RoomLines: idx === 0 ? [row] : next,
                                    });
                                  });
                                }}
                              >
                                <MenuItem value={BOOKING_ALL_UNITS_VALUE}>All units / Entire property</MenuItem>
                                {Array.from(unitSelectOptions, ([id, label]) => (
                                  <MenuItem key={id} value={id}>{label}</MenuItem>
                                ))}
                              </Select>
                            </FormControl>
                            <FormControl fullWidth size="small" disabled={closed || !form.PropertyId} required>
                              <InputLabel>Booking scope</InputLabel>
                              <Select
                                value={bookingScope}
                                label="Booking scope"
                                onChange={(e) => {
                                  const scope = e.target.value;
                                  setScheduleTouched(true);
                                  setForm((f) => {
                                    const next = [...f.RoomLines];
                                    next[idx] = clearLinePackageFields({
                                      ...next[idx],
                                      AccommodationUnitId: accommodationUnitId,
                                      BookingScope: scope,
                                      RoomTypeId: Number(scope) === STAY_PACKAGE_SCOPE.IndividualRoom ? next[idx].RoomTypeId : "",
                                    });
                                    return resetLead({ ...f, RoomLines: idx === 0 && Number(scope) === STAY_PACKAGE_SCOPE.WholeProperty ? [next[idx]] : next });
                                  });
                                }}
                              >
                                <MenuItem value="">Select booking scope</MenuItem>
                                {scopeOptions.map((opt) => (
                                  <MenuItem key={opt.value} value={String(opt.value)}>{opt.label}</MenuItem>
                                ))}
                                {bookingScope && !scopeOptions.some((opt) => String(opt.value) === String(bookingScope)) ? (
                                  <MenuItem value={String(bookingScope)}>
                                    {Number(bookingScope) === STAY_PACKAGE_SCOPE.WholeProperty
                                      ? "Entire property"
                                      : Number(bookingScope) === STAY_PACKAGE_SCOPE.WholeUnit
                                        ? "Entire unit"
                                        : "Individual rooms"} (current)
                                  </MenuItem>
                                ) : null}
                              </Select>
                            </FormControl>
                            </FormFieldGrid>
                          </Box>
                          {bookingScope ? (
                          <Box>
                            <StepCaption>Room &amp; package</StepCaption>
                            <Stack spacing={2}>
                            {showRoomType ? (
                              <FormControl fullWidth size="small" disabled={closed || !bookingScope} required>
                                <InputLabel>Room type</InputLabel>
                                <Select
                                  value={roomTypeId}
                                  label="Room type"
                                  onChange={(e) => {
                                    const nextType = e.target.value;
                                    setScheduleTouched(true);
                                    setForm((f) => {
                                      const next = [...f.RoomLines];
                                      next[idx] = clearLinePackageFields({
                                        ...next[idx],
                                        AccommodationUnitId: accommodationUnitId,
                                        BookingScope: bookingScope,
                                        RoomTypeId: nextType,
                                      });
                                      return resetLead({ ...f, RoomLines: next });
                                    });
                                  }}
                                >
                                  <MenuItem value="">Select room type</MenuItem>
                                  {Array.from(roomTypeChoices, ([id, name]) => (
                                    <MenuItem key={id} value={id}>{name}</MenuItem>
                                  ))}
                                </Select>
                              </FormControl>
                            ) : null}
                          <Box
                            sx={{
                              display: "flex",
                              flexDirection: { xs: "column", sm: "row" },
                              alignItems: { sm: "flex-start" },
                              gap: 2,
                              width: "100%",
                            }}
                          >
                          <FormControl fullWidth size="small" disabled={closed || !inventoryKey} required sx={{ flex: 1, minWidth: 0 }}>
                            <InputLabel required>Package</InputLabel>
                            <Select
                              value={line.StayPackageId || ""}
                              label="Package"
                              sx={{
                                "& .MuiSelect-select": {
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                },
                              }}
                              MenuProps={{ PaperProps: { sx: { maxWidth: 640 } } }}
                              renderValue={(selectedId) => {
                                if (!selectedId) return "";
                                const p = packages.find((x) => String(x.id) === String(selectedId));
                                return p ? packageDisplayName(p) : "";
                              }}
                              onChange={(e) => {
                                const pkg = packages.find((p) => String(p.id) === String(e.target.value));
                                setScheduleTouched(true);
                                setForm((f) => {
                                  const next = [...f.RoomLines];
                                  const auto = autoPickMealOption(pkg);
                                  const fromPkg = lineSelectionFromPackage(pkg);
                                  next[idx] = {
                                    ...next[idx],
                                    ...fromPkg,
                                    StayPackageId: e.target.value,
                                    StayPackageMealOptionId: auto ? String(auto.id) : "",
                                    PhysicalRoomId: "",
                                    MealPlanNameSnapshot: "",
                                    RoomTypeId: fromPkg.RoomTypeId || (pkg?.roomTypeId ? String(pkg.roomTypeId) : ""),
                                    Quantity: next[idx].Quantity || 1,
                                  };
                                  const onlyThis = pkg && Number(pkg.inventoryScope) === STAY_PACKAGE_SCOPE.WholeProperty ? [next[idx]] : next;
                                  return {
                                    ...f,
                                    StayPackageId: idx === 0 ? e.target.value : f.StayPackageId,
                                    StayPackageMealOptionId: idx === 0 ? (auto ? String(auto.id) : "") : f.StayPackageMealOptionId,
                                    MealPlanId: idx === 0 ? (auto ? String(auto.mealPlanId) : "") : f.MealPlanId,
                                    Total: null,
                                    DurationHours: pkg?.minimumHours || f.DurationHours || 1,
                                    RoomLines: onlyThis,
                                  };
                                });
                              }}
                            >
                              <MenuItem value="">Select package</MenuItem>
                              {choices.map((p) => (
                                <MenuItem key={p.id} value={String(p.id)} sx={{ whiteSpace: "normal" }}>
                                  {packageDropdownLabel(p)}
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                          {!wholePackage && line.StayPackageId && Number(bookingScope) === STAY_PACKAGE_SCOPE.IndividualRoom ? (
                              <TextField
                                size="small"
                                type="number"
                                label="Rooms"
                                value={line.Quantity}
                                disabled={closed}
                                inputProps={{ min: 1, max: 99, step: 1, style: { textAlign: "center" } }}
                                sx={{
                                  width: { xs: "100%", sm: 88 },
                                  flexShrink: 0,
                                }}
                                onChange={(e) => {
                                  setScheduleTouched(true);
                                  setForm((f) => {
                                    const next = [...f.RoomLines];
                                    next[idx] = { ...next[idx], Quantity: e.target.value };
                                    return { ...f, RoomLines: next };
                                  });
                                }}
                              />
                          ) : null}
                          </Box>
                            </Stack>
                          </Box>
                          ) : null}
                          {line.StayPackageId ? (
                            <PackageRowMeta
                              pkg={packages.find((p) => String(p.id) === String(line.StayPackageId))}
                              mealOptionId={wholePackage ? form.StayPackageMealOptionId : line.StayPackageMealOptionId}
                              mealPlansWithMeals={mealPlansWithMeals}
                              mealsMaster={mealsMaster}
                              quoteLineSnapshot={(pick(quote, "lines", "Lines") || []).find((q) => (
                                String(pick(q, "stayPackageId", "StayPackageId")) === String(line.StayPackageId)
                                && String(pick(q, "stayPackageMealOptionId", "StayPackageMealOptionId") || 0)
                                  === String((wholePackage ? form.StayPackageMealOptionId : line.StayPackageMealOptionId) || 0)
                              ))?.mealInclusions ?? (pick(quote, "lines", "Lines") || []).find((q) => (
                                String(pick(q, "stayPackageId", "StayPackageId")) === String(line.StayPackageId)
                              ))?.MealInclusions}
                              disabled={closed}
                              onMealChange={(optionId) => {
                                setScheduleTouched(true);
                                setForm((f) => {
                                  const next = [...f.RoomLines];
                                  next[idx] = { ...next[idx], StayPackageMealOptionId: optionId };
                                  return { ...f, RoomLines: next, Total: null,
                                    StayPackageMealOptionId: idx === 0 ? optionId : f.StayPackageMealOptionId,
                                    MealPlanId: idx === 0 ? String(selectedMealOption(linePackage, optionId)?.mealPlanId || "") : f.MealPlanId };
                                });
                              }}
                            />
                          ) : null}
                          {line.StayPackageId && !wholePackage && Number(bookingScope) === STAY_PACKAGE_SCOPE.IndividualRoom ? (
                            <Box sx={{ pt: 0.5 }}>
                              <StepCaption>Room number (optional)</StepCaption>
                              <FormControl fullWidth size="small" disabled={closed}>
                                <InputLabel>Assign now or at check-in</InputLabel>
                                <Select
                                  label="Assign now or at check-in"
                                  value={line.PhysicalRoomId || ""}
                                  onChange={(e) => setForm((f) => {
                                    const next = [...f.RoomLines];
                                    next[idx] = { ...next[idx], PhysicalRoomId: e.target.value };
                                    return { ...f, RoomLines: next };
                                  })}
                                >
                                  <MenuItem value="">Assign at check-in</MenuItem>
                                  {roomsForLine(line.RoomTypeId, idx, fields.AccommodationUnitId).map((r) => {
                                    const pid = String(pick(r, "physicalRoomId", "PhysicalRoomId"));
                                    const avail = pick(r, "isAvailable", "IsAvailable");
                                    const reason = pick(r, "unavailableReason", "UnavailableReason");
                                    return (
                                      <MenuItem key={pid} value={pid} disabled={!avail}>
                                        {pick(r, "roomNumber", "RoomNumber")}
                                        {!avail && reason ? ` — ${reason}` : ""}
                                      </MenuItem>
                                    );
                                  })}
                                </Select>
                              </FormControl>
                            </Box>
                          ) : null}
                          </Stack>
                        </Box>
                      );
                    })}
                    {selectedPackage && !exclusivePackage ? (
                      <Button size="small" variant="outlined" disabled={closed} sx={{ mt: 0.5 }} onClick={() => setForm((f) => ({ ...f, RoomLines: [...f.RoomLines, emptyRoomLine()] }))}>
                        + Add another room
                      </Button>
                    ) : null}
                  {selectedPackage ? (
                      <Box sx={{ width: "100%" }}>
                        <FieldGroupLabel>Schedule &amp; occupancy</FieldGroupLabel>
                        <FormFieldGrid
                          mdColumns={
                            Number(selectedPackage.chargingType) === STAY_PACKAGE_CHARGING.FixedTimeSlot ? 3 : 4
                          }
                        >
                  {selectedPackage && Number(selectedPackage.chargingType) === STAY_PACKAGE_CHARGING.FixedTimeSlot ? (
                      <TextField
                        fullWidth required size="small" type="date" label="Date"
                        InputLabelProps={{ shrink: true }}
                        value={form.PackageDate}
                        onChange={(e) => { setScheduleTouched(true); set("PackageDate")(e); }}
                        disabled={closed}
                        helperText={windowForPackage
                          ? formatOccupation(windowForPackage.start, windowForPackage.end, { occupationMode: 2 })
                          : " "}
                      />
                  ) : null}
                  {selectedPackage && Number(selectedPackage.chargingType) === STAY_PACKAGE_CHARGING.Hourly ? (
                        <TextField
                          fullWidth required size="small" type="datetime-local" label="Start"
                          InputLabelProps={{ shrink: true }}
                          value={form.PackageStart}
                          onChange={(e) => { setScheduleTouched(true); set("PackageStart")(e); }}
                          disabled={closed}
                        />
                  ) : null}
                  {selectedPackage && Number(selectedPackage.chargingType) === STAY_PACKAGE_CHARGING.Hourly ? (
                        <TextField
                          fullWidth required size="small" type="number" label="Hours"
                          value={form.DurationHours}
                          onChange={(e) => { setScheduleTouched(true); set("DurationHours")(e); }}
                          disabled={closed}
                          inputProps={{ min: selectedPackage.minimumHours || 1, step: 1 }}
                          helperText={windowForPackage ? `Ends ${windowForPackage.end.replace("T", " ").slice(0, 16)}` : " "}
                        />
                  ) : null}
                  {selectedPackage && Number(selectedPackage.chargingType) === STAY_PACKAGE_CHARGING.Nightly ? (
                        <TextField fullWidth required size="small" type="date" label="Arrival" InputLabelProps={{ shrink: true }}
                          value={form.PackageDate} disabled={closed}
                          onChange={(e) => { setScheduleTouched(true); set("PackageDate")(e); }} />
                  ) : null}
                  {selectedPackage && Number(selectedPackage.chargingType) === STAY_PACKAGE_CHARGING.Nightly ? (
                        <TextField fullWidth required size="small" type="date" label="Departure" InputLabelProps={{ shrink: true }}
                          value={form.PackageDeparture} disabled={closed}
                          onChange={(e) => { setScheduleTouched(true); set("PackageDeparture")(e); }}
                          helperText={windowForPackage && windowForPackage.nights ? `${windowForPackage.nights} night(s)` : " "} />
                  ) : null}
                            <TextField fullWidth size="small" type="number" label="Adults" value={form.Adults} onChange={set("Adults")}
                              disabled={closed} inputProps={{ min: 0 }} />
                            <TextField fullWidth size="small" type="number" label="Children" value={form.Children} onChange={set("Children")}
                              disabled={closed} inputProps={{ min: 0 }} />
                        </FormFieldGrid>
                      </Box>
                  ) : null}
                {!selectedPackage ? (
                  <Box sx={{ width: "100%" }}>
                    <FieldGroupLabel>Occupancy</FieldGroupLabel>
                    <FormFieldGrid mdColumns={2}>
                      <TextField fullWidth size="small" type="number" label="Adults" value={form.Adults} onChange={set("Adults")}
                        disabled={closed} inputProps={{ min: 0 }} />
                      <TextField fullWidth size="small" type="number" label="Children" value={form.Children} onChange={set("Children")}
                        disabled={closed} inputProps={{ min: 0 }} />
                    </FormFieldGrid>
                  </Box>
                ) : null}
              </Stack>
            ) : (
            <Grid container spacing={2.5} sx={{ mb: 1 }}>
              {properties.length !== 1 ? (
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth size="small" disabled={closed}>
                    <InputLabel required>Property</InputLabel>
                    <Select required value={form.PropertyId} label="Property" onChange={(e) => {
                      setScheduleTouched(true);
                      setForm((f) => ({ ...f, PropertyId: e.target.value,
                        RoomLines: [emptyRoomLine()], StayPackageId: "", StayPackageMealOptionId: "",
                        MealPlanId: "", Total: null }));
                    }}>
                      <MenuItem value="">Select property</MenuItem>
                      {properties.map((p) => (
                        <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
              ) : null}
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth size="small" disabled={closed}>
                    <InputLabel required>Meal plan</InputLabel>
                    <Select required value={form.MealPlanId} label="Meal plan" onChange={set("MealPlanId")}>
                      <MenuItem value="">Select meal plan</MenuItem>
                      {mealPlans.map((p) => (
                        <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
              {isRoomStay && !isPackage ? (
                <>
                  <Grid item xs={12}>
                    <FieldGroupLabel>Dates &amp; occupancy</FieldGroupLabel>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <TextField
                      fullWidth
                      required
                      size="small"
                      type="date"
                      label="Arrival"
                      InputLabelProps={{ shrink: true }}
                      value={form.CheckIn}
                      onChange={set("CheckIn")}
                      disabled={closed}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <TextField
                      fullWidth
                      required
                      size="small"
                      type="date"
                      label="Departure"
                      InputLabelProps={{ shrink: true }}
                      value={form.CheckOut}
                      onChange={set("CheckOut")}
                      disabled={closed}
                      helperText={nights ? nightsLabel(nights) : " "}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <TextField fullWidth size="small" type="number" label="Adults" value={form.Adults} onChange={set("Adults")}
                      disabled={closed} inputProps={{ min: 0 }} />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <TextField fullWidth size="small" type="number" label="Children" value={form.Children} onChange={set("Children")}
                      disabled={closed} inputProps={{ min: 0 }} />
                  </Grid>
                </>
              ) : null}
            </Grid>
            )}

            {isPackage && selectedPackage && !wholePackage && (availability?.wholePropertyBlocked || availability?.WholePropertyBlocked) ? (
              <Alert severity="warning" sx={{ mt: 2 }}>
                Whole-property booking {availability.blockingBookingNo || availability.BlockingBookingNo} blocks this time.
              </Alert>
            ) : null}
            {isPackage && wholePackage ? (
              <Alert severity="info" sx={{ mt: 2 }}>
                This package occupies every room at the property for the selected time.
              </Alert>
            ) : null}

            {isRoomStay && !isPackage ? (
              <Box sx={{ mt: 2 }}>
                <SectionTitle>Rooms</SectionTitle>
                {availability?.wholePropertyBlocked || availability?.WholePropertyBlocked ? (
                  <Alert severity="warning" sx={{ mb: 1.5 }}>
                    Whole-property booking {availability.blockingBookingNo || availability.BlockingBookingNo} blocks these dates.
                  </Alert>
                ) : null}
                {availabilityLoading ? <CircularProgress size={22} sx={{ mb: 1 }} /> : null}
                {visibleLines.map((line, idx) => {
                  const type = availTypes.find((t) => String(pick(t, "roomTypeId", "RoomTypeId")) === String(line.RoomTypeId));
                  const availMsg = line.RoomTypeId ? lineAvailabilityMessage(type) : null;
                  const availError = availMsg === "Not available for these dates";
                  return (
                    <Paper key={idx} variant="outlined" sx={{ ...sectionCardSx, mb: 1.5, bgcolor: "#FAFBFC" }}>
                      <Grid container spacing={1.5} alignItems="flex-start">
                        <Grid item xs={12} sm={5}>
                          <FormControl fullWidth size="small" disabled={closed} error={availError}>
                            <InputLabel required>Room type</InputLabel>
                            <Select
                              required
                              label="Room type"
                              value={line.RoomTypeId}
                              onChange={(e) => {
                                const n = [...form.RoomLines];
                                n[idx] = { ...n[idx], RoomTypeId: e.target.value, PhysicalRoomId: "" };
                                setForm((f) => ({ ...f, RoomLines: n }));
                              }}
                            >
                              <MenuItem value="">Select type</MenuItem>
                              {availTypes.map((t) => {
                                const tid = String(pick(t, "roomTypeId", "RoomTypeId"));
                                const avail = pick(t, "isAvailable", "IsAvailable");
                                return (
                                  <MenuItem key={tid} value={tid} disabled={avail === false}>
                                    {pick(t, "roomTypeName", "RoomTypeName")}
                                  </MenuItem>
                                );
                              })}
                            </Select>
                            {availMsg ? (
                              <Typography variant="caption" color={availError ? "error" : "text.secondary"} sx={{ mt: 0.5, display: "block" }}>
                                {availMsg}
                              </Typography>
                            ) : null}
                          </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={5}>
                          <FormControl fullWidth size="small" disabled={closed || !line.RoomTypeId}>
                            <InputLabel>Room number (optional)</InputLabel>
                            <Select
                              label="Room number (optional)"
                              value={line.PhysicalRoomId || ""}
                              onChange={(e) => {
                                const n = [...form.RoomLines];
                                n[idx] = { ...n[idx], PhysicalRoomId: e.target.value };
                                setForm((f) => ({ ...f, RoomLines: n }));
                              }}
                            >
                              <MenuItem value="">Assign at check-in</MenuItem>
                              {roomsForLine(line.RoomTypeId, idx).map((r) => {
                                const pid = String(pick(r, "physicalRoomId", "PhysicalRoomId"));
                                const avail = pick(r, "isAvailable", "IsAvailable");
                                const reason = pick(r, "unavailableReason", "UnavailableReason");
                                return (
                                  <MenuItem key={pid} value={pid} disabled={!avail}>
                                    {pick(r, "roomNumber", "RoomNumber")}
                                    {!avail && reason ? ` — ${reason}` : ""}
                                  </MenuItem>
                                );
                              })}
                            </Select>
                          </FormControl>
                        </Grid>
                        {idx > 0 ? (
                          <Grid item xs={12} sm={2} display="flex" alignItems="center">
                            <Button size="small" color="error" onClick={() => {
                              const n = form.RoomLines.filter((_, i) => i !== idx);
                              setForm((f) => ({ ...f, RoomLines: n.length ? n : [emptyRoomLine()] }));
                              if (n.length <= 1) setShowAnotherRoom(false);
                            }}>Remove</Button>
                          </Grid>
                        ) : null}
                      </Grid>
                    </Paper>
                  );
                })}
                {!closed ? (
                  <Button size="small" sx={{ mb: 1 }} onClick={() => {
                    setShowAnotherRoom(true);
                    setForm((f) => ({ ...f, RoomLines: [...f.RoomLines, emptyRoomLine()] }));
                  }}>+ Add another room</Button>
                ) : null}
                {!availTypes.length && form.PropertyId && form.CheckIn && form.CheckOut && !availabilityLoading ? (
                  <Typography variant="body2" color="text.secondary">
                    No room types for these dates. Add physical rooms on the property if needed.
                  </Typography>
                ) : null}
              </Box>
            ) : null}

            {!isPackage && !isRoomStay ? (
              <Grid container spacing={2} sx={{ mt: 2, mb: 1 }}>
                <Grid item xs={12} sm={4}>
                  <FormControl fullWidth size="small" disabled={closed}>
                    <InputLabel>Basis</InputLabel>
                    <Select value={form.Basis} label="Basis" onChange={set("Basis")}>
                      <MenuItem value={PRICING_BASIS.Hour}>Hours</MenuItem>
                      <MenuItem value={PRICING_BASIS.Night}>Nights</MenuItem>
                      <MenuItem value={PRICING_BASIS.Month}>Months</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth size="small" type="number" label="Units" value={form.Units} onChange={set("Units")}
                    disabled={closed} inputProps={{ min: 1 }} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth size="small" type={hourly ? "datetime-local" : "date"} label="Check-in"
                    InputLabelProps={{ shrink: true }} value={form.CheckIn} onChange={set("CheckIn")} disabled={closed} />
                </Grid>
              </Grid>
            ) : null}

            </FormSection>

            <FormSection title="Guest details">
            <Grid container spacing={2.5}>
              <Grid item xs={12}>
                <Autocomplete
                  freeSolo
                  options={guestOptions}
                  getOptionLabel={(o) => (typeof o === "string" ? o : o.guestName || o.GuestName || "")}
                  inputValue={form.GuestName}
                  onInputChange={(_, v, reason) => {
                    setForm((f) => ({
                      ...f,
                      GuestName: v,
                      GuestProfileId: reason === "input" ? null : f.GuestProfileId,
                    }));
                    if (reason === "input") setCreateGuestProfile(true);
                    searchGuests(v);
                  }}
                  onChange={(_, v) => {
                    if (v && typeof v === "object") {
                      const pid = v.guestProfileId ?? v.GuestProfileId ?? null;
                      setForm((f) => ({
                        ...f,
                        GuestName: v.guestName || v.GuestName || "",
                        GuestPhone: v.guestPhone || v.GuestPhone || "",
                        GuestEmail: v.guestEmail || v.GuestEmail || "",
                        GuestProfileId: pid,
                      }));
                      setCreateGuestProfile(!pid);
                      (v.warnings || v.Warnings || []).forEach((w) => toast.warning(w));
                    }
                  }}
                  renderOption={(props, option) => (
                    <li {...props} key={`${option.guestProfileId ?? "legacy"}-${option.guestName}-${option.guestPhone}`}>
                      <Box>
                        <Typography variant="body2">
                          {option.guestName || option.GuestName}
                          {option.priorBookings ? ` · ${option.priorBookings} reservation(s)` : ""}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {[option.guestPhone || option.GuestPhone, option.guestEmail || option.GuestEmail].filter(Boolean).join(" · ")}
                        </Typography>
                        {option.isLegacySnapshot ? (
                          <Chip size="small" label="Unlinked past stay" sx={{ mt: 0.5 }} />
                        ) : null}
                      </Box>
                    </li>
                  )}
                  renderInput={(params) => (
                    <TextField {...params} size="small" label="Guest name" required disabled={closed} />
                  )}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Phone" value={form.GuestPhone} onChange={set("GuestPhone")} disabled={closed} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Email" type="email" value={form.GuestEmail} onChange={set("GuestEmail")} disabled={closed} />
              </Grid>
              {!form.GuestProfileId && !closed ? (
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={createGuestProfile}
                        onChange={(e) => setCreateGuestProfile(e.target.checked)}
                      />
                    }
                    label="Save as guest profile for future bookings"
                  />
                </Grid>
              ) : null}
              {form.GuestProfileId ? (
                <Grid item xs={12}>
                  <Button size="small" component={Link} href={`/hotel-reservation/guests/view/?id=${form.GuestProfileId}`}>
                    View guest profile
                  </Button>
                </Grid>
              ) : null}
            </Grid>
            {!showNotes && !form.Notes ? (
              <Button size="small" sx={{ mt: 1.5 }} onClick={() => setShowNotes(true)} disabled={closed}>
                Add note
              </Button>
            ) : (
              <Collapse in={showNotes || Boolean(form.Notes)}>
                <TextField
                  fullWidth
                  size="small"
                  multiline
                  minRows={2}
                  label="Notes (optional)"
                  value={form.Notes}
                  onChange={set("Notes")}
                  disabled={closed}
                  sx={{ mt: 1.5 }}
                />
              </Collapse>
            )}

            {!id && !closed ? (
              <>
                <Divider sx={{ my: 2.5 }} />
                <FormControlLabel
                  control={<Checkbox checked={advanceOn} onChange={(e) => setAdvanceOn(e.target.checked)} />}
                  label="Collect advance payment (optional)"
                />
                <Collapse in={advanceOn}>
                  <Grid container spacing={2} sx={{ mt: 0.5 }}>
                    <Grid item xs={12} sm={4}>
                      <TextField
                        fullWidth
                        required={advanceOn}
                        size="small"
                        type="number"
                        label="Advance amount"
                        value={advanceAmount}
                        onChange={(e) => setAdvanceAmount(e.target.value)}
                        inputProps={{ min: 0, step: "0.01" }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <FormControl fullWidth size="small" required={advanceOn}>
                        <InputLabel>Payment method</InputLabel>
                        <Select
                          label="Payment method"
                          value={advanceMethod}
                          onChange={(e) => {
                            const next = e.target.value;
                            setAdvanceMethod(next);
                            if (Number(next) !== PAYMENT_METHOD.BankTransfer) {
                              setAdvancePaySlipFile(null);
                            }
                          }}
                        >
                          {Object.entries(PAYMENT_METHOD_LABEL).map(([v, lbl]) => (
                            <MenuItem key={v} value={Number(v)}>{lbl}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Payment reference (optional)"
                        value={advanceRef}
                        onChange={(e) => setAdvanceRef(e.target.value)}
                      />
                    </Grid>
                    {Number(advanceMethod) === PAYMENT_METHOD.BankTransfer ? (
                      <Grid item xs={12}>
                        <PaySlipUploadField
                          file={advancePaySlipFile}
                          fileName={advancePaySlipFile?.name}
                          required
                          disabled={saving}
                          onChange={setAdvancePaySlipFile}
                        />
                      </Grid>
                    ) : null}
                  </Grid>
                </Collapse>
              </>
            ) : null}

            </FormSection>

            <Box
              sx={{
                display: { xs: "block", lg: "none" },
                mt: 1,
                pt: 2,
                borderTop: 1,
                borderColor: "divider",
              }}
            >
              {formActions}
            </Box>
          </Paper>
        </Grid>

        <Grid item xs={12} lg={4} sx={{ order: { xs: 1, lg: 2 }, minWidth: 0 }}>
          <Box
            sx={{
              position: { xs: "static", lg: "sticky" },
              top: { lg: 16 },
              maxHeight: { lg: "calc(100vh - 96px)" },
              overflowY: { lg: "auto" },
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            {summaryPanel}
            <Paper sx={{ ...panelSx, ...posPanelSx, display: { xs: "none", lg: "block" } }}>{formActions}</Paper>
          </Box>
        </Grid>
      </Grid>

    </>
  );

  const blockedMessage = isPackage && selectedPackage && !wholePackage && (availability?.wholePropertyBlocked || availability?.WholePropertyBlocked)
    ? `Whole-property booking ${availability.blockingBookingNo || availability.BlockingBookingNo || ""} blocks this time.`
    : "";

  const repriceDialog = (
    <Dialog open={repriceOpen} onClose={() => setRepriceOpen(false)}>
      <DialogTitle>Price change</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 1 }}>Stay or rate details changed the quoted total.</Typography>
        {repricePreview ? (
          <Typography>
            Was <strong>{money(repricePreview.currentTotal ?? repricePreview.CurrentTotal)}</strong>
            {" → "}
            <strong>{money(repricePreview.proposedTotal ?? repricePreview.ProposedTotal)}</strong>
          </Typography>
        ) : null}
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setRepriceOpen(false)}>Cancel</Button>
        <Button variant="contained" onClick={() => { setRepriceOpen(false); persist(true, id ? form.Status : BOOKING_STATUS.Confirmed); }}>
          Save with new price
        </Button>
      </DialogActions>
    </Dialog>
  );

  return (
    <>
      <ToastContainer />
      {fullscreenCreate ? (
        <NewBookingTouchScreen
          form={form}
          setForm={setForm}
          setScheduleTouched={setScheduleTouched}
          properties={properties}
          packages={packages}
          unitSelectOptions={unitSelectOptions}
          selectedPackage={selectedPackage}
          windowForPackage={windowForPackage}
          mealSelections={mealSelections}
          roomsForLine={roomsForLine}
          quoteTotal={quoteTotal}
          guestOptions={guestOptions}
          searchGuests={searchGuests}
          setCreateGuestProfile={setCreateGuestProfile}
          advanceAmount={advanceAmount}
          setAdvanceAmount={setAdvanceAmount}
          setAdvanceOn={setAdvanceOn}
          advanceMethod={advanceMethod}
          setAdvanceMethod={setAdvanceMethod}
          advancePaySlipFile={advancePaySlipFile}
          setAdvancePaySlipFile={setAdvancePaySlipFile}
          saving={saving}
          onSaveDraft={() => save(BOOKING_STATUS.Draft)}
          onConfirm={() => save(BOOKING_STATUS.Confirmed)}
          blockedMessage={blockedMessage}
          fromPriceQuote={fromPriceQuote}
          quotedTotal={quotedTotal}
          onNavigateRequest={requestHotelNav}
        />
      ) : (
        pageBody
      )}
      <HotelBookingLeaveDialog
        open={leaveDialogOpen && fullscreenCreate}
        saving={saving}
        onStay={closeLeaveDialog}
        onLeave={leaveWithoutSaving}
        onSaveDraft={saveDraftAndLeave}
      />
      {repriceDialog}
    </>
  );
}
