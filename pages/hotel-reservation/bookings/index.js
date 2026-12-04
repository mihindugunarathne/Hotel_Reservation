import React from "react";
import Link from "next/link";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  InputAdornment,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import { ToastContainer } from "react-toastify";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import HotelOperationsPageHeader from "@/components/hotel-reservation/HotelOperationsPageHeader";
import HotelOperationsTablePagination from "@/components/hotel-reservation/HotelOperationsTablePagination";
import {
  BOOKING_KIND_LABEL,
  BOOKING_STATUS,
  BOOKING_STATUS_LABEL,
  CATEGORY,
  SETTLEMENT_STATUS_LABEL,
} from "@/utils/hotel-reservation/constants";
import { money } from "@/utils/hotel-reservation/api";
import { formatOccupation } from "@/utils/hotel-reservation/format";
import {
  POS_BLUE,
  POS_MUTED,
  posHeaderAddButtonSx,
  posSearchFieldSx,
  posTableCardSx,
} from "@/utils/hotel-reservation/posTheme";
import CheckInDialog from "./CheckInDialog";
import CheckOutDialog from "./CheckOutDialog";
import BookingListRowMenu from "./BookingListRowMenu";

function statusChipColor(status) {
  switch (status) {
    case BOOKING_STATUS.Confirmed:
      return { bg: "#DBEAFE", color: "#1D4ED8" };
    case BOOKING_STATUS.CheckedIn:
      return { bg: "#DCFCE7", color: "#15803D" };
    case BOOKING_STATUS.CheckedOut:
      return { bg: "#F1F5F9", color: "#475569" };
    case BOOKING_STATUS.Cancelled:
      return { bg: "#FEE2E2", color: "#B91C1C" };
  }
  return { bg: "#FEF3C7", color: "#B45309" };
}

export default function HotelReservationBookingList() {
  const { navigate, create, update, remove, approve1, approve2 } = IsPermissionEnabled(CATEGORY.booking);
  const {
    data: list,
    totalCount,
    page,
    pageSize,
    search,
    setSearch,
    setPage,
    setPageSize,
    fetchData: fetchList,
    loading,
  } = usePaginatedFetch("HotelReservationBooking/GetAllBookingPaged", "", 10, false, false);
  const [checkInId, setCheckInId] = React.useState(null);
  const [checkOutId, setCheckOutId] = React.useState(null);

  if (!navigate) return <AccessDenied />;

  const onSearchChange = (value) => {
    setSearch(value);
    setPage(1);
    fetchList(1, value, pageSize);
  };

  const onPageChange = (p) => {
    setPage(p);
    fetchList(p, search, pageSize);
  };

  const onPageSizeChange = (size) => {
    setPageSize(size);
    setPage(1);
    fetchList(1, search, size);
  };

  return (
    <>
      <ToastContainer />
      <HotelOperationsPageHeader
        title="Bookings"
        subtitle="Front desk reservations"
        actions={create ? (
          <Button
            component={Link}
            href="/hotel-reservation/bookings/edit/"
            variant="contained"
            startIcon={<AddIcon />}
            sx={posHeaderAddButtonSx}
          >
            Add booking
          </Button>
        ) : null}
      />

      <Stack spacing={2}>
        <TextField
          fullWidth
          placeholder="Search guest or booking no…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          sx={posSearchFieldSx}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: POS_MUTED, fontSize: 22 }} />
              </InputAdornment>
            ),
          }}
        />

        <Box sx={posTableCardSx}>
          <TableContainer>
            <Table size="medium">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>No</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Guest</TableCell>
                  <TableCell>Property</TableCell>
                  <TableCell>Stay</TableCell>
                  <TableCell align="right">Charges</TableCell>
                  <TableCell align="right">Balance</TableCell>
                  <TableCell>Settlement</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading && !list?.length ? (
                  <TableRow>
                    <TableCell colSpan={11}>
                      <Stack direction="row" justifyContent="center" py={4}>
                        <CircularProgress size={32} sx={{ color: POS_BLUE }} />
                      </Stack>
                    </TableCell>
                  </TableRow>
                ) : !list?.length ? (
                  <TableRow>
                    <TableCell colSpan={11}>
                      <Typography sx={{ color: POS_MUTED, fontWeight: 600, py: 3, textAlign: "center" }}>
                        No bookings match your search.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  list.map((item, i) => {
                    const status = item.status ?? item.Status;
                    const chip = statusChipColor(status);
                    return (
                      <TableRow key={item.id} hover sx={{ "&:hover": { bgcolor: "#F8FAFC" } }}>
                        <TableCell sx={{ width: 48, fontWeight: 700, color: POS_MUTED }}>
                          {(page - 1) * pageSize + i + 1}
                        </TableCell>
                        <TableCell sx={{ minWidth: 120, whiteSpace: "nowrap" }}>
                          <Link
                            href={`/hotel-reservation/bookings/view/?id=${item.id}`}
                            style={{ color: POS_BLUE, fontWeight: 800, textDecoration: "none" }}
                          >
                            {item.bookingNo}
                          </Link>
                        </TableCell>
                        <TableCell sx={{ minWidth: 100 }}>
                          <Typography fontWeight={700} fontSize={14}>
                            {BOOKING_KIND_LABEL[item.bookingKind] || "Whole property"}
                          </Typography>
                          {item.roomSummary ? (
                            <Typography variant="caption" display="block" sx={{ color: POS_MUTED, whiteSpace: "normal" }}>
                              {item.roomSummary}
                            </Typography>
                          ) : null}
                        </TableCell>
                        <TableCell sx={{ minWidth: 120, fontWeight: 700 }}>{item.guestName}</TableCell>
                        <TableCell sx={{ minWidth: 100 }}>{item.propertyName}</TableCell>
                        <TableCell sx={{ minWidth: 180, whiteSpace: "normal" }}>
                          {formatOccupation(item.checkIn, item.checkOut, {
                            units: item.units,
                            basis: item.basis,
                            occupationMode: item.occupationMode,
                          })}
                          {item.packageNameSnapshot ? (
                            <Typography variant="caption" display="block" sx={{ color: POS_MUTED, mt: 0.25 }}>
                              {item.packageNameSnapshot}
                            </Typography>
                          ) : null}
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: "nowrap", fontWeight: 700 }}>
                          {money(item.chargesTotal ?? item.ChargesTotal ?? item.total)}
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: "nowrap", fontWeight: 700 }}>
                          {money(item.balanceDue ?? item.BalanceDue)}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap", fontWeight: 600, color: POS_MUTED }}>
                          {SETTLEMENT_STATUS_LABEL[item.settlementStatus ?? item.SettlementStatus] || "—"}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          <Chip
                            size="small"
                            label={BOOKING_STATUS_LABEL[status] || status}
                            sx={{
                              fontWeight: 800,
                              bgcolor: chip.bg,
                              color: chip.color,
                              borderRadius: 1.5,
                            }}
                          />
                        </TableCell>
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
                            touchTargets
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        <HotelOperationsTablePagination
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </Stack>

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