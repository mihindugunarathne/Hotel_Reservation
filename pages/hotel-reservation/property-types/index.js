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
import { Pagination, FormControl, Typography, InputLabel, MenuItem, Select, Chip } from "@mui/material";
import { ToastContainer } from "react-toastify";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import { formatDate } from "@/components/utils/formatHelper";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import { CATEGORY } from "@/utils/hotel-reservation/constants";
import AddPropertyType from "./create";
import EditPropertyType from "./edit";

export default function HotelReservationPropertyTypeList() {
  const { navigate, create, update, remove } = IsPermissionEnabled(CATEGORY.propertyType);
  const controller = "HotelReservationPropertyType/DeletePropertyType";
  const { data: list, totalCount, page, pageSize, search, setPage, setPageSize, setSearch, fetchData: fetchList } =
    usePaginatedFetch("HotelReservationPropertyType/GetAllPropertyTypePaged", "", 10, false, false);

  if (!navigate) return <AccessDenied />;

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Accommodation Types</h1>
        <ul>
          <li><Link href="/hotel-reservation/dashboard/">Hotel Reservation</Link></li>
          <li>Accommodation Types</li>
        </ul>
      </div>
      <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}>
        <Grid item xs={12} lg={4}>
          <Search className="search-form">
            <StyledInputBase placeholder="Search…" value={search} onChange={(e) => { setSearch(e.target.value); fetchList(1, e.target.value, pageSize); setPage(1); }} />
          </Search>
        </Grid>
        <Grid item xs={12} lg={8} mb={1} display="flex" justifyContent="end">
          {create ? <AddPropertyType fetchItems={() => fetchList()} /> : null}
        </Grid>
        <Grid item xs={12}>
          <TableContainer component={Paper}>
            <Table className="dark-table">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Code</TableCell>
                  <TableCell>Order</TableCell>
                  <TableCell>Active</TableCell>
                  <TableCell>Created</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!list?.length ? (
                  <TableRow><TableCell colSpan={7}><Typography color="error">No records</Typography></TableCell></TableRow>
                ) : list.map((item, index) => (
                  <TableRow key={item.id}>
                    <TableCell>{(page - 1) * pageSize + index + 1}</TableCell>
                    <TableCell>{item.name}{item.isSystem ? <Chip size="small" label="System" sx={{ ml: 1 }} /> : null}</TableCell>
                    <TableCell>{item.code || "—"}</TableCell>
                    <TableCell>{item.displayOrder}</TableCell>
                    <TableCell>{item.isActive ? <span className="successBadge">Active</span> : <span className="dangerBadge">Inactive</span>}</TableCell>
                    <TableCell>{formatDate(item.createdOn)}</TableCell>
                    <TableCell align="right">
                      {update ? <EditPropertyType item={item} fetchItems={fetchList} /> : null}
                      {remove ? <DeleteConfirmationById id={item.id} controller={controller} fetchItems={fetchList} /> : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Grid container justifyContent="space-between" mt={2} mb={2}>
              <Pagination count={totalCount ? Math.ceil(totalCount / pageSize) : 1} page={page} onChange={(_, v) => { setPage(v); fetchList(v, search, pageSize); }} color="primary" shape="rounded" />
              <FormControl size="small" sx={{ mr: 2, width: "100px" }}>
                <InputLabel>Page Size</InputLabel>
                <Select value={pageSize} label="Page Size" onChange={(e) => { const s = e.target.value; setPageSize(s); setPage(1); fetchList(1, search, s); }}>
                  <MenuItem value={5}>5</MenuItem>
                  <MenuItem value={10}>10</MenuItem>
                  <MenuItem value={25}>25</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </TableContainer>
        </Grid>
      </Grid>
    </>
  );
}