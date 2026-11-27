// Room-vs-night timeline (not FullCalendar): @fullcalendar/resource-timeline is premium; the OSS daygrid plugin is month-only.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import styles from "@/styles/PageTitle.module.css";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import AddIcon from "@mui/icons-material/Add";
import { ToastContainer, toast } from "react-toastify";
import BASE_URL from "Base/api";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import { BOOKING_KIND, CATEGORY } from "@/utils/hotel-reservation/constants";
import { apiOk } from "@/utils/hotel-reservation/api";

const DAY_COUNT = 14;
const BAR_HEIGHT = 26;
/** Grid lines — light greys (#F1F5F9) were hard to see on white backgrounds */
const GRID_BORDER = "#94A3B8";
const GRID_BORDER_LIGHT = "#CBD5E1";
const GRID_ROW_LABEL_BORDER = "2px solid #94A3B8";

const pad2 = (n) => String(n).padStart(2, "0");
const toDateInput = (d) => {
  const dt = d instanceof Date ? d : new Date(d);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
};
const parseIso = (iso) => new Date(`${String(iso).split("T")[0]}T00:00:00`);
const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

const pick = (o, ...keys) => {
  for (const k of keys) if (o?.[k] !== undefined && o?.[k] !== null) return o[k];
  return undefined;
};

function parseWall(value) {
  const s = String(value);
  if (s.includes("T")) {
    const [date, time] = s.split("T");
    const [y, m, d] = date.split("-").map(Number);
    const [hh, mm, ss] = time.replace("Z", "").split(":").map(Number);
    return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, ss || 0, 0);
  }
  return parseIso(s);
}

function barSegment(bar, viewStart, dayCount) {
  const vs = parseIso(viewStart);
  const start = parseWall(pick(bar, "start", "Start"));
  const end = parseWall(pick(bar, "end", "End"));
  const viewEnd = addDays(vs, dayCount);
  const clipStart = start < vs ? vs : start;
  const clipEnd = end > viewEnd ? viewEnd : end;
  if (!(clipEnd > clipStart)) return null;
  const ms = 86400000;
  const startCol = Math.floor((clipStart - vs) / ms + 1e-9);
  const endCol = Math.ceil((clipEnd - vs) / ms - 1e-9);
  return { startCol, span: Math.max(1, endCol - startCol) };
}

function barColor(kind) {
  if (kind === "Maintenance") return { bg: "#E5E7EB", color: "#374151", border: "1px solid #9CA3AF" };
  if (kind === "UnassignedReservation") return { bg: "#FEF3C7", color: "#92400E", border: "1px dashed #F59E0B" };
  return { bg: "#DBEAFE", color: "#1E40AF", border: "1px solid #3B82F6" };
}

const panelSx = {
  p: { xs: 2, sm: 2.5 },
  borderRadius: 2,
  border: "1px solid #EEF0F4",
  bgcolor: "#fff",
  boxShadow: "0 1px 3px rgba(16,24,40,0.04)",
};

export default function HotelReservationAvailabilityCalendar() {
  const router = useRouter();
  const { navigate, create } = IsPermissionEnabled(CATEGORY.booking);
  const [properties, setProperties] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [propertyId, setPropertyId] = useState("");
  const [roomTypeId, setRoomTypeId] = useState("");
  const [viewStart, setViewStart] = useState(() => toDateInput(new Date()));
  const [loading, setLoading] = useState(false);
  const [calendar, setCalendar] = useState(null);
  const [rangeStart, setRangeStart] = useState(null);
  const [newBookingOpen, setNewBookingOpen] = useState(null);

  const hdr = useMemo(
    () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` }),
    []
  );

  useEffect(() => {
    if (!navigate) return;
    Promise.all([
      fetch(`${BASE_URL}/HotelReservationProperty/GetActiveProperties`, { headers: hdr }).then((r) => r.json()),
      fetch(`${BASE_URL}/HotelReservationRoomType/GetActiveRoomTypes`, { headers: hdr }).then((r) => r.json()),
    ]).then(([p, rt]) => {
      const props = p.result || p.Result || [];
      setProperties(props);
      setRoomTypes(rt.result || rt.Result || []);
      if (props.length && !propertyId) setPropertyId(String(props[0].id));
    });
  }, [navigate, hdr, propertyId]);

  useEffect(() => {
    if (!router.isReady) return;
    const q = router.query;
    if (q.propertyId) setPropertyId(String(q.propertyId));
    if (q.viewStart) setViewStart(String(q.viewStart));
  }, [router.isReady, router.query]);

  const loadCalendar = useCallback(async () => {
    if (!propertyId) return;
    setLoading(true);
    try {
      const q = new URLSearchParams({
        propertyId,
        viewStart,
        dayCount: String(DAY_COUNT),
      });
      if (roomTypeId) q.set("roomTypeId", roomTypeId);
      const res = await fetch(`${BASE_URL}/HotelReservationAvailabilityCalendar/GetCalendar?${q}`, { headers: hdr });
      const json = await res.json();
      if (!apiOk(json)) {
        const msg = json.message || json.Message;
        throw new Error(msg && msg !== "Result" ? msg : "Failed to load calendar");
      }
      setCalendar(json.result || json.Result);
    } catch (e) {
      toast.error(e.message || "Failed to load calendar");
      setCalendar(null);
    } finally {
      setLoading(false);
    }
  }, [propertyId, viewStart, roomTypeId, hdr]);

  useEffect(() => {
    if (navigate && propertyId) loadCalendar();
  }, [navigate, propertyId, loadCalendar]);

  const days = useMemo(() => {
    if (!calendar) return [];
    const vs = parseIso(pick(calendar, "viewStart", "ViewStart"));
    return Array.from({ length: DAY_COUNT }, (_, i) => addDays(vs, i));
  }, [calendar]);

  const onNightClick = (iso, physicalRoomId, rowRoomTypeId) => {
    if (!create) return;
    if (!rangeStart) {
      setRangeStart({ date: iso, physicalRoomId, roomTypeId: rowRoomTypeId });
      return;
    }
    if (iso === rangeStart.date) {
      setNewBookingOpen({
        checkIn: iso,
        checkOut: toDateInput(addDays(parseIso(iso), 1)),
        physicalRoomId,
        roomTypeId: rangeStart.roomTypeId ?? rowRoomTypeId ?? roomTypeId,
      });
      setRangeStart(null);
      return;
    }
    const a = parseIso(rangeStart.date);
    const b = parseIso(iso);
    const checkIn = a < b ? rangeStart.date : iso;
    const checkOutNight = a < b ? iso : rangeStart.date;
    const checkoutExclusive = toDateInput(addDays(parseIso(checkOutNight), 1));
    setNewBookingOpen({
      checkIn,
      checkOut: checkoutExclusive,
      physicalRoomId: physicalRoomId ?? rangeStart.physicalRoomId,
      roomTypeId: rangeStart.roomTypeId ?? rowRoomTypeId ?? roomTypeId,
    });
    setRangeStart(null);
  };

  const newBookingHref = useMemo(() => {
    if (!newBookingOpen || !propertyId) return null;
    const q = new URLSearchParams({
      propertyId,
      checkIn: newBookingOpen.checkIn,
      checkOut: newBookingOpen.checkOut,
      bookingKind: String(BOOKING_KIND.RoomStay),
    });
    const rt = newBookingOpen.roomTypeId || roomTypeId;
    if (rt) q.set("roomTypeId", rt);
    return `/hotel-reservation/bookings/edit/?${q.toString()}`;
  }, [newBookingOpen, propertyId, roomTypeId]);

  if (!navigate) return <AccessDenied />;

  const viewStartIso = pick(calendar, "viewStart", "ViewStart") || viewStart;
  const colWidth = 52;

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Availability calendar</h1>
        <ul>
          <li><Link href="/hotel-reservation/dashboard/">Hotel Reservation</Link></li>
          <li>Availability</li>
        </ul>
      </div>

      <Paper elevation={0} sx={{ ...panelSx, mb: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }}>
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Property</InputLabel>
            <Select value={propertyId} label="Property" onChange={(e) => setPropertyId(e.target.value)}>
              {properties.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>Room type</InputLabel>
            <Select value={roomTypeId} label="Room type" onChange={(e) => setRoomTypeId(e.target.value)}>
              <MenuItem value="">All types</MenuItem>
              {roomTypes.map((rt) => (
                <MenuItem key={rt.id} value={String(rt.id)}>{rt.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Button size="small" startIcon={<ChevronLeftIcon />} onClick={() => setViewStart(toDateInput(addDays(parseIso(viewStart), -DAY_COUNT)))}>
              Prev
            </Button>
            <Button size="small" startIcon={<CalendarTodayIcon />} onClick={() => setViewStart(toDateInput(new Date()))}>
              Today
            </Button>
            <Button size="small" endIcon={<ChevronRightIcon />} onClick={() => setViewStart(toDateInput(addDays(parseIso(viewStart), DAY_COUNT)))}>
              Next
            </Button>
            <TextFieldDate value={viewStart} onChange={setViewStart} />
          </Stack>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ ml: { md: "auto" } }}>
            <Chip size="small" label="Assigned" sx={{ bgcolor: "#DBEAFE", fontWeight: 700 }} />
            <Chip size="small" label="Unassigned" sx={{ bgcolor: "#FEF3C7", fontWeight: 700 }} />
            <Chip size="small" label="Maintenance" sx={{ bgcolor: "#E5E7EB", fontWeight: 700 }} />
            <Chip size="small" label="Whole property" sx={{ bgcolor: "#EDE9FE", color: "#5B21B6", fontWeight: 700 }} />
          </Stack>
        </Stack>
      </Paper>

      {loading ? (
        <Box display="flex" justifyContent="center" py={6}><CircularProgress /></Box>
      ) : !calendar ? (
        <Typography color="text.secondary">
          {propertyId
            ? "Calendar could not be loaded. Check your connection or try another property."
            : "Select a property to load the calendar."}
        </Typography>
      ) : (
        <Paper elevation={0} sx={{ ...panelSx, overflow: "auto" }}>
          <Box sx={{ minWidth: 220 + DAY_COUNT * colWidth }}>
            {(pick(calendar, "wholePropertyBookings", "WholePropertyBookings") || []).length ? (
              <Box sx={{ mb: 2, p: 1, bgcolor: "#F5F3FF", borderRadius: 1, border: "1px solid #DDD6FE" }}>
                <Typography variant="caption" fontWeight={800} color="#5B21B6" display="block" mb={0.5}>
                  Whole-property reservations
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={1}>
                  {(pick(calendar, "wholePropertyBookings", "WholePropertyBookings") || []).map((wp) => (
                    <Chip
                      key={pick(wp, "bookingId", "BookingId")}
                      size="small"
                      component="a"
                      clickable
                      href={`/hotel-reservation/bookings/view/?id=${pick(wp, "bookingId", "BookingId")}`}
                      label={`${pick(wp, "bookingNo", "BookingNo")} · ${pick(wp, "guestName", "GuestName")} (${toDateInput(pick(wp, "checkIn", "CheckIn"))} → ${toDateInput(pick(wp, "checkOut", "CheckOut"))})`}
                      sx={{ bgcolor: "#EDE9FE", fontWeight: 600 }}
                    />
                  ))}
                </Stack>
              </Box>
            ) : null}

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: `200px repeat(${DAY_COUNT}, ${colWidth}px)`,
                border: `1px solid ${GRID_BORDER}`,
                borderRadius: 1,
                mb: 1,
                bgcolor: "#F8FAFC",
              }}
            >
              <Box
                sx={{
                  px: 1,
                  py: 1,
                  borderRight: GRID_ROW_LABEL_BORDER,
                  borderBottom: `1px solid ${GRID_BORDER}`,
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <Typography variant="caption" fontWeight={800} color="#64748B">
                  {pick(calendar, "propertyName", "PropertyName")}
                </Typography>
              </Box>
              {days.map((d, dayIdx) => {
                const iso = toDateInput(d);
                const sum = (pick(calendar, "daySummaries", "DaySummaries") || []).find(
                  (x) => toDateInput(pick(x, "date", "Date")) === iso
                );
                const blocked = pick(sum, "wholePropertyBlocked", "WholePropertyBlocked");
                const types = pick(sum, "byRoomType", "ByRoomType") || [];
                const avail = roomTypeId
                  ? types.find((t) => String(pick(t, "roomTypeId", "RoomTypeId")) === roomTypeId)
                  : null;
                const available = roomTypeId
                  ? pick(avail, "available", "Available") ?? 0
                  : types.reduce((s, t) => s + (pick(t, "available", "Available") || 0), 0);
                return (
                  <Box
                    key={iso}
                    sx={{
                      textAlign: "center",
                      px: 0.25,
                      py: 1,
                      borderRight: dayIdx < days.length - 1 ? `1px solid ${GRID_BORDER_LIGHT}` : "none",
                      borderBottom: `1px solid ${GRID_BORDER}`,
                    }}
                  >
                    <Typography variant="caption" fontWeight={800} display="block" color="#0F172A">
                      {d.toLocaleDateString(undefined, { weekday: "short" })}
                    </Typography>
                    <Typography variant="caption" color="#64748B" display="block">
                      {d.getDate()}
                    </Typography>
                    <Chip
                      size="small"
                      label={blocked ? "Whole" : `${available} free`}
                      color={blocked ? "secondary" : available > 0 ? "success" : "error"}
                      sx={{ height: 18, fontSize: 10, mt: 0.5, "& .MuiChip-label": { px: 0.5 } }}
                    />
                  </Box>
                );
              })}
            </Box>

            {!(pick(calendar, "roomTypeGroups", "RoomTypeGroups") || []).length ? (
              <Alert severity="info" sx={{ mb: 2 }}>
                No room rows to show. Add <strong>physical rooms</strong> (and room type quantity) on the property, or confirmed bookings will only appear in the day summary above.
              </Alert>
            ) : null}
            {(pick(calendar, "roomTypeGroups", "RoomTypeGroups") || []).map((group) => (
              <Box
                key={pick(group, "roomTypeId", "RoomTypeId")}
                sx={{ mb: 2, border: `1px solid ${GRID_BORDER}`, borderRadius: 1, overflow: "hidden" }}
              >
                <Typography
                  variant="subtitle2"
                  fontWeight={800}
                  sx={{ px: 1.5, py: 1, color: "#0F172A", bgcolor: "#F1F5F9", borderBottom: `1px solid ${GRID_BORDER}` }}
                >
                  {pick(group, "roomTypeName", "RoomTypeName")}
                </Typography>
                {(pick(group, "rows", "Rows") || []).map((row, rowIdx) => (
                  <CalendarRow
                    key={pick(row, "rowKey", "RowKey")}
                    rowIndex={rowIdx}
                    row={row}
                    roomTypeId={pick(group, "roomTypeId", "RoomTypeId")}
                    viewStartIso={viewStartIso}
                    dayCount={DAY_COUNT}
                    colWidth={colWidth}
                    rangeStart={rangeStart}
                    onNightClick={onNightClick}
                    onBookingClick={(id) => router.push(`/hotel-reservation/bookings/view/?id=${id}`)}
                  />
                ))}
              </Box>
            ))}
          </Box>
        </Paper>
      )}

      <Dialog open={!!newBookingOpen} onClose={() => setNewBookingOpen(null)} maxWidth="xs" fullWidth>
        <DialogTitle>New booking</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mt: 1 }}>
            Check-in: {newBookingOpen?.checkIn}
          </Typography>
          <Typography variant="body2">
            Check-out: {newBookingOpen?.checkOut}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNewBookingOpen(null)}>Cancel</Button>
          {newBookingHref ? (
            <Button variant="contained" component={Link} href={newBookingHref} startIcon={<AddIcon />}>
              Continue
            </Button>
          ) : null}
        </DialogActions>
      </Dialog>
    </>
  );
}

function TextFieldDate({ value, onChange }) {
  return (
    <input
      type="date"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 14 }}
    />
  );
}

function CalendarRow({ row, rowIndex = 0, roomTypeId, viewStartIso, dayCount, colWidth, rangeStart, onNightClick, onBookingClick }) {
  const bars = pick(row, "bars", "Bars") || [];
  const isUnassigned = pick(row, "isUnassignedLane", "IsUnassignedLane");
  const physicalRoomId = pick(row, "physicalRoomId", "PhysicalRoomId");

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: `200px repeat(${dayCount}, ${colWidth}px)`,
        alignItems: "stretch",
        borderBottom: `1px solid ${GRID_BORDER_LIGHT}`,
        minHeight: 44,
        position: "relative",
        bgcolor: rowIndex % 2 === 0 ? "#fff" : "#F8FAFC",
        "&:last-child": { borderBottom: "none" },
      }}
    >
      <Box
        sx={{
          py: 0.75,
          px: 1,
          pr: 1,
          borderRight: GRID_ROW_LABEL_BORDER,
          display: "flex",
          alignItems: "center",
          bgcolor: rowIndex % 2 === 0 ? "#FAFBFC" : "#F1F5F9",
        }}
      >
        <Typography variant="body2" fontWeight={isUnassigned ? 700 : 600} color={isUnassigned ? "#B45309" : "#0F172A"}>
          {pick(row, "label", "Label")}
          {isUnassigned ? " · unassigned pool" : pick(row, "floor", "Floor") ? ` · ${pick(row, "floor", "Floor")}` : ""}
        </Typography>
      </Box>
      <Box
        sx={{
          gridColumn: `2 / span ${dayCount}`,
          position: "relative",
          height: Math.max(36, BAR_HEIGHT + 8),
          display: "grid",
          gridTemplateColumns: `repeat(${dayCount}, ${colWidth}px)`,
        }}
      >
        {Array.from({ length: dayCount }, (_, i) => {
          const vs = parseIso(viewStartIso);
          const iso = toDateInput(addDays(vs, i));
          const selected = rangeStart?.date === iso;
          return (
            <Box
              key={iso}
              onClick={() => onNightClick(iso, physicalRoomId, roomTypeId)}
              sx={{
                borderRight: i < dayCount - 1 ? `1px solid ${GRID_BORDER_LIGHT}` : "none",
                cursor: "pointer",
                bgcolor: selected ? "rgba(59,130,246,0.18)" : "transparent",
                "&:hover": { bgcolor: selected ? "rgba(59,130,246,0.22)" : "rgba(148,163,184,0.12)" },
                zIndex: 0,
              }}
            />
          );
        })}
        {bars.map((bar, idx) => {
          const seg = barSegment(bar, viewStartIso, dayCount);
          if (!seg) return null;
          const kind = pick(bar, "kind", "Kind");
          const style = barColor(kind);
          const bookingId = pick(bar, "bookingId", "BookingId");
          const title = pick(bar, "title", "Title") || pick(bar, "bookingNo", "BookingNo");
          return (
            <Tooltip key={`${kind}-${idx}-${title}`} title={title}>
              <Box
                onClick={(e) => {
                  e.stopPropagation();
                  if (bookingId) onBookingClick(bookingId);
                }}
                sx={{
                  position: "absolute",
                  left: seg.startCol * colWidth + 2,
                  width: seg.span * colWidth - 4,
                  top: 4,
                  height: BAR_HEIGHT,
                  bgcolor: style.bg,
                  color: style.color,
                  border: style.border,
                  borderRadius: 1,
                  px: 0.5,
                  fontSize: 11,
                  fontWeight: 700,
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                  cursor: bookingId ? "pointer" : "default",
                  zIndex: 1,
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {title}
              </Box>
            </Tooltip>
          );
        })}
      </Box>
    </Box>
  );
}