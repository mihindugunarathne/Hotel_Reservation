import React from "react";
import Link from "next/link";
import {
  Box,
  Chip,
  CircularProgress,
  IconButton,
  InputAdornment,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import SearchIcon from "@mui/icons-material/Search";
import { ToastContainer } from "react-toastify";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import { formatDate } from "@/components/utils/formatHelper";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import HotelOperationsPageHeader from "@/components/hotel-reservation/HotelOperationsPageHeader";
import HotelOperationsTablePagination from "@/components/hotel-reservation/HotelOperationsTablePagination";
import { CATEGORY } from "@/utils/hotel-reservation/constants";
import {
  POS_BLUE,
  POS_MUTED,
  posSearchFieldSx,
  posTableCardSx,
} from "@/utils/hotel-reservation/posTheme";
import AddGuest from "./create";
import EditGuest from "./edit";

const actionIconSx = { width: 40, height: 40 };

export default function HotelReservationGuestList() {
  const { navigate, create, update, remove } = IsPermissionEnabled(CATEGORY.guest);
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
  } = usePaginatedFetch("HotelReservationGuestProfile/GetAllGuestPaged", "", 10, false, false);

  if (!navigate) return <AccessDenied />;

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
        title="Guests"
        subtitle="Profiles and stay history"
        actions={create ? <AddGuest fetchItems={() => fetchList(page, search, pageSize)} triggerVariant="outlined" /> : null}
      />

      <Stack spacing={2}>
        <TextField
          fullWidth
          placeholder="Search name, phone, email…"
          value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
              fetchList(1, e.target.value, pageSize);
            }}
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
                  <TableCell>Name</TableCell>
                  <TableCell>Phone</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Reservations</TableCell>
                  <TableCell>Active</TableCell>
                  <TableCell>Created</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading && !list?.length ? (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <Stack direction="row" justifyContent="center" py={4}>
                        <CircularProgress size={32} sx={{ color: POS_BLUE }} />
                      </Stack>
                    </TableCell>
                  </TableRow>
                ) : !list?.length ? (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <Typography sx={{ color: POS_MUTED, fontWeight: 600, py: 3, textAlign: "center" }}>
                        No guests match your search.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  list.map((item, i) => (
                    <TableRow key={item.id} hover sx={{ "&:hover": { bgcolor: "#F8FAFC" } }}>
                      <TableCell sx={{ fontWeight: 700, color: POS_MUTED }}>{(page - 1) * pageSize + i + 1}</TableCell>
                      <TableCell>
                        <Link
                          href={`/hotel-reservation/guests/view/?id=${item.id}`}
                          style={{ color: POS_BLUE, fontWeight: 800, textDecoration: "none" }}
                        >
                          {item.displayName}
                        </Link>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{item.phone || "—"}</TableCell>
                      <TableCell>{item.email || "—"}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{item.bookingCount ?? 0}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={item.isActive ? "Yes" : "No"}
                          sx={{
                            fontWeight: 800,
                            borderRadius: 1.5,
                            bgcolor: item.isActive ? "#DCFCE7" : "#F1F5F9",
                            color: item.isActive ? "#15803D" : POS_MUTED,
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{formatDate(item.createdOn)}</TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.25} justifyContent="flex-end" alignItems="center">
                          <Tooltip title="Guest profile">
                            <IconButton
                              size="medium"
                              component={Link}
                              href={`/hotel-reservation/guests/view/?id=${item.id}`}
                              aria-label="Guest profile"
                              sx={actionIconSx}
                            >
                              <PersonOutlineOutlinedIcon sx={{ color: POS_BLUE }} />
                            </IconButton>
                          </Tooltip>
                          {update ? (
                            <EditGuest item={item} fetchItems={() => fetchList(page, search, pageSize)} touchTargets />
                          ) : null}
                          {remove ? (
                            <DeleteConfirmationById
                              id={item.id}
                              controller="HotelReservationGuestProfile/DeleteGuest"
                              fetchItems={() => fetchList(page, search, pageSize)}
                            />
                          ) : null}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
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
    </>
  );
}