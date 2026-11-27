import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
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
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  IconButton,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import CleaningServicesIcon from "@mui/icons-material/CleaningServices";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import BuildIcon from "@mui/icons-material/Build";
import { ToastContainer, toast } from "react-toastify";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import {
  CATEGORY,
  HOUSEKEEPING_STATE,
  HOUSEKEEPING_STATE_COLOR,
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
    setFilter,
    fetchData: fetchList,
    setExtraQuery,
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

  const pageCount = Math.max(1, Math.ceil((totalCount || 0) / pageSize));
  const showStaffColumn = (list || []).some((r) => r.assignedStaffName);

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Housekeeping</h1>
        <ul>
          <li><Link href="/hotel-reservation/dashboard/">Hotel Reservation</Link></li>
          <li>Housekeeping</li>
        </ul>
      </div>
      <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}>
        <Grid item xs={12} lg={4}>
          <Search className="search-form">
            <StyledInputBase
              placeholder="Search room, type, floor…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                const filter = stateFilter ? `State:${stateFilter}` : "";
                const extra = propertyFilter ? { propertyId: propertyFilter } : {};
                fetchList(1, e.target.value, pageSize, false, filter, extra);
                setPage(1);
              }}
            />
          </Search>
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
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
        <Grid item xs={12} sm={6} lg={3}>
          <FormControl fullWidth size="small">
            <InputLabel>Cleaning state</InputLabel>
            <Select value={stateFilter} label="Cleaning state" onChange={(e) => setStateFilter(e.target.value)}>
              <MenuItem value="">All</MenuItem>
              {Object.entries(HOUSEKEEPING_STATE_LABEL).map(([id, label]) => (
                <MenuItem key={id} value={id}>{label}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
      </Grid>
      <TableContainer component={Paper} sx={{ mt: 2 }}>
        <Table className="dark-table">
          <TableHead>
            <TableRow>
              <TableCell>Room</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Property</TableCell>
              <TableCell>Occupancy</TableCell>
              <TableCell>Cleaning</TableCell>
              {showStaffColumn ? <TableCell>Assigned staff</TableCell> : null}
              <TableCell>Next arrival</TableCell>
              <TableCell align="right" sx={{ width: 120, minWidth: 120, whiteSpace: "nowrap" }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {!list?.length ? (
              <TableRow>
                <TableCell colSpan={showStaffColumn ? 8 : 7}><Typography color="text.secondary">No rooms</Typography></TableCell>
              </TableRow>
            ) : (
              list.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <Typography component="span" fontWeight={700} variant="body1">{row.roomNumber}</Typography>
                    {row.floor ? <Typography variant="caption" display="block" color="text.secondary">Floor {row.floor}</Typography> : null}
                    {row.inMaintenanceNow ? <Chip size="small" label="Maintenance today" color="default" sx={{ mt: 0.5 }} /> : null}
                  </TableCell>
                  <TableCell>{row.roomTypeName}{row.maxOccupancy ? ` (max ${row.maxOccupancy})` : ""}</TableCell>
                  <TableCell>{row.propertyName}</TableCell>
                  <TableCell>
                    <Chip size="small" label={row.occupancyLabel} color={row.occupancyLabel === "Occupied" ? "info" : "default"} variant="outlined" />
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={HOUSEKEEPING_STATE_LABEL[row.housekeepingState] || row.housekeepingState}
                      color={HOUSEKEEPING_STATE_COLOR[row.housekeepingState] || "default"}
                    />
                  </TableCell>
                  {showStaffColumn ? <TableCell>{row.assignedStaffName || "—"}</TableCell> : null}
                  <TableCell>
                    {row.nextArrival ? (
                      <>
                        {formatDt(row.nextArrival)}
                        {row.nextArrivalBookingNo ? (
                          <Typography variant="caption" display="block">{row.nextArrivalBookingNo}</Typography>
                        ) : null}
                      </>
                    ) : "—"}
                  </TableCell>
                  <TableCell align="right" sx={{ width: 120, minWidth: 120, whiteSpace: "nowrap" }}>
                    <Box
                      component="span"
                      sx={{
                        display: "inline-flex",
                        flexWrap: "nowrap",
                        alignItems: "center",
                        justifyContent: "flex-end",
                        gap: 0,
                      }}
                    >
                      {update && row.housekeepingState === HOUSEKEEPING_STATE.Dirty ? (
                        <Tooltip title="Start cleaning">
                          <IconButton
                            size="small"
                            color="primary"
                            aria-label="Start cleaning"
                            onClick={() => setActionOpen({ row, label: "Start cleaning", state: HOUSEKEEPING_STATE.Cleaning })}
                          >
                            <CleaningServicesIcon fontSize="inherit" />
                          </IconButton>
                        </Tooltip>
                      ) : null}
                      {update && row.housekeepingState === HOUSEKEEPING_STATE.Cleaning ? (
                        <Tooltip title="Mark ready">
                          <IconButton
                            size="small"
                            color="success"
                            aria-label="Mark ready"
                            onClick={() => setActionOpen({ row, label: "Mark ready", state: HOUSEKEEPING_STATE.Ready })}
                          >
                            <CheckCircleIcon fontSize="inherit" />
                          </IconButton>
                        </Tooltip>
                      ) : null}
                      {create ? (
                        <Tooltip title="Maintenance blocks">
                          <IconButton
                            size="small"
                            aria-label="Maintenance"
                            onClick={() => openMaintenance(row)}
                          >
                            <BuildIcon fontSize="inherit" color="action" />
                          </IconButton>
                        </Tooltip>
                      ) : null}
                    </Box>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {pageCount > 1 ? (
        <Box display="flex" justifyContent="center" mt={2}>
          <Pagination
            count={pageCount}
            page={page}
            onChange={(_, p) => {
              setPage(p);
              const filter = stateFilter ? `State:${stateFilter}` : "";
              const extra = propertyFilter ? { propertyId: propertyFilter } : {};
              fetchList(p, search, pageSize, false, filter, extra);
            }}
          />
        </Box>
      ) : null}

      <Dialog open={!!actionOpen} onClose={() => setActionOpen(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{actionOpen?.label}</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Room {actionOpen?.row?.roomNumber} ({actionOpen?.row?.propertyName})
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setActionOpen(null)}>Back</Button>
          <Button
            variant="contained"
            onClick={() => runHousekeepingAction(actionOpen.row, actionOpen.state)}
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!maintOpen} onClose={() => setMaintOpen(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Maintenance — {maintOpen?.roomNumber}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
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
        <DialogActions>
          <Button onClick={() => setMaintOpen(null)}>Close</Button>
          {create ? <Button variant="contained" onClick={saveMaintenance}>Save block</Button> : null}
        </DialogActions>
      </Dialog>
    </>
  );
}