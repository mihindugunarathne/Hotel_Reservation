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
import { Typography, Chip } from "@mui/material";
import { ToastContainer } from "react-toastify";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import { CATEGORY } from "@/utils/hotel-reservation/constants";
import AddMealPlan from "./create";
import EditMealPlan from "./edit";

export default function HotelReservationMealPlanList() {
  const { navigate, create, update, remove } = IsPermissionEnabled(CATEGORY.mealPlan);
  const { data: list, page, pageSize, search, setSearch, fetchData: fetchList } =
    usePaginatedFetch("HotelReservationMealPlan/GetAllMealPlanPaged", "", 10, false, false);

  if (!navigate) return <AccessDenied />;

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Meal Plans</h1>
        <ul><li><Link href="/hotel-reservation/dashboard/">Hotel Reservation</Link></li><li>Meal Plans</li></ul>
      </div>
      <Grid container spacing={1}>
        <Grid item xs={12} lg={4}>
          <Search className="search-form">
            <StyledInputBase placeholder="Search…" value={search} onChange={(e) => { setSearch(e.target.value); fetchList(1, e.target.value, pageSize); }} />
          </Search>
        </Grid>
        <Grid item xs={12} lg={8} display="flex" justifyContent="end">{create ? <AddMealPlan fetchItems={() => fetchList()} /> : null}</Grid>
        <Grid item xs={12}>
          <TableContainer component={Paper}>
            <Table className="dark-table">
              <TableHead><TableRow>
                <TableCell>#</TableCell><TableCell>Name</TableCell><TableCell>Code</TableCell><TableCell>Meals</TableCell><TableCell>Active</TableCell><TableCell align="right">Action</TableCell>
              </TableRow></TableHead>
              <TableBody>
                {!list?.length ? <TableRow><TableCell colSpan={6}><Typography color="error">No records</Typography></TableCell></TableRow> :
                list.map((item, i) => (
                  <TableRow key={item.id}>
                    <TableCell>{(page - 1) * pageSize + i + 1}</TableCell>
                    <TableCell>{item.name}{item.isSystem ? <Chip size="small" label="System" sx={{ ml: 1 }} /> : null}</TableCell>
                    <TableCell>{item.code}</TableCell>
                    <TableCell>{(item.mealNames || []).join(", ") || "—"}</TableCell>
                    <TableCell>{item.isActive ? "Active" : "Inactive"}</TableCell>
                    <TableCell align="right">
                      {update ? <EditMealPlan item={item} fetchItems={fetchList} /> : null}
                      {remove ? <DeleteConfirmationById id={item.id} controller="HotelReservationMealPlan/DeleteMealPlan" fetchItems={fetchList} /> : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>
      </Grid>
    </>
  );
}