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
import { Box, IconButton, Pagination, Tooltip, Typography } from "@mui/material";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import { ToastContainer } from "react-toastify";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import { formatDate } from "@/components/utils/formatHelper";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import { CATEGORY } from "@/utils/hotel-reservation/constants";
import AddGuest from "./create";
import EditGuest from "./edit";

export default function HotelReservationGuestList() {
  const { navigate, create, update, remove } = IsPermissionEnabled(CATEGORY.guest);
  const { data: list, totalCount, page, pageSize, search, setSearch, setPage, fetchData: fetchList } =
    usePaginatedFetch("HotelReservationGuestProfile/GetAllGuestPaged", "", 10, false, false);

  if (!navigate) return <AccessDenied />;

  const pageCount = Math.max(1, Math.ceil((totalCount || 0) / pageSize));

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Guests</h1>
        <ul>
          <li><Link href="/hotel-reservation/dashboard/">Hotel Reservation</Link></li>
          <li>Guests</li>
        </ul>
      </div>
      <Grid container spacing={1}>
        <Grid item xs={12} lg={4}>
          <Search className="search-form">
            <StyledInputBase
              placeholder="Search name, phone, email…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); fetchList(1, e.target.value, pageSize); setPage(1); }}
            />
          </Search>
        </Grid>
        <Grid item xs={12} lg={8} display="flex" justifyContent="end">{create ? <AddGuest fetchItems={() => fetchList()} /> : null}</Grid>
        <Grid item xs={12}>
          <TableContainer component={Paper}>
            <Table className="dark-table">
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
                {!list?.length ? (
                  <TableRow><TableCell colSpan={8}><Typography color="error">No records</Typography></TableCell></TableRow>
                ) : (
                  list.map((item, i) => (
                    <TableRow key={item.id}>
                      <TableCell>{(page - 1) * pageSize + i + 1}</TableCell>
                      <TableCell>
                        <Link href={`/hotel-reservation/guests/view/?id=${item.id}`} style={{ color: "inherit" }}>
                          {item.displayName}
                        </Link>
                      </TableCell>
                      <TableCell>{item.phone || "—"}</TableCell>
                      <TableCell>{item.email || "—"}</TableCell>
                      <TableCell>{item.bookingCount ?? 0}</TableCell>
                      <TableCell>{item.isActive ? "Yes" : "No"}</TableCell>
                      <TableCell>{formatDate(item.createdOn)}</TableCell>
                      <TableCell align="right">
                        <Box component="span" sx={{ display: "inline-flex", alignItems: "center", justifyContent: "flex-end", gap: 0.25 }}>
                          <Tooltip title="Guest profile">
                            <IconButton
                              size="small"
                              component={Link}
                              href={`/hotel-reservation/guests/view/?id=${item.id}`}
                              aria-label="Guest profile"
                            >
                              <PersonOutlineOutlinedIcon color="primary" fontSize="inherit" />
                            </IconButton>
                          </Tooltip>
                          {update ? <EditGuest item={item} fetchItems={fetchList} /> : null}
                          {remove ? (
                            <DeleteConfirmationById
                              id={item.id}
                              controller="HotelReservationGuestProfile/DeleteGuest"
                              fetchItems={fetchList}
                            />
                          ) : null}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
          <Pagination
            count={pageCount}
            page={page}
            onChange={(_, p) => { setPage(p); fetchList(p, search, pageSize); }}
            sx={{ mt: 2, display: "flex", justifyContent: "center" }}
          />
        </Grid>
      </Grid>
    </>
  );
}