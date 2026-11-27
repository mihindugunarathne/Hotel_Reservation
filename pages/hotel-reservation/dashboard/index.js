import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import styles from "@/styles/PageTitle.module.css";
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
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import {
  BOOKING_KIND,
  BOOKING_KIND_LABEL,
  CATEGORY,
  HOUSEKEEPING_STATE_COLOR,
  HOUSEKEEPING_STATE_LABEL,
  MODULE_DISPLAY_NAME,
  SETTLEMENT_STATUS_LABEL,
} from "@/utils/hotel-reservation/constants";

const panelSx = {
  p: 2.5,
  borderRadius: 3,
  border: "1px solid #EEF0F4",
  bgcolor: "#fff",
  height: "100%",
  boxShadow: "0 1px 3px rgba(16,24,40,0.04)",
};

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

function StatCard({ icon, label, value, subtitle, gradient, href }) {
  const content = (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        borderRadius: 3,
        color: "#fff",
        background: gradient,
        boxShadow: "0 8px 20px rgba(16,24,40,0.14)",
        height: "100%",
        transition: "transform 0.2s",
        ...(href && {
          cursor: "pointer",
          "&:hover": { transform: "translateY(-2px)" },
        }),
      }}
    >
      <Stack direction="row" alignItems="flex-start" spacing={2}>
        <Box sx={{ width: 48, height: 48, borderRadius: 2, bgcolor: "rgba(255,255,255,0.22)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {icon}
        </Box>
        <Box>
          <Typography variant="h4" fontWeight={700}>{value ?? 0}</Typography>
          <Typography variant="body2" fontWeight={500}>{label}</Typography>
          {subtitle ? <Typography variant="caption" sx={{ opacity: 0.9, display: "block", mt: 0.5 }}>{subtitle}</Typography> : null}
        </Box>
      </Stack>
    </Paper>
  );
  return href ? (
    <Link href={href} style={{ textDecoration: "none", display: "block", height: "100%" }}>{content}</Link>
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
        <CircularProgress />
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
      <div className={styles.pageTitle}>
        <h1>{MODULE_DISPLAY_NAME}</h1>
        <ul>
          <li><Link href="/hotel-reservation/dashboard/">Dashboard</Link></li>
          <li>Operations</li>
        </ul>
      </div>

      <Paper elevation={0} sx={{ mb: 3, p: { xs: 2, md: 3 }, borderRadius: 3, background: "linear-gradient(135deg, #1e3a5f 0%, #2563eb 55%, #0ea5e9 100%)", color: "#fff" }}>
        <Stack direction={{ xs: "column", md: "row" }} alignItems={{ md: "center" }} justifyContent="space-between" spacing={2}>
          <Box>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
              <HotelIcon />
              <Typography variant="overline" sx={{ opacity: 0.9 }}>Daily operations</Typography>
            </Stack>
            <Typography variant="h5" fontWeight={700}>Front office</Typography>
            <Typography variant="body2" sx={{ opacity: 0.9, maxWidth: 520 }}>
              Counts use live reservations, room assignments, housekeeping, maintenance blocks, and the same inventory rules as booking.
            </Typography>
          </Box>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <Button component={Link} href="/hotel-reservation/bookings/edit/" variant="contained" sx={{ bgcolor: "#fff", color: "#1e3a5f", fontWeight: 600 }}>
              New booking
            </Button>
            <Button component={Link} href={availHref} variant="outlined" sx={{ borderColor: "rgba(255,255,255,0.6)", color: "#fff" }}>
              Availability
            </Button>
          </Stack>
        </Stack>
      </Paper>

      <Paper sx={{ ...panelSx, mb: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }}>
          <FormControl size="small" sx={{ minWidth: 220 }}>
            <InputLabel>Property</InputLabel>
            <Select value={propertyId} label="Property" onChange={(e) => setPropertyId(e.target.value)}>
              <MenuItem value="">All properties</MenuItem>
              {properties.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Button size="small" startIcon={<ChevronLeftIcon />} onClick={() => setOperationalDate(addDays(operationalDate, -1))}>Prev</Button>
            <Button size="small" startIcon={<CalendarTodayIcon />} onClick={() => setOperationalDate(toDateInput(new Date()))}>Today</Button>
            <Button size="small" endIcon={<ChevronRightIcon />} onClick={() => setOperationalDate(addDays(operationalDate, 1))}>Next</Button>
            <TextField size="small" type="date" label="Date" InputLabelProps={{ shrink: true }} value={operationalDate} onChange={(e) => setOperationalDate(e.target.value)} />
          </Stack>
        </Stack>
      </Paper>

      {loading ? (
        <Box display="flex" justifyContent="center" py={6}><CircularProgress /></Box>
      ) : (
        <>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 2, mb: 3 }}>
            <StatCard icon={<LoginIcon />} label="Arrivals" value={pick(summary, "arrivalsToday", "ArrivalsToday")} subtitle="Rooms / whole property" gradient="linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)" href="#arrivals" />
            <StatCard icon={<LogoutIcon />} label="Departures" value={pick(summary, "departuresToday", "DeparturesToday")} subtitle="Checking out" gradient="linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)" href="#departures" />
            <StatCard icon={<HotelIcon />} label="In-house" value={pick(summary, "inHouseRooms", "InHouseRooms")} subtitle="Occupied tonight" gradient="linear-gradient(135deg, #10B981 0%, #059669 100%)" />
            <StatCard icon={<EventAvailableIcon />} label="Available tonight" value={pick(summary, "availableRoomsTonight", "AvailableRoomsTonight")} subtitle={`of ${pick(summary, "sellableRoomsTonight", "SellableRoomsTonight") ?? 0} sellable`} gradient="linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)" href={availHref} />
          </Box>

          {alerts.length ? (
            <Paper sx={{ ...panelSx, mb: 2, borderColor: "#FCD34D" }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <WarningAmberIcon color="warning" />
                <Typography variant="subtitle1" fontWeight={700}>Attention today</Typography>
              </Stack>
              <Stack spacing={1}>
                {alerts.map((a, i) => (
                  <Alert key={i} severity="warning" sx={{ py: 0 }}>
                    {pick(a, "message", "Message")}
                    {pick(a, "bookingId", "BookingId") ? (
                      <Button size="small" component={Link} href={`/hotel-reservation/bookings/view/?id=${pick(a, "bookingId", "BookingId")}`} sx={{ ml: 1 }}>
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
              <Paper sx={panelSx}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                  <Box>
                    <Typography variant="subtitle1" fontWeight={700}>Arrivals</Typography>
                    <Typography variant="body2" color="text.secondary">Assignment and room readiness</Typography>
                  </Box>
                  <Button component={Link} href="/hotel-reservation/bookings/" size="small">All bookings</Button>
                </Stack>
                {arrivals.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">No arrivals on this date.</Typography>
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
                            <TableRow key={`${pick(row, "bookingId", "BookingId")}-${pick(row, "roomLineId", "RoomLineId") ?? "wp"}`}>
                              <TableCell>
                                <Typography variant="body2" fontWeight={600}>{pick(row, "bookingNo", "BookingNo")}</Typography>
                                {pick(row, "scheduleLabel", "ScheduleLabel") ? (
                                  <Typography variant="caption" display="block">{pick(row, "scheduleLabel", "ScheduleLabel")}</Typography>
                                ) : null}
                                <Chip size="small" variant="outlined" label={BOOKING_KIND_LABEL[bk] || "Stay"} sx={{ mt: 0.5 }} />
                              </TableCell>
                              <TableCell>{pick(row, "guestName", "GuestName")}</TableCell>
                              <TableCell>
                                {isWp ? "Whole property" : (
                                  <>
                                    {pick(row, "roomTypeName", "RoomTypeName")} ×{pick(row, "quantity", "Quantity")}
                                    {pick(row, "physicalRoomNumber", "PhysicalRoomNumber") ? (
                                      <Typography variant="caption" display="block">Rm {pick(row, "physicalRoomNumber", "PhysicalRoomNumber")}</Typography>
                                    ) : null}
                                  </>
                                )}
                              </TableCell>
                              <TableCell>
                                {isWp ? <Chip size="small" label="N/A" /> : (
                                  <Chip size="small" color={pick(row, "isAssigned", "IsAssigned") ? "success" : "error"} label={pick(row, "isAssigned", "IsAssigned") ? "Assigned" : "Unassigned"} />
                                )}
                              </TableCell>
                              <TableCell>
                                {isWp ? <Chip size="small" label="N/A" /> : hk ? (
                                  <Chip size="small" color={HOUSEKEEPING_STATE_COLOR[hk] || "default"} label={HOUSEKEEPING_STATE_LABEL[hk] || hk} />
                                ) : (
                                  <Chip size="small" label={pick(row, "isReady", "IsReady") ? "Ready" : "—"} color={pick(row, "isReady", "IsReady") ? "success" : "default"} />
                                )}
                              </TableCell>
                              <TableCell align="right">
                                <Button size="small" component={Link} href={`/hotel-reservation/bookings/view/?id=${pick(row, "bookingId", "BookingId")}`}>Workspace</Button>
                                {!isWp && !pick(row, "isAssigned", "IsAssigned") ? (
                                  <Button size="small" component={Link} href={`/hotel-reservation/bookings/view/?id=${pick(row, "bookingId", "BookingId")}`}>Assign</Button>
                                ) : null}
                                {!isWp && pick(row, "isAssigned", "IsAssigned") && !pick(row, "isReady", "IsReady") ? (
                                  <Button size="small" component={Link} href={hkHref}>Housekeeping</Button>
                                ) : null}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Paper>
            </Grid>

            <Grid item xs={12} lg={5} id="departures">
              <Paper sx={panelSx}>
                <Typography variant="subtitle1" fontWeight={700}>Departures</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Outstanding balances highlighted</Typography>
                {departures.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">No departures on this date.</Typography>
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
                            <TableRow key={pick(row, "bookingId", "BookingId")}>
                              <TableCell>
                                <Typography fontWeight={600} variant="body2">{pick(row, "bookingNo", "BookingNo")}</Typography>
                                {pick(row, "scheduleLabel", "ScheduleLabel") ? (
                                  <Typography variant="caption" display="block">{pick(row, "scheduleLabel", "ScheduleLabel")}</Typography>
                                ) : null}
                                <Typography variant="caption" color="text.secondary">{SETTLEMENT_STATUS_LABEL[pick(row, "settlementStatus", "SettlementStatus")] || ""}</Typography>
                              </TableCell>
                              <TableCell>{pick(row, "guestName", "GuestName")}</TableCell>
                              <TableCell align="right">
                                <Typography color={overdue ? "error" : "text.primary"} fontWeight={overdue ? 700 : 400}>
                                  {bal.toFixed(2)}
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Button size="small" component={Link} href={`/hotel-reservation/bookings/view/?id=${pick(row, "bookingId", "BookingId")}`}>Settle</Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Paper>

              <Paper sx={{ ...panelSx, mt: 2 }}>
                <Typography variant="subtitle2" fontWeight={700} gutterBottom>Quick links</Typography>
                <Stack spacing={1}>
                  <Button component={Link} href={availHref} fullWidth variant="text" sx={{ justifyContent: "flex-start" }}>Availability for {operationalDate}</Button>
                  <Button component={Link} href={`/hotel-reservation/housekeeping/${propertyId ? `?propertyId=${propertyId}` : ""}`} fullWidth variant="text" sx={{ justifyContent: "flex-start" }}>Housekeeping board</Button>
                  <Button component={Link} href="/hotel-reservation/price-quote/" fullWidth variant="text" sx={{ justifyContent: "flex-start" }}>Price quote</Button>
                </Stack>
              </Paper>
            </Grid>
          </Grid>
        </>
      )}
    </>
  );
}