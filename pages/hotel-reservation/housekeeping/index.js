import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import Grid from "@mui/material/Grid";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  InputAdornment,
  MenuItem,
  Select,
  IconButton,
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
import SearchIcon from "@mui/icons-material/Search";
import HotelOperationsPageHeader from "@/components/hotel-reservation/HotelOperationsPageHeader";
import HotelOperationsTablePagination from "@/components/hotel-reservation/HotelOperationsTablePagination";
import CleaningServicesIcon from "@mui/icons-material/CleaningServices";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import BuildIcon from "@mui/icons-material/Build";
import { ToastContainer, toast } from "react-toastify";
import {
  POS_BLUE,
  POS_INK,
  POS_MUTED,
  posOutlinedButtonSx,
  posPrimaryButtonSx,
  posSearchFieldSx,
  posTableCardSx,
} from "@/utils/hotel-reservation/posTheme";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import {
  CATEGORY,
  HOUSEKEEPING_STATE,
  HOUSEKEEPING_STATE_LABEL,
} from "@/utils/hotel-reservation/constants";
import { apiOk } from "@/utils/hotel-reservation/api";
import BASE_URL from "Base/api";

function formatDt(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

function toDateInput(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function housekeepingChipSx(state) {
  if (state === HOUSEKEEPING_STATE.Dirty) {
    return { bgcolor: "#FEE2E2", color: "#B91C1C" };
  }
  if (state === HOUSEKEEPING_STATE.Cleaning) {
    return { bgcolor: "#FEF3C7", color: "#B45309" };
  }
  if (state === HOUSEKEEPING_STATE.Ready) {
    return { bgcolor: "#DCFCE7", color: "#15803D" };
  }
  return { bgcolor: "#F1F5F9", color: POS_MUTED };
}

const actionIconSx = { width: 40, height: 40 };

export default function HotelReservationHousekeepingBoard() {
  const router = useRouter();
  const { navigate, update, create } = IsPermissionEnabled(CATEGORY.property);
  const [properties, setProperties] = useState([]);
  const [propertyFilter, setPropertyFilter] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [actionOpen, setActionOpen] = useState(null);
  const [maintOpen, setMaintOpen] = useState(null);
  const [maintBlocks, setMaintBlocks] = useState([]);
  const [maintForm, setMaintForm] = useState({ startDate: "", endDate: "", reason: "", notes: "" });

  const {
    data: list,
    totalCount,
    page,
    pageSize,
    search,
    setSearch,
    setPage,
    setPageSize,
    setFilter,
    fetchData: fetchList,
    setExtraQuery,
    loading,
  } = usePaginatedFetch(
    "HotelReservationHousekeeping/GetHousekeepingBoardPaged",
    "",
    20,
    false,
    false
  );

  useEffect(() => {
    if (!router.isReady) return;
    const q = router.query;
    if (q.propertyId) setPropertyFilter(String(q.propertyId));
    if (q.Filter) {
      const part = String(q.Filter);
      const m = part.match(/State:(\d+)/);
      if (m) setStateFilter(m[1]);
    }
  }, [router.isReady, router.query]);

  useEffect(() => {
    if (!navigate) return;
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/HotelReservationProperty/GetActiveProperties`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((p) => setProperties(p.result || p.Result || []));
  }, [navigate]);

  useEffect(() => {
    const filter = stateFilter ? `State:${stateFilter}` : "";
    setFilter(filter);
    const extra = propertyFilter ? { propertyId: propertyFilter } : {};
    setExtraQuery(extra);
    fetchList(1, search, pageSize, false, filter, extra);
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyFilter, stateFilter]);

  const refresh = useCallback(() => {
    const filter = stateFilter ? `State:${stateFilter}` : "";
    const extra = propertyFilter ? { propertyId: propertyFilter } : {};
    fetchList(page, search, pageSize, false, filter, extra);
  }, [fetchList, page, pageSize, propertyFilter, search, stateFilter]);

  const postJson = async (path, body) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${BASE_URL}/${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!apiOk(json)) throw new Error(json.message || json.Message || "Request failed");
    return json;
  };

  const runHousekeepingAction = async (row, targetState) => {
    try {
      await postJson("HotelReservationHousekeeping/UpdateHousekeepingState", {
        physicalRoomId: row.id,
        targetState,
      });
      toast.success(targetState === HOUSEKEEPING_STATE.Cleaning ? "Cleaning started" : "Room marked ready");
      setActionOpen(null);
      refresh();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const openMaintenance = async (row) => {
    setMaintOpen(row);
    setMaintForm({ startDate: toDateInput(new Date()), endDate: "", reason: "", notes: "" });
    const token = localStorage.getItem("token");
    const q = `physicalRoomId=${row.id}`;
    const res = await fetch(`${BASE_URL}/HotelReservationHousekeeping/GetMaintenanceBlocks?${q}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    setMaintBlocks(json.result || json.Result || []);
  };

  const saveMaintenance = async () => {
    if (!maintForm.reason.trim() || !maintForm.startDate || !maintForm.endDate) {
      toast.error("Enter start, end, and reason.");
      return;
    }
    try {
      await postJson("HotelReservationHousekeeping/SaveMaintenanceBlock", {
        physicalRoomId: maintOpen.id,
        startDate: maintForm.startDate,
        endDate: maintForm.endDate,
        reason: maintForm.reason.trim(),
        notes: maintForm.notes.trim() || null,
      });
      toast.success("Maintenance block saved");
      setMaintForm({ startDate: "", endDate: "", reason: "", notes: "" });
      openMaintenance(maintOpen);
      refresh();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const deleteMaintenance = async (id) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${BASE_URL}/HotelReservationHousekeeping/DeleteMaintenanceBlock?id=${id}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!apiOk(json)) throw new Error(json.message || json.Message);
      toast.success("Block removed");
      openMaintenance(maintOpen);
      refresh();
    } catch (e) {
      toast.error(e.message);
    }
  };

  if (!navigate) return <AccessDenied />;

  const listExtra = () => ({
    ...(propertyFilter ? { propertyId: propertyFilter } : {}),
  });

  const listFilter = () => (stateFilter ? `State:${stateFilter}` : "");

  const onPageChange = (p) => {
    setPage(p);
    fetchList(p, search, pageSize, false, listFilter(), listExtra());
  };

  const onPageSizeChange = (size) => {
    setPageSize(size);
    setPage(1);
    fetchList(1, search, size, false, listFilter(), listExtra());
  };

  const showStaffColumn = (list || []).some((r) => r.assignedStaffName);

  return (
    <>
      <ToastContainer />
      <HotelOperationsPageHeader
        title="Housekeeping"
        subtitle="Room status and maintenance"
      />

      <Stack spacing={2}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} flexWrap="wrap" useFlexGap>
          <TextField
            fullWidth
            placeholder="Search room, type, floor…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              const filter = stateFilter ? `State:${stateFilter}` : "";
              const extra = propertyFilter ? { propertyId: propertyFilter } : {};
              fetchList(1, e.target.value, pageSize, false, filter, extra);
              setPage(1);
            }}
            sx={{ ...posSearchFieldSx, flex: { md: "1 1 280px" } }}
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
              minWidth: { xs: "100%", sm: 200 },
              flex: { md: "0 1 200px" },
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
          <FormControl
            size="small"
            sx={{
              minWidth: { xs: "100%", sm: 180 },
              flex: { md: "0 1 180px" },
              "& .MuiOutlinedInput-root": { borderRadius: 2.5, minHeight: 48, bgcolor: "#fff", fontWeight: 600 },
            }}
          >
            <InputLabel>Cleaning state</InputLabel>
            <Select value={stateFilter} label="Cleaning state" onChange={(e) => setStateFilter(e.target.value)}>
              <MenuItem value="">All</MenuItem>
              {Object.entries(HOUSEKEEPING_STATE_LABEL).map(([id, label]) => (
                <MenuItem key={id} value={id}>{label}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        <Box sx={posTableCardSx}>
          <TableContainer>
            <Table size="medium">
              <TableHead>
                <TableRow>
                  <TableCell>Room</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Property</TableCell>
                  <TableCell>Occupancy</TableCell>
                  <TableCell>Cleaning</TableCell>
                  {showStaffColumn ? <TableCell>Assigned staff</TableCell> : null}
                  <TableCell>Next arrival</TableCell>
                  <TableCell align="right" sx={{ minWidth: 140, whiteSpace: "nowrap" }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading && !list?.length ? (
                  <TableRow>
                    <TableCell colSpan={showStaffColumn ? 8 : 7}>
                      <Stack direction="row" justifyContent="center" py={4}>
                        <CircularProgress size={32} sx={{ color: POS_BLUE }} />
                      </Stack>
                    </TableCell>
                  </TableRow>
                ) : !list?.length ? (
                  <TableRow>
                    <TableCell colSpan={showStaffColumn ? 8 : 7}>
                      <Typography sx={{ color: POS_MUTED, fontWeight: 600, py: 3, textAlign: "center" }}>
                        No rooms match your filters.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  list.map((row) => {
                    const hkChip = housekeepingChipSx(row.housekeepingState);
                    const occupied = row.occupancyLabel === "Occupied";
                    return (
                      <TableRow key={row.id} hover sx={{ "&:hover": { bgcolor: "#F8FAFC" } }}>
                        <TableCell>
                          <Typography component="span" fontWeight={800} sx={{ color: POS_INK }}>
                            {row.roomNumber}
                          </Typography>
                          {row.floor ? (
                            <Typography variant="caption" display="block" sx={{ color: POS_MUTED }}>
                              Floor {row.floor}
                            </Typography>
                          ) : null}
                          {row.inMaintenanceNow ? (
                            <Chip
                              size="small"
                              label="Maintenance today"
                              sx={{ mt: 0.5, fontWeight: 800, borderRadius: 1.5, bgcolor: "#F1F5F9" }}
                            />
                          ) : null}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>
                          {row.roomTypeName}{row.maxOccupancy ? ` (max ${row.maxOccupancy})` : ""}
                        </TableCell>
                        <TableCell>{row.propertyName}</TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={row.occupancyLabel}
                            sx={{
                              fontWeight: 800,
                              borderRadius: 1.5,
                              bgcolor: occupied ? "#DBEAFE" : "#F8FAFC",
                              color: occupied ? "#1D4ED8" : POS_MUTED,
                              border: occupied ? "none" : "1px solid #E2E8F0",
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={HOUSEKEEPING_STATE_LABEL[row.housekeepingState] || row.housekeepingState}
                            sx={{ fontWeight: 800, borderRadius: 1.5, ...hkChip }}
                          />
                        </TableCell>
                        {showStaffColumn ? <TableCell sx={{ fontWeight: 600 }}>{row.assignedStaffName || "—"}</TableCell> : null}
                        <TableCell>
                          {row.nextArrival ? (
                            <>
                              <Typography variant="body2" fontWeight={600}>{formatDt(row.nextArrival)}</Typography>
                              {row.nextArrivalBookingNo ? (
                                <Typography variant="caption" display="block" sx={{ color: POS_MUTED }}>
                                  {row.nextArrivalBookingNo}
                                </Typography>
                              ) : null}
                            </>
                          ) : "—"}
                        </TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.25} justifyContent="flex-end" alignItems="center">
                            {update && row.housekeepingState === HOUSEKEEPING_STATE.Dirty ? (
                              <Tooltip title="Start cleaning">
                                <IconButton
                                  size="medium"
                                  aria-label="Start cleaning"
                                  onClick={() => setActionOpen({ row, label: "Start cleaning", state: HOUSEKEEPING_STATE.Cleaning })}
                                  sx={actionIconSx}
                                >
                                  <CleaningServicesIcon sx={{ color: POS_BLUE }} />
                                </IconButton>
                              </Tooltip>
                            ) : null}
                            {update && row.housekeepingState === HOUSEKEEPING_STATE.Cleaning ? (
                              <Tooltip title="Mark ready">
                                <IconButton
                                  size="medium"
                                  aria-label="Mark ready"
                                  onClick={() => setActionOpen({ row, label: "Mark ready", state: HOUSEKEEPING_STATE.Ready })}
                                  sx={actionIconSx}
                                >
                                  <CheckCircleIcon sx={{ color: "#15803D" }} />
                                </IconButton>
                              </Tooltip>
                            ) : null}
                            {create ? (
                              <Tooltip title="Maintenance blocks">
                                <IconButton
                                  size="medium"
                                  aria-label="Maintenance"
                                  onClick={() => openMaintenance(row)}
                                  sx={actionIconSx}
                                >
                                  <BuildIcon sx={{ color: POS_MUTED }} />
                                </IconButton>
                              </Tooltip>
                            ) : null}
                          </Stack>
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

      <Dialog open={!!actionOpen} onClose={() => setActionOpen(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>{actionOpen?.label}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Room {actionOpen?.row?.roomNumber} ({actionOpen?.row?.propertyName})
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2, gap: 1 }}>
          <Button onClick={() => setActionOpen(null)} sx={posOutlinedButtonSx}>Back</Button>
          <Button
            variant="contained"
            onClick={() => runHousekeepingAction(actionOpen.row, actionOpen.state)}
            sx={posPrimaryButtonSx}
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!maintOpen} onClose={() => setMaintOpen(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Maintenance — {maintOpen?.roomNumber}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2, color: POS_MUTED, fontWeight: 600 }}>
            Blocks this room from sale for the selected dates. Overlapping bookings are rejected.
          </Typography>
          <Grid container spacing={1}>
            <Grid item xs={6}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Start"
                InputLabelProps={{ shrink: true }}
                value={maintForm.startDate}
                onChange={(e) => setMaintForm((f) => ({ ...f, startDate: e.target.value }))}
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="End"
                InputLabelProps={{ shrink: true }}
                value={maintForm.endDate}
                onChange={(e) => setMaintForm((f) => ({ ...f, endDate: e.target.value }))}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Reason"
                required
                value={maintForm.reason}
                onChange={(e) => setMaintForm((f) => ({ ...f, reason: e.target.value }))}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Notes"
                multiline
                minRows={2}
                value={maintForm.notes}
                onChange={(e) => setMaintForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </Grid>
          </Grid>
          {maintBlocks.length ? (
            <Box mt={3}>
              <Typography variant="subtitle2" gutterBottom>Scheduled blocks</Typography>
              {maintBlocks.map((b) => (
                <Box key={b.id} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", py: 1, borderBottom: "1px solid", borderColor: "divider" }}>
                  <Typography variant="body2">
                    {toDateInput(b.startDate)} → {toDateInput(b.endDate)} · {b.reason}
                  </Typography>
                  {create ? <Button size="small" color="error" onClick={() => deleteMaintenance(b.id)}>Remove</Button> : null}
                </Box>
              ))}
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2, gap: 1 }}>
          <Button onClick={() => setMaintOpen(null)} sx={posOutlinedButtonSx}>Close</Button>
          {create ? (
            <Button variant="contained" onClick={saveMaintenance} sx={posPrimaryButtonSx}>
              Save block
            </Button>
          ) : null}
        </DialogActions>
      </Dialog>
    </>
  );
}