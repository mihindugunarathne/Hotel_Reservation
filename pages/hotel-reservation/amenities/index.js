import React, { useEffect } from "react";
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
import { Chip, FormControl, InputLabel, MenuItem, Pagination, Select, Typography } from "@mui/material";
import { ToastContainer } from "react-toastify";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import { AMENITY_APPLIES_TO_LABEL, CATEGORY } from "@/utils/hotel-reservation/constants";
import AddAmenity from "./create";
import EditAmenity from "./edit";

export default function HotelReservationAmenityList() {
  const { navigate, create, update, remove } = IsPermissionEnabled(CATEGORY.amenity);
  const [appliesFilter, setAppliesFilter] = React.useState("");
  const [activeFilter, setActiveFilter] = React.useState("");

  const {
    data: list,
    totalCount,
    page,
    pageSize,
    search,
    setSearch,
    setPage,
    setExtraQuery,
    fetchData: fetchList,
  } = usePaginatedFetch("HotelReservationAmenity/GetAllAmenityPaged", "", 10, false, false);

  useEffect(() => {
    const extra = {};
    if (appliesFilter) extra.appliesTo = appliesFilter;
    if (activeFilter !== "") extra.isActive = activeFilter;
    setExtraQuery(extra);
    fetchList(1, search, pageSize, false, "", extra);
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appliesFilter, activeFilter]);

  if (!navigate) return <AccessDenied />;

  const pageCount = Math.max(1, Math.ceil((totalCount || 0) / pageSize));

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Amenities</h1>
        <ul>
          <li><Link href="/hotel-reservation/dashboard/">Hotel Reservation</Link></li>
          <li>Amenities</li>
        </ul>
      </div>
      <Grid container spacing={1}>
        <Grid item xs={12} lg={3}>
          <Search className="search-form">
            <StyledInputBase
              placeholder="Search name or code…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                const extra = {};
                if (appliesFilter) extra.appliesTo = appliesFilter;
                if (activeFilter !== "") extra.isActive = activeFilter;
                fetchList(1, e.target.value, pageSize, false, "", extra);
                setPage(1);
              }}
            />
          </Search>
        </Grid>
        <Grid item xs={12} sm={6} lg={2}>
          <FormControl fullWidth size="small">
            <InputLabel>Applies to</InputLabel>
            <Select value={appliesFilter} label="Applies to" onChange={(e) => setAppliesFilter(e.target.value)}>
              <MenuItem value="">All</MenuItem>
              <MenuItem value="1">Accommodation unit</MenuItem>
              <MenuItem value="2">Room</MenuItem>
              <MenuItem value="3">Both</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={6} lg={2}>
          <FormControl fullWidth size="small">
            <InputLabel>Status</InputLabel>
            <Select value={activeFilter} label="Status" onChange={(e) => setActiveFilter(e.target.value)}>
              <MenuItem value="">All</MenuItem>
              <MenuItem value="true">Active</MenuItem>
              <MenuItem value="false">Inactive</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} lg={5} display="flex" justifyContent="end">
          {create ? <AddAmenity fetchItems={() => fetchList(page, search, pageSize)} /> : null}
        </Grid>
        <Grid item xs={12}>
          <TableContainer component={Paper}>
            <Table className="dark-table">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Applies to</TableCell>
                  <TableCell>Display order</TableCell>
                  <TableCell>Active</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!list?.length ? (
                  <TableRow>
                    <TableCell colSpan={6}><Typography color="error">No amenities</Typography></TableCell>
                  </TableRow>
                ) : (
                  list.map((item, i) => (
                    <TableRow key={item.id}>
                      <TableCell>{(page - 1) * pageSize + i + 1}</TableCell>
                      <TableCell>{item.name}</TableCell>
                      <TableCell>{AMENITY_APPLIES_TO_LABEL[item.appliesTo] || item.appliesTo}</TableCell>
                      <TableCell>{item.displayOrder}</TableCell>
                      <TableCell>
                        <Chip size="small" label={item.isActive ? "Yes" : "No"} color={item.isActive ? "success" : "default"} />
                      </TableCell>
                      <TableCell align="right">
                        {update ? <EditAmenity item={item} fetchItems={() => fetchList(page, search, pageSize)} /> : null}
                        {remove ? (
                          <DeleteConfirmationById
                            id={item.id}
                            controller="HotelReservationAmenity/DeleteAmenity"
                            fetchItems={() => fetchList(page, search, pageSize)}
                          />
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
          {totalCount > pageSize ? (
            <Pagination
              sx={{ mt: 2, display: "flex", justifyContent: "center" }}
              count={pageCount}
              page={page}
              onChange={(_, p) => {
                setPage(p);
                const extra = {};
                if (appliesFilter) extra.appliesTo = appliesFilter;
                if (activeFilter !== "") extra.isActive = activeFilter;
                fetchList(p, search, pageSize, false, "", extra);
              }}
            />
          ) : null}
        </Grid>
      </Grid>
    </>
  );
}