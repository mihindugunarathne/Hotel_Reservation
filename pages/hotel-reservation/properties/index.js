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
import { Box, Button, IconButton, Tooltip, Typography } from "@mui/material";
import BorderColorIcon from "@mui/icons-material/BorderColor";
import { ToastContainer } from "react-toastify";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import { CATEGORY, PRICING_MODE } from "@/utils/hotel-reservation/constants";
import { pick } from "@/utils/hotel-reservation/api";

function propertyRoomCount(item) {
  const physical = pick(item, "roomCount", "RoomCount");
  if (physical != null && physical !== "") return Number(physical) || 0;
  const rooms = item.rooms ?? item.Rooms ?? [];
  const qty = rooms.reduce((sum, r) => sum + (Number(r.quantity ?? r.Quantity) || 0), 0);
  return qty || rooms.length;
}

export default function HotelReservationPropertyList() {
  const { navigate, create, remove } = IsPermissionEnabled(CATEGORY.property);
  const { data: list, page, pageSize, search, setSearch, fetchData: fetchList } =
    usePaginatedFetch("HotelReservationProperty/GetAllPropertyPaged", "", 10, false, false);

  if (!navigate) return <AccessDenied />;

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Properties</h1>
        <ul><li><Link href="/hotel-reservation/dashboard/">Hotel Reservation</Link></li><li>Properties</li></ul>
      </div>
      <Grid container spacing={1}>
        <Grid item xs={12} lg={4}>
          <Search className="search-form">
            <StyledInputBase placeholder="Search…" value={search} onChange={(e) => { setSearch(e.target.value); fetchList(1, e.target.value, pageSize); }} />
          </Search>
        </Grid>
        <Grid item xs={12} lg={8} display="flex" justifyContent="end">
          {create ? <Link href="/hotel-reservation/properties/edit/"><Button variant="outlined">+ add new</Button></Link> : null}
        </Grid>
        <Grid item xs={12}>
          <TableContainer component={Paper}>
            <Table className="dark-table">
              <TableHead><TableRow>
                <TableCell>#</TableCell><TableCell>Name</TableCell><TableCell>Pricing</TableCell><TableCell>Rooms</TableCell><TableCell>Active</TableCell><TableCell align="right">Action</TableCell>
              </TableRow></TableHead>
              <TableBody>
                {!list?.length ? <TableRow><TableCell colSpan={6}><Typography color="error">No records</Typography></TableCell></TableRow> :
                list.map((item, i) => (
                  <TableRow key={item.id}>
                    <TableCell>{(page - 1) * pageSize + i + 1}</TableCell>
                    <TableCell>{item.name}</TableCell>
                    <TableCell>{item.pricingMode === PRICING_MODE.Fixed ? "Fixed" : "Sum of rooms"}</TableCell>
                    <TableCell>{propertyRoomCount(item)}</TableCell>
                    <TableCell>{item.isActive ? "Active" : "Inactive"}</TableCell>
                    <TableCell align="right">
                      <Box component="span" sx={{ display: "inline-flex", alignItems: "center", justifyContent: "flex-end", gap: 0.25 }}>
                        <Tooltip title="Edit">
                          <IconButton
                            size="small"
                            component={Link}
                            href={`/hotel-reservation/properties/edit/?id=${item.id}`}
                            aria-label="Edit property"
                          >
                            <BorderColorIcon color="primary" fontSize="inherit" />
                          </IconButton>
                        </Tooltip>
                        {remove ? (
                          <DeleteConfirmationById id={item.id} controller="HotelReservationProperty/DeleteProperty" fetchItems={fetchList} />
                        ) : null}
                      </Box>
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