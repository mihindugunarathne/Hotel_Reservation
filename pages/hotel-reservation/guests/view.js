import React, { useEffect, useState } from "react";
import styles from "@/styles/PageTitle.module.css";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  Alert, Box, Chip, Divider, Grid, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, CircularProgress,
} from "@mui/material";
import { ToastContainer } from "react-toastify";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import { CATEGORY, BOOKING_STATUS_LABEL, OCCUPATION_MODE, SETTLEMENT_STATUS_LABEL } from "@/utils/hotel-reservation/constants";
import { formatOccupation } from "@/utils/hotel-reservation/format";
import { formatDate } from "@/components/utils/formatHelper";
import BASE_URL from "Base/api";
import EditGuest from "./edit";

const money = (v) => Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function HotelReservationGuestProfileView() {
  const router = useRouter();
  const { id } = router.query;
  const { navigate, update } = IsPermissionEnabled(CATEGORY.guest);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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

  if (!navigate) return <AccessDenied />;
  if (loading) return <Box display="flex" justifyContent="center" py={6}><CircularProgress /></Box>;
  if (!data) return <Typography color="error">Guest not found</Typography>;

  const history = data.stayHistory || data.StayHistory || [];
  const upcoming = history.filter((h) => h.isUpcoming);
  const past = history.filter((h) => !h.isUpcoming);

  const renderTable = (rows, title) => (
    <>
      <Typography variant="subtitle1" fontWeight={600} sx={{ mt: 2, mb: 1 }}>{title}</Typography>
      {!rows.length ? (
        <Typography variant="body2" color="text.secondary">No reservations</Typography>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small" className="dark-table">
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
                <TableRow key={row.bookingId}>
                  <TableCell>
                    <Link href={`/hotel-reservation/bookings/view/?id=${row.bookingId}`}>
                      {row.bookingNo}
                    </Link>
                  </TableCell>
                  <TableCell>{row.propertyName || "—"}</TableCell>
                  <TableCell>
                    {formatOccupation(row.checkIn, row.checkOut, { occupationMode: row.occupationMode })}
                    {row.occupationMode === OCCUPATION_MODE.StayPackage && row.packageName ? (
                      <Typography variant="caption" display="block">{row.packageName}</Typography>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    {row.roomNumbers || row.roomSummary || "—"}
                  </TableCell>
                  <TableCell>
                    <Chip size="small" label={BOOKING_STATUS_LABEL[row.status] || row.status} />
                    <Typography variant="caption" display="block">
                      {SETTLEMENT_STATUS_LABEL[row.settlementStatus] || ""}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">{money(row.chargesTotal)}</TableCell>
                  <TableCell align="right">{money(row.amountPaid)}</TableCell>
                  <TableCell align="right">{money(row.balanceDue)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </>
  );

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>{data.displayName}</h1>
        <ul>
          <li><Link href="/hotel-reservation/guests/">Guests</Link></li>
          <li>Profile</li>
        </ul>
      </div>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="flex-start">
          <Grid item xs={12} md={8}>
            <Typography variant="overline" color="text.secondary">Contact</Typography>
            <Typography variant="body1">Phone: {data.phone || "—"}</Typography>
            <Typography variant="body1">Email: {data.email || "—"}</Typography>
            {data.notes ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{data.notes}</Typography>
            ) : null}
            {(data.warnings || []).map((w) => (
              <Alert key={w} severity="warning" sx={{ mt: 1 }}>{w}</Alert>
            ))}
          </Grid>
          <Grid item xs={12} md={4} textAlign={{ xs: "left", md: "right" }}>
            {data.isActive ? <Chip label="Active" color="success" size="small" /> : <Chip label="Inactive" size="small" />}
            {update ? <Box sx={{ mt: 1 }}><EditGuest item={data} fetchItems={() => router.reload()} /></Box> : null}
            <Typography variant="caption" display="block" sx={{ mt: 1 }}>Created {formatDate(data.createdOn)}</Typography>
          </Grid>
        </Grid>
      </Paper>

      <Divider />
      {renderTable(upcoming, "Upcoming reservations")}
      {renderTable(past, "Past reservations")}
    </>
  );
}