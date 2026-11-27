import React, { useEffect, useState } from "react";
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
import { Button, Chip, FormControl, InputLabel, MenuItem, Pagination, Select, Typography } from "@mui/material";
import QrCode2Icon from "@mui/icons-material/QrCode2";
import { ToastContainer } from "react-toastify";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import { CATEGORY } from "@/utils/hotel-reservation/constants";
import BASE_URL from "Base/api";
import { formatAccommodationUnitTableCell } from "@/utils/hotel-reservation/formatAccommodationUnit";
import AddPhysicalRoom from "./create";
import EditPhysicalRoom from "./edit";
import RoomMenuQrDialog from "@/components/hotel-reservation/RoomMenuQrDialog";

export default function HotelReservationPhysicalRoomList() {
  const { navigate, create, update, remove } = IsPermissionEnabled(CATEGORY.property);
  const [properties, setProperties] = useState([]);
  const [propertyFilter, setPropertyFilter] = useState("");
  const [roomTypes, setRoomTypes] = useState([]);
  const [qrRoom, setQrRoom] = useState(null);

  const {
    data: list,
    totalCount,
    page,
    pageSize,
    search,
    setSearch,
    setPage,
    setPageSize,
    setExtraQuery,
    fetchData: fetchList,
  } = usePaginatedFetch(
    "HotelReservationPhysicalRoom/GetAllPhysicalRoomPaged",
    "",
    10,
    false,
    false
  );

  useEffect(() => {
    if (!navigate) return;
    const token = localStorage.getItem("token");
    const hdr = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${BASE_URL}/HotelReservationProperty/GetActiveProperties`, { headers: hdr }).then((r) => r.json()),
      fetch(`${BASE_URL}/HotelReservationRoomType/GetActiveRoomTypes`, { headers: hdr }).then((r) => r.json()),
    ]).then(([p, rt]) => {
      setProperties(p.result || p.Result || []);
      setRoomTypes(rt.result || rt.Result || []);
    });
  }, [navigate]);

  useEffect(() => {
    const extra = propertyFilter ? { propertyId: propertyFilter } : {};
    setExtraQuery(extra);
    fetchList(1, search, pageSize, false, "", extra);
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyFilter]);

  if (!navigate) return <AccessDenied />;

  const pageCount = Math.max(1, Math.ceil((totalCount || 0) / pageSize));

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Rooms</h1>
        <ul>
          <li><Link href="/hotel-reservation/dashboard/">Hotel Reservation</Link></li>
          <li>Rooms</li>
        </ul>
      </div>
      <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}>
        <Grid item xs={12} lg={4}>
          <Search className="search-form">
            <StyledInputBase
              placeholder="Search room no, floor, property…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                fetchList(1, e.target.value, pageSize);
                setPage(1);
              }}
            />
          </Search>
        </Grid>
        <Grid item xs={12} lg={4}>
          <FormControl fullWidth size="small">
            <InputLabel>Property</InputLabel>
            <Select value={propertyFilter} label="Property" onChange={(e) => setPropertyFilter(e.target.value)}>
              <MenuItem value="">All properties</MenuItem>
              {properties.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} lg={4} mb={1} display="flex" justifyContent="end">
          {create ? (
            <AddPhysicalRoom
              fetchItems={() => fetchList(page, search, pageSize)}
              propertyOptions={properties}
              roomTypeOptions={roomTypes}
            />
          ) : null}
        </Grid>
        <Grid item xs={12}>
          <TableContainer component={Paper}>
            <Table className="dark-table">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Room</TableCell>
                  <TableCell>Property</TableCell>
                  <TableCell>Accommodation unit</TableCell>
                  <TableCell>Room type</TableCell>
                  <TableCell>Floor</TableCell>
                  <TableCell>Amenities</TableCell>
                  <TableCell>Capacity</TableCell>
                  <TableCell>Active</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!list?.length ? (
                  <TableRow>
                    <TableCell colSpan={10}><Typography color="error">No rooms</Typography></TableCell>
                  </TableRow>
                ) : (
                  list.map((item, i) => (
                    <TableRow key={item.id}>
                      <TableCell>{(page - 1) * pageSize + i + 1}</TableCell>
                      <TableCell>{item.roomNumber}</TableCell>
                      <TableCell>
                        <Link href={`/hotel-reservation/properties/edit/?id=${item.propertyId}`}>{item.propertyName}</Link>
                      </TableCell>
                      <TableCell>
                        {formatAccommodationUnitTableCell(item.accommodationUnitName, item.accommodationUnitTypeName)}
                      </TableCell>
                      <TableCell>{item.roomTypeName}</TableCell>
                      <TableCell>{item.floor || "—"}</TableCell>
                      <TableCell>
                        <Typography variant="body2" noWrap title={item.amenityLabel || ""} sx={{ maxWidth: 180 }}>
                          {item.amenityLabel || "—"}
                        </Typography>
                      </TableCell>
                      <TableCell>{item.maxOccupancy ?? "—"}</TableCell>
                      <TableCell>
                        <Chip size="small" label={item.isActive ? "Yes" : "No"} color={item.isActive ? "success" : "default"} />
                      </TableCell>
                      <TableCell align="right">
                        {navigate ? (
                          <Button
                            size="small"
                            startIcon={<QrCode2Icon />}
                            onClick={() =>
                              setQrRoom({
                                id: item.id,
                                roomNumber: item.roomNumber,
                                propertyName: item.propertyName,
                              })
                            }
                          >
                            QR menu
                          </Button>
                        ) : null}
                        {update ? (
                          <EditPhysicalRoom
                            item={item}
                            fetchItems={() => fetchList(page, search, pageSize)}
                            roomTypeOptions={roomTypes}
                            propertyOptions={properties}
                          />
                        ) : null}
                        {remove ? (
                          <DeleteConfirmationById
                            id={item.id}
                            controller="HotelReservationPhysicalRoom/DeletePhysicalRoom"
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
                fetchList(p, search, pageSize);
              }}
            />
          ) : null}
        </Grid>
      </Grid>
      <RoomMenuQrDialog
        open={!!qrRoom}
        onClose={() => setQrRoom(null)}
        physicalRoomId={qrRoom?.id}
        roomNumber={qrRoom?.roomNumber}
        propertyName={qrRoom?.propertyName}
      />
    </>
  );
}