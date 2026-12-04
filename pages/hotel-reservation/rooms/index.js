import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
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
import QrCode2Icon from "@mui/icons-material/QrCode2";
import SearchIcon from "@mui/icons-material/Search";
import { ToastContainer } from "react-toastify";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import HotelOperationsPageHeader from "@/components/hotel-reservation/HotelOperationsPageHeader";
import HotelOperationsTablePagination from "@/components/hotel-reservation/HotelOperationsTablePagination";
import { CATEGORY } from "@/utils/hotel-reservation/constants";
import BASE_URL from "Base/api";
import { formatAccommodationUnitTableCell } from "@/utils/hotel-reservation/formatAccommodationUnit";
import {
  POS_BLUE,
  POS_MUTED,
  posOutlinedButtonSx,
  posSearchFieldSx,
  posTableCardSx,
} from "@/utils/hotel-reservation/posTheme";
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
    loading,
  } = usePaginatedFetch(
    "HotelReservationPhysicalRoom/GetAllPhysicalRoomPaged",
    "",
    10,
    false,
    false,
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
        title="Rooms"
        subtitle="Physical rooms and QR menus"
        actions={create ? (
          <AddPhysicalRoom
            fetchItems={() => fetchList(page, search, pageSize)}
            propertyOptions={properties}
            roomTypeOptions={roomTypes}
            triggerVariant="outlined"
          />
        ) : null}
      />

      <Stack spacing={2}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1.5}>
          <TextField
            fullWidth
            placeholder="Search room no, floor, property…"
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
          <FormControl
            size="small"
            sx={{
              minWidth: { xs: "100%", md: 220 },
              "& .MuiOutlinedInput-root": { borderRadius: 2.5, minHeight: 48, bgcolor: "#fff", fontWeight: 600 },
            }}
          >
            <InputLabel>Property</InputLabel>
            <Select value={propertyFilter} label="Property" onChange={(e) => setPropertyFilter(e.target.value)}>
              <MenuItem value="">All properties</MenuItem>
              {properties.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        <Box sx={posTableCardSx}>
          <TableContainer>
            <Table size="medium">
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
                {loading && !list?.length ? (
                  <TableRow>
                    <TableCell colSpan={10}>
                      <Stack direction="row" justifyContent="center" py={4}>
                        <CircularProgress size={32} sx={{ color: POS_BLUE }} />
                      </Stack>
                    </TableCell>
                  </TableRow>
                ) : !list?.length ? (
                  <TableRow>
                    <TableCell colSpan={10}>
                      <Typography sx={{ color: POS_MUTED, fontWeight: 600, py: 3, textAlign: "center" }}>
                        No rooms match your search.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  list.map((item, i) => (
                    <TableRow key={item.id} hover sx={{ "&:hover": { bgcolor: "#F8FAFC" } }}>
                      <TableCell sx={{ fontWeight: 700, color: POS_MUTED }}>{(page - 1) * pageSize + i + 1}</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>{item.roomNumber}</TableCell>
                      <TableCell>
                        <Link
                          href={`/hotel-reservation/properties/edit/?id=${item.propertyId}`}
                          style={{ color: POS_BLUE, fontWeight: 700, textDecoration: "none" }}
                        >
                          {item.propertyName}
                        </Link>
                      </TableCell>
                      <TableCell>{formatAccommodationUnitTableCell(item.accommodationUnitName, item.accommodationUnitTypeName)}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{item.roomTypeName}</TableCell>
                      <TableCell>{item.floor || "—"}</TableCell>
                      <TableCell>
                        <Typography variant="body2" noWrap title={item.amenityLabel || ""} sx={{ maxWidth: 180 }}>
                          {item.amenityLabel || "—"}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{item.maxOccupancy ?? "—"}</TableCell>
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
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center" flexWrap="nowrap">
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
                              sx={{ ...posOutlinedButtonSx, minHeight: 40, px: 1.25, fontSize: 13 }}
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
                              touchTargets
                            />
                          ) : null}
                          {remove ? (
                            <DeleteConfirmationById
                              id={item.id}
                              controller="HotelReservationPhysicalRoom/DeletePhysicalRoom"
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