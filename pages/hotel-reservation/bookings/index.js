import React from "react";
import styles from "@/styles/PageTitle.module.css";
import Link from "next/link";
import Grid from "@mui/material/Grid";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";
import { Button, Typography } from "@mui/material";
import { ToastContainer } from "react-toastify";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import {
  BOOKING_KIND_LABEL,
  BOOKING_STATUS_LABEL,
  CATEGORY,
  SETTLEMENT_STATUS_LABEL,
} from "@/utils/hotel-reservation/constants";
import { money } from "@/utils/hotel-reservation/api";
import { formatOccupation } from "@/utils/hotel-reservation/format";
import CheckInDialog from "./CheckInDialog";
import CheckOutDialog from "./CheckOutDialog";
import BookingListRowMenu from "./BookingListRowMenu";

export default function HotelReservationBookingList() {
  const { navigate, create, update, remove, approve1, approve2 } = IsPermissionEnabled(CATEGORY.booking);
  const { data: list, page, pageSize, search, setSearch, fetchData: fetchList } =
    usePaginatedFetch("HotelReservationBooking/GetAllBookingPaged", "", 10, false, false);
  const [checkInId, setCheckInId] = React.useState(null);
  const [checkOutId, setCheckOutId] = React.useState(null);

  if (!navigate) return <AccessDenied />;

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Bookings</h1>
        <ul><li><Link href="/hotel-reservation/dashboard/">Hotel Reservation</Link></li><li>Bookings</li></ul>
      </div>
      <Grid container spacing={1}>
        <Grid item xs={12} lg={4}>
          <Search className="search-form">
            <StyledInputBase placeholder="Search guest or booking no…" value={search} onChange={(e) => { setSearch(e.target.value); fetchList(1, e.target.value, pageSize); }} />
          </Search>
        </Grid>
        <Grid item xs={12} lg={8} display="flex" justifyContent="end">
          {create ? <Link href="/hotel-reservation/bookings/edit/"><Button variant="outlined">+ add booking</Button></Link> : null}
        </Grid>
        <Grid item xs={12}>
          <TableContainer component={Paper}>
            <Table className="dark-table">
              <TableHead><TableRow>
                <TableCell>#</TableCell><TableCell>No</TableCell><TableCell>Type</TableCell><TableCell>Guest</TableCell><TableCell>Property</TableCell><TableCell>Stay</TableCell><TableCell>Charges</TableCell><TableCell>Balance</TableCell><TableCell>Settlement</TableCell><TableCell>Status</TableCell><TableCell align="right">Action</TableCell>
              </TableRow></TableHead>
              <TableBody>
                {!list?.length ? (
                  <TableRow>
                    <TableCell colSpan={11}>
                      <Typography color="text.secondary">No bookings match your search.</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                list.map((item, i) => (
                  <TableRow key={item.id}>
                    <TableCell sx={{ width: 48 }}>{(page - 1) * pageSize + i + 1}</TableCell>
                    <TableCell sx={{ minWidth: 120, whiteSpace: "nowrap" }}>
                      <Link href={`/hotel-reservation/bookings/view/?id=${item.id}`}>{item.bookingNo}</Link>
                    </TableCell>
                    <TableCell sx={{ minWidth: 100 }}>
                      {BOOKING_KIND_LABEL[item.bookingKind] || "Whole property"}
                      {item.roomSummary ? (
                        <Typography variant="caption" display="block" color="text.secondary" sx={{ whiteSpace: "normal" }}>
                          {item.roomSummary}
                        </Typography>
                      ) : null}
                    </TableCell>
                    <TableCell sx={{ minWidth: 120 }}>{item.guestName}</TableCell>
                    <TableCell sx={{ minWidth: 100 }}>{item.propertyName}</TableCell>
                    <TableCell sx={{ minWidth: 180, whiteSpace: "normal" }}>
                      {formatOccupation(item.checkIn, item.checkOut, {
                        units: item.units,
                        basis: item.basis,
                        occupationMode: item.occupationMode,
                      })}
                      {item.packageNameSnapshot ? (
                        <Typography variant="caption" display="block">{item.packageNameSnapshot}</Typography>
                      ) : null}
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>{money(item.chargesTotal ?? item.ChargesTotal ?? item.total)}</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>{money(item.balanceDue ?? item.BalanceDue)}</TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {SETTLEMENT_STATUS_LABEL[item.settlementStatus ?? item.SettlementStatus] || "—"}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{BOOKING_STATUS_LABEL[item.status] || item.status}</TableCell>
                    <TableCell align="right" sx={{ minWidth: 200, whiteSpace: "nowrap" }}>
                      <BookingListRowMenu
                        item={item}
                        update={update}
                        remove={remove}
                        approve1={approve1}
                        approve2={approve2}
                        onCheckIn={setCheckInId}
                        onCheckOut={setCheckOutId}
                        fetchList={() => fetchList(page, search, pageSize)}
                      />
                    </TableCell>
                  </TableRow>
                )))}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>
      </Grid>
      <CheckInDialog
        open={!!checkInId}
        bookingId={checkInId}
        onClose={() => setCheckInId(null)}
        onDone={() => fetchList(page, search, pageSize)}
      />
      <CheckOutDialog
        open={!!checkOutId}
        bookingId={checkOutId}
        onClose={() => setCheckOutId(null)}
        onDone={() => fetchList(page, search, pageSize)}
      />
    </>
  );
}
