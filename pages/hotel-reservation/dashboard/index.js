import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import LoginIcon from "@mui/icons-material/Login";
import LogoutIcon from "@mui/icons-material/Logout";
import HotelIcon from "@mui/icons-material/Hotel";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import BASE_URL from "Base/api";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import HotelOperationsPageHeader from "@/components/hotel-reservation/HotelOperationsPageHeader";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import {
  BOOKING_KIND,
  BOOKING_KIND_LABEL,
  CATEGORY,
  HOUSEKEEPING_STATE,
  HOUSEKEEPING_STATE_LABEL,
  SETTLEMENT_STATUS_LABEL,
} from "@/utils/hotel-reservation/constants";
import {
  POS_BLUE,
  POS_INK,
  POS_MUTED,
  posOutlinedButtonSx,
  posPanelSx,
  posPrimaryButtonSx,
  posTableCardSx,
} from "@/utils/hotel-reservation/posTheme";

const filterPanelSx = {
  ...posPanelSx,
  p: { xs: 2, sm: 2.5 },
};

const navButtonSx = {
  ...posOutlinedButtonSx,
  minHeight: 44,
  px: 1.75,
};

const tableActionSx = { ...posOutlinedButtonSx, minHeight: 34, px: 1.25, fontSize: 13 };

const pick = (o, ...keys) => {
  for (const k of keys) if (o?.[k] !== undefined && o?.[k] !== null) return o[k];
  return undefined;
};

function toDateInput(d = new Date()) {
  const dt = d instanceof Date ? d : new Date(d);
  const pad = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return toDateInput(d);
}

function apiOk(d) {
  return d?.statusCode === 200 || d?.statusCode === 1 || d?.StatusCode === 1 || d?.statusCode === "SUCCESS";
}

function housekeepingChipSx(state) {
  if (state === HOUSEKEEPING_STATE.Dirty) return { bgcolor: "#FEE2E2", color: "#B91C1C" };
  if (state === HOUSEKEEPING_STATE.Cleaning) return { bgcolor: "#FEF3C7", color: "#B45309" };
  if (state === HOUSEKEEPING_STATE.Ready) return { bgcolor: "#DCFCE7", color: "#15803D" };
  return { bgcolor: "#F1F5F9", color: POS_MUTED };
}

function StatCard({ icon, label, value, subtitle, accent, href }) {
  const content = (
    <Paper
      elevation={0}
      sx={{
        ...posPanelSx,
        p: 2,
        height: "100%",
        transition: "border-color 0.15s, box-shadow 0.15s",
        ...(href && {
          cursor: "pointer",
          "&:hover": { borderColor: accent, boxShadow: "0 4px 12px rgba(15,23,42,0.06)" },
        }),
      }}
    >
      <Stack direction="row" alignItems="flex-start" spacing={1.5}>
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2,
            bgcolor: `${accent}18`,
            color: accent,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
        <Box>
          <Typography variant="h4" fontWeight={800} sx={{ color: POS_INK, lineHeight: 1.1 }}>
            {value ?? 0}
          </Typography>
          <Typography variant="body2" fontWeight={800} sx={{ color: POS_INK, mt: 0.25 }}>
            {label}
          </Typography>
          {subtitle ? (
            <Typography variant="caption" sx={{ color: POS_MUTED, fontWeight: 600, display: "block", mt: 0.35 }}>
              {subtitle}
            </Typography>
          ) : null}
        </Box>
      </Stack>
    </Paper>
  );
  return href ? (
    <Link href={href} style={{ textDecoration: "none", display: "block", height: "100%" }}>
      {content}
    </Link>
  ) : content;
}

export default function HotelReservationDashboard() {
  const { navigate, permissionsLoading } = IsPermissionEnabled(CATEGORY.dashboard);
  const [properties, setProperties] = useState([]);
  const [propertyId, setPropertyId] = useState("");
  const [operationalDate, setOperationalDate] = useState(() => toDateInput(new Date()));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    setLoading(true);
    const q = new URLSearchParams({ operationalDate });
    if (propertyId) q.set("propertyId", propertyId);
    try {
      const res = await fetch(`${BASE_URL}/HotelReservationDashboard/GetOperationsDashboard?${q}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (apiOk(json)) setData(json.result || json.Result);
      else setData(null);
    } finally {
      setLoading(false);
    }
  }, [operationalDate, propertyId]);

  useEffect(() => {
    if (!navigate) return;
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/HotelReservationProperty/GetActiveProperties`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((p) => setProperties(p.result || p.Result || []));
  }, [navigate]);

  useEffect(() => {
    if (navigate) load();
  }, [navigate, load]);

  if (permissionsLoading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress sx={{ color: POS_BLUE }} />
      </Box>
    );
  }

  if (!navigate) return <AccessDenied />;

  const summary = pick(data, "summary", "Summary") || {};
  const arrivals = pick(data, "arrivals", "Arrivals") || [];
  const departures = pick(data, "departures", "Departures") || [];
  const alerts = pick(data, "alerts", "Alerts") || [];
  const availHref = `/hotel-reservation/availability/?viewStart=${operationalDate}${propertyId ? `&propertyId=${propertyId}` : ""}`;
  const hkQuery = new URLSearchParams({ Filter: "State:1" });
  if (propertyId) hkQuery.set("propertyId", propertyId);
  const hkHref = `/hotel-reservation/housekeeping/?${hkQuery}`;

  return (
    <>
      <HotelOperationsPageHeader
        title="Front desk"
        subtitle="Live reservations, housekeeping, and inventory for the selected day"
        actions={(
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} useFlexGap>
            <Button
              component={Link}
              href="/hotel-reservation/bookings/edit/"
              variant="contained"
              startIcon={<AddIcon />}
              sx={posPrimaryButtonSx}
            >
              New booking
            </Button>
            <Button component={Link} href={availHref} variant="outlined" sx={posOutlinedButtonSx}>
              Availability
            </Button>
          </Stack>
        )}
      />

      <Paper elevation={0} sx={{ ...filterPanelSx, mb: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }}>
          <FormControl
            size="small"
            sx={{
              minWidth: { xs: "100%", sm: 220 },
              "& .MuiOutlinedInput-root": { borderRadius: 2.5, minHeight: 44, bgcolor: "#fff", fontWeight: 600 },
            }}
          >
            <InputLabel>Property</InputLabel>
            <Select value={propertyId} label="Property" onChange={(e) => setPropertyId(e.target.value)}>
              <MenuItem value="">All properties</MenuItem>
              {properties.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Button startIcon={<ChevronLeftIcon />} onClick={() => setOperationalDate(addDays(operationalDate, -1))} sx={navButtonSx}>
              Prev
            </Button>
            <Button startIcon={<CalendarTodayIcon />} onClick={() => setOperationalDate(toDateInput(new Date()))} sx={navButtonSx}>
              Today
            </Button>
            <Button endIcon={<ChevronRightIcon />} onClick={() => setOperationalDate(addDays(operationalDate, 1))} sx={navButtonSx}>
              Next
            </Button>
            <TextField
              size="small"
              type="date"
              label="Date"
              InputLabelProps={{ shrink: true }}
              value={operationalDate}
              onChange={(e) => setOperationalDate(e.target.value)}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2.5,
                  minHeight: 44,
                  bgcolor: "#fff",
                  fontWeight: 600,
                },
              }}
            />
          </Stack>
        </Stack>
      </Paper>

      {loading ? (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress sx={{ color: POS_BLUE }} />
        </Box>
      ) : (
        <Stack spacing={2}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 2 }}>
            <StatCard
              icon={<LoginIcon />}
              label="Arrivals"
              value={pick(summary, "arrivalsToday", "ArrivalsToday")}
              subtitle="Rooms / whole property"
              accent={POS_BLUE}
              href="#arrivals"
            />
            <StatCard
              icon={<LogoutIcon />}
              label="Departures"
              value={pick(summary, "departuresToday", "DeparturesToday")}
              subtitle="Checking out"
              accent="#EA580C"
              href="#departures"
            />
            <StatCard
              icon={<HotelIcon />}
              label="In-house"
              value={pick(summary, "inHouseRooms", "InHouseRooms")}
              subtitle="Occupied tonight"
              accent="#15803D"
            />
            <StatCard
              icon={<EventAvailableIcon />}
              label="Available tonight"
              value={pick(summary, "availableRoomsTonight", "AvailableRoomsTonight")}
              subtitle={`of ${pick(summary, "sellableRoomsTonight", "SellableRoomsTonight") ?? 0} sellable`}
              accent="#6366F1"
              href={availHref}
            />
          </Box>

          {alerts.length ? (
            <Paper sx={{ ...posPanelSx, p: 2, borderColor: "#FDE68A", bgcolor: "#FFFBEB" }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <WarningAmberIcon sx={{ color: "#D97706" }} />
                <Typography variant="subtitle1" fontWeight={800} sx={{ color: POS_INK }}>
                  Attention today
                </Typography>
              </Stack>
              <Stack spacing={1}>
                {alerts.map((a, i) => (
                  <Alert key={i} severity="warning" sx={{ py: 0, borderRadius: 2, fontWeight: 600 }}>
                    {pick(a, "message", "Message")}
                    {pick(a, "bookingId", "BookingId") ? (
                      <Button
                        size="small"
                        component={Link}
                        href={`/hotel-reservation/bookings/view/?id=${pick(a, "bookingId", "BookingId")}`}
                        sx={{ ...tableActionSx, ml: 1 }}
                      >
                        Open
                      </Button>
                    ) : null}
                  </Alert>
                ))}
              </Stack>
            </Paper>
          ) : null}

          <Grid container spacing={2}>
            <Grid item xs={12} lg={7} id="arrivals">
              <Box sx={posTableCardSx}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ px: 2, py: 1.5, borderBottom: "1px solid #F1F5F9" }}
                >
                  <Box>
                    <Typography variant="subtitle1" fontWeight={800} sx={{ color: POS_INK }}>
                      Arrivals
                    </Typography>
                    <Typography variant="body2" sx={{ color: POS_MUTED, fontWeight: 600 }}>
                      Assignment and room readiness
                    </Typography>
                  </Box>
                  <Button component={Link} href="/hotel-reservation/bookings/" size="small" sx={tableActionSx}>
                    All bookings
                  </Button>
                </Stack>
                {arrivals.length === 0 ? (
                  <Typography variant="body2" sx={{ color: POS_MUTED, fontWeight: 600, p: 2.5 }}>
                    No arrivals on this date.
                  </Typography>
                ) : (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Booking</TableCell>
                          <TableCell>Guest</TableCell>
                          <TableCell>Room</TableCell>
                          <TableCell>Assignment</TableCell>
                          <TableCell>Ready</TableCell>
                          <TableCell align="right">Action</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {arrivals.map((row) => {
                          const bk = pick(row, "bookingKind", "BookingKind");
                          const hk = pick(row, "housekeepingState", "HousekeepingState");
                          const isWp = bk === BOOKING_KIND.WholeProperty;
                          return (
                            <TableRow key={`${pick(row, "bookingId", "BookingId")}-${pick(row, "roomLineId", "RoomLineId") ?? "wp"}`} hover sx={{ "&:hover": { bgcolor: "#F8FAFC" } }}>
                              <TableCell>
                                <Link
                                  href={`/hotel-reservation/bookings/view/?id=${pick(row, "bookingId", "BookingId")}`}
                                  style={{ color: POS_BLUE, fontWeight: 800, textDecoration: "none" }}
                                >
                                  {pick(row, "bookingNo", "BookingNo")}
                                </Link>
                                {pick(row, "scheduleLabel", "ScheduleLabel") ? (
                                  <Typography variant="caption" display="block" sx={{ color: POS_MUTED }}>
                                    {pick(row, "scheduleLabel", "ScheduleLabel")}
                                  </Typography>
                                ) : null}
                                <Chip
                                  size="small"
                                  label={BOOKING_KIND_LABEL[bk] || "Stay"}
                                  sx={{ mt: 0.5, fontWeight: 700, borderRadius: 1.5, bgcolor: "#F1F5F9" }}
                                />
                              </TableCell>
                              <TableCell sx={{ fontWeight: 600 }}>{pick(row, "guestName", "GuestName")}</TableCell>
                              <TableCell>
                                {isWp ? "Whole property" : (
                                  <>
                                    {pick(row, "roomTypeName", "RoomTypeName")} ×{pick(row, "quantity", "Quantity")}
                                    {pick(row, "physicalRoomNumber", "PhysicalRoomNumber") ? (
                                      <Typography variant="caption" display="block" sx={{ color: POS_MUTED }}>
                                        Rm {pick(row, "physicalRoomNumber", "PhysicalRoomNumber")}
                                      </Typography>
                                    ) : null}
                                  </>
                                )}
                              </TableCell>
                              <TableCell>
                                {isWp ? (
                                  <Chip size="small" label="N/A" sx={{ fontWeight: 700, borderRadius: 1.5 }} />
                                ) : (
                                  <Chip
                                    size="small"
                                    label={pick(row, "isAssigned", "IsAssigned") ? "Assigned" : "Unassigned"}
                                    sx={{
                                      fontWeight: 800,
                                      borderRadius: 1.5,
                                      bgcolor: pick(row, "isAssigned", "IsAssigned") ? "#DCFCE7" : "#FEE2E2",
                                      color: pick(row, "isAssigned", "IsAssigned") ? "#15803D" : "#B91C1C",
                                    }}
                                  />
                                )}
                              </TableCell>
                              <TableCell>
                                {isWp ? (
                                  <Chip size="small" label="N/A" sx={{ fontWeight: 700, borderRadius: 1.5 }} />
                                ) : hk ? (
                                  <Chip
                                    size="small"
                                    label={HOUSEKEEPING_STATE_LABEL[hk] || hk}
                                    sx={{ fontWeight: 800, borderRadius: 1.5, ...housekeepingChipSx(hk) }}
                                  />
                                ) : (
                                  <Chip
                                    size="small"
                                    label={pick(row, "isReady", "IsReady") ? "Ready" : "—"}
                                    sx={{
                                      fontWeight: 800,
                                      borderRadius: 1.5,
                                      ...(pick(row, "isReady", "IsReady")
                                        ? { bgcolor: "#DCFCE7", color: "#15803D" }
                                        : { bgcolor: "#F1F5F9", color: POS_MUTED }),
                                    }}
                                  />
                                )}
                              </TableCell>
                              <TableCell align="right">
                                <Stack direction="row" spacing={0.5} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
                                  <Button
                                    size="small"
                                    component={Link}
                                    href={`/hotel-reservation/bookings/view/?id=${pick(row, "bookingId", "BookingId")}`}
                                    sx={tableActionSx}
                                  >
                                    Workspace
                                  </Button>
                                  {!isWp && !pick(row, "isAssigned", "IsAssigned") ? (
                                    <Button
                                      size="small"
                                      component={Link}
                                      href={`/hotel-reservation/bookings/view/?id=${pick(row, "bookingId", "BookingId")}`}
                                      sx={tableActionSx}
                                    >
                                      Assign
                                    </Button>
                                  ) : null}
                                  {!isWp && pick(row, "isAssigned", "IsAssigned") && !pick(row, "isReady", "IsReady") ? (
                                    <Button size="small" component={Link} href={hkHref} sx={tableActionSx}>
                                      Housekeeping
                                    </Button>
                                  ) : null}
                                </Stack>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Box>
            </Grid>

            <Grid item xs={12} lg={5} id="departures">
              <Box sx={posTableCardSx}>
                <Box sx={{ px: 2, py: 1.5, borderBottom: "1px solid #F1F5F9" }}>
                  <Typography variant="subtitle1" fontWeight={800} sx={{ color: POS_INK }}>
                    Departures
                  </Typography>
                  <Typography variant="body2" sx={{ color: POS_MUTED, fontWeight: 600 }}>
                    Outstanding balances highlighted
                  </Typography>
                </Box>
                {departures.length === 0 ? (
                  <Typography variant="body2" sx={{ color: POS_MUTED, fontWeight: 600, p: 2.5 }}>
                    No departures on this date.
                  </Typography>
                ) : (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Booking</TableCell>
                          <TableCell>Guest</TableCell>
                          <TableCell align="right">Balance</TableCell>
                          <TableCell align="right" />
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {departures.map((row) => {
                          const bal = Number(pick(row, "balanceDue", "BalanceDue") ?? 0);
                          const overdue = bal > 0.01;
                          return (
                            <TableRow key={pick(row, "bookingId", "BookingId")} hover sx={{ "&:hover": { bgcolor: "#F8FAFC" } }}>
                              <TableCell>
                                <Typography fontWeight={800} variant="body2" sx={{ color: POS_INK }}>
                                  {pick(row, "bookingNo", "BookingNo")}
                                </Typography>
                                {pick(row, "scheduleLabel", "ScheduleLabel") ? (
                                  <Typography variant="caption" display="block" sx={{ color: POS_MUTED }}>
                                    {pick(row, "scheduleLabel", "ScheduleLabel")}
                                  </Typography>
                                ) : null}
                                <Typography variant="caption" sx={{ color: POS_MUTED, fontWeight: 600 }}>
                                  {SETTLEMENT_STATUS_LABEL[pick(row, "settlementStatus", "SettlementStatus")] || ""}
                                </Typography>
                              </TableCell>
                              <TableCell sx={{ fontWeight: 600 }}>{pick(row, "guestName", "GuestName")}</TableCell>
                              <TableCell align="right">
                                <Typography sx={{ color: overdue ? "#B91C1C" : POS_INK, fontWeight: overdue ? 800 : 600 }}>
                                  {bal.toFixed(2)}
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Button
                                  size="small"
                                  component={Link}
                                  href={`/hotel-reservation/bookings/view/?id=${pick(row, "bookingId", "BookingId")}`}
                                  sx={tableActionSx}
                                >
                                  Settle
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Box>

              <Paper sx={{ ...posPanelSx, mt: 2, p: 2 }}>
                <Typography variant="subtitle2" fontWeight={800} sx={{ color: POS_INK, mb: 1.5 }}>
                  Quick links
                </Typography>
                <Stack spacing={1}>
                  <Button component={Link} href={availHref} fullWidth variant="outlined" sx={{ ...posOutlinedButtonSx, justifyContent: "flex-start" }}>
                    Availability for {operationalDate}
                  </Button>
                  <Button
                    component={Link}
                    href={propertyId ? `/hotel-reservation/housekeeping/?propertyId=${propertyId}` : "/hotel-reservation/housekeeping/"}
                    fullWidth
                    variant="outlined"
                    sx={{ ...posOutlinedButtonSx, justifyContent: "flex-start" }}
                  >
                    Housekeeping board
                  </Button>
                  <Button component={Link} href="/hotel-reservation/price-quote/" fullWidth variant="outlined" sx={{ ...posOutlinedButtonSx, justifyContent: "flex-start" }}>
                    Price quote
                  </Button>
                </Stack>
              </Paper>
            </Grid>
          </Grid>
        </Stack>
      )}
    </>
  );
}