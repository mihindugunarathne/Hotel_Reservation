import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  Alert,
  Avatar,
  Box,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { ToastContainer } from "react-toastify";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import HotelOperationsPageHeader from "@/components/hotel-reservation/HotelOperationsPageHeader";
import {
  CATEGORY,
  BOOKING_STATUS_LABEL,
  OCCUPATION_MODE,
  SETTLEMENT_STATUS_LABEL,
} from "@/utils/hotel-reservation/constants";
import { formatOccupation } from "@/utils/hotel-reservation/format";
import { formatDate } from "@/components/utils/formatHelper";
import {
  POS_BLUE,
  POS_INK,
  POS_MUTED,
  posPanelSx,
  posTableCardSx,
} from "@/utils/hotel-reservation/posTheme";
import BASE_URL from "Base/api";
import EditGuest from "./edit";

const money = (v) => Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function guestInitials(name) {
  const parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function HotelReservationGuestProfileView() {
  const router = useRouter();
  const { id } = router.query;
  const { navigate, update } = IsPermissionEnabled(CATEGORY.guest);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const reloadDetail = useCallback(() => {
    if (!navigate || !id) return;
    const token = localStorage.getItem("token");
    setLoading(true);
    fetch(`${BASE_URL}/HotelReservationGuestProfile/GetGuestDetail?id=${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setData(d.result || d.Result))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  useEffect(() => {
    reloadDetail();
  }, [reloadDetail]);

  if (!navigate) return <AccessDenied />;
  if (loading) {
    return (
      <Stack direction="row" justifyContent="center" py={6}>
        <CircularProgress sx={{ color: POS_BLUE }} />
      </Stack>
    );
  }
  if (!data) {
    return (
      <Typography sx={{ color: "#B91C1C", fontWeight: 700, py: 4, textAlign: "center" }}>
        Guest not found
      </Typography>
    );
  }

  const history = data.stayHistory || data.StayHistory || [];
  const upcoming = history.filter((h) => h.isUpcoming);
  const past = history.filter((h) => !h.isUpcoming);

  const renderTable = (rows, title) => (
    <Box sx={{ mt: 3 }}>
      <Typography variant="subtitle1" fontWeight={800} sx={{ color: POS_INK, mb: 1.5 }}>
        {title}
      </Typography>
      {!rows.length ? (
        <Typography variant="body2" sx={{ color: POS_MUTED, fontWeight: 600 }}>
          No reservations
        </Typography>
      ) : (
        <Box sx={posTableCardSx}>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Booking</TableCell>
                  <TableCell>Property</TableCell>
                  <TableCell>Stay</TableCell>
                  <TableCell>Rooms</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Charges</TableCell>
                  <TableCell align="right">Paid</TableCell>
                  <TableCell align="right">Balance</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.bookingId} hover sx={{ "&:hover": { bgcolor: "#F8FAFC" } }}>
                    <TableCell>
                      <Link
                        href={`/hotel-reservation/bookings/view/?id=${row.bookingId}`}
                        style={{ color: POS_BLUE, fontWeight: 800, textDecoration: "none" }}
                      >
                        {row.bookingNo}
                      </Link>
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{row.propertyName || "—"}</TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {formatOccupation(row.checkIn, row.checkOut, { occupationMode: row.occupationMode })}
                      </Typography>
                      {row.occupationMode === OCCUPATION_MODE.StayPackage && row.packageName ? (
                        <Typography variant="caption" display="block" sx={{ color: POS_MUTED }}>
                          {row.packageName}
                        </Typography>
                      ) : null}
                    </TableCell>
                    <TableCell>{row.roomNumbers || row.roomSummary || "—"}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={BOOKING_STATUS_LABEL[row.status] || row.status}
                        sx={{ fontWeight: 800, borderRadius: 1.5, mb: 0.5 }}
                      />
                      <Typography variant="caption" display="block" sx={{ color: POS_MUTED, fontWeight: 600 }}>
                        {SETTLEMENT_STATUS_LABEL[row.settlementStatus] || ""}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>{money(row.chargesTotal)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>{money(row.amountPaid)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>{money(row.balanceDue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}
    </Box>
  );

  return (
    <>
      <ToastContainer />
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
        <IconButton
          component={Link}
          href="/hotel-reservation/guests/"
          aria-label="Back to guests"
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
          Guests list
        </Typography>
      </Stack>

      <HotelOperationsPageHeader
        title={data.displayName}
        subtitle="Guest profile"
        actions={update ? <EditGuest item={data} fetchItems={reloadDetail} asButton /> : null}
      />

      <Paper sx={{ ...posPanelSx, p: { xs: 2, sm: 2.5 } }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", md: "flex-start" }}
        >
          <Stack direction="row" spacing={2} alignItems="flex-start">
            <Avatar sx={{ width: 56, height: 56, fontWeight: 800, bgcolor: POS_BLUE }}>
              {guestInitials(data.displayName)}
            </Avatar>
            <Box>
              <Typography
                variant="overline"
                sx={{ color: POS_MUTED, fontWeight: 800, letterSpacing: 0.6, lineHeight: 1.2 }}
              >
                Contact
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 700, mt: 0.5 }}>
                Phone: {data.phone || "—"}
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 600 }}>
                Email: {data.email || "—"}
              </Typography>
              {data.notes ? (
                <Typography variant="body2" sx={{ color: POS_MUTED, fontWeight: 600, mt: 1.25, maxWidth: 520 }}>
                  {data.notes}
                </Typography>
              ) : null}
              {(data.warnings || []).map((w) => (
                <Alert key={w} severity="warning" sx={{ mt: 1, borderRadius: 2 }}>
                  {w}
                </Alert>
              ))}
            </Box>
          </Stack>
          <Stack spacing={1} alignItems={{ xs: "flex-start", md: "flex-end" }}>
            <Chip
              size="small"
              label={data.isActive ? "Active" : "Inactive"}
              sx={{
                fontWeight: 800,
                borderRadius: 1.5,
                bgcolor: data.isActive ? "#DCFCE7" : "#F1F5F9",
                color: data.isActive ? "#15803D" : POS_MUTED,
              }}
            />
            <Typography variant="caption" sx={{ color: POS_MUTED, fontWeight: 700 }}>
              Created {formatDate(data.createdOn)}
            </Typography>
          </Stack>
        </Stack>
      </Paper>

      {renderTable(upcoming, "Upcoming reservations")}
      {renderTable(past, "Past reservations")}
    </>
  );
}