import React, {useEffect, useMemo, useRef, useState} from "react";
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
  Typography,
  IconButton,
  Tooltip,
  Button,
  CircularProgress,
  Box,
  Modal,
  Pagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
} from "@mui/material";
import BorderColorIcon from "@mui/icons-material/BorderColor";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import BASE_URL from "Base/api";
import StockCountScheduleFields, {
  STOCK_COUNT_FREQUENCY,
  getDefaultStockCountSchedule,
  getStockCountFrequencyLabel,
  getStockCountScheduleLabel,
  validateStockCountSchedule,
} from "@/components/UIElements/StockCountScheduleFields";
import usePaginationHandlers from "@/components/hooks/usePaginationHandlers";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import { nextSortState, sortRows } from "@/components/utils/listSort";

const modalStyle = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: { lg: 500, xs: 350 },
  bgcolor: "background.paper",
  boxShadow: 24,
  p: 3,
};

export default function StockCountSchedule() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const tableContainerRef = useRef(null);
  useEffect(() => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [page, pageSize]);
  const [sort, setSort] = useState({ sortBy: "", sortDirection: "asc" });

  // ── Edit modal state ──────────────────────────────────────────────────────
  const [editOpen, setEditOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [editSchedule, setEditSchedule] = useState(getDefaultStockCountSchedule());
  const [saving, setSaving] = useState(false);

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BASE_URL}/Items/GetAllStockCountSchedules`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "application/json",
        },
      });
      if (!response.ok) throw new Error("Failed to fetch stock count schedules");
      const data = await response.json();
      setSchedules(data.result || []);
    } catch (error) {
      console.error("Error fetching stock count schedules:", error);
      setSchedules([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedules();
  }, []);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return schedules;
    return schedules.filter(
      (s) =>
        (s.itemCode || "").toLowerCase().includes(keyword) ||
        (s.itemName || "").toLowerCase().includes(keyword)
    );
  }, [schedules, search]);

  const sorted = useMemo(
    () =>
      sortRows(filtered, sort, {
        itemCode: (row) => row.itemCode || "",
        itemName: (row) => row.itemName || "",
        frequency: (row) =>
          getStockCountFrequencyLabel(row.frequency ?? STOCK_COUNT_FREQUENCY.DAILY),
        schedule: (row) =>
          getStockCountScheduleLabel(
            row.frequency ?? STOCK_COUNT_FREQUENCY.DAILY,
            row.dayOfMonth,
            row.scheduleMonth,
            row.scheduleDay,
            row.startDayOfWeek,
            row.endDayOfWeek
          ),
        isItemActive: (row) => Boolean(row.isItemActive),
      }),
    [filtered, sort]
  );

  const handleSortChange = (sortKey) => {
    setSort((current) => nextSortState(current, sortKey));
    setPage(1);
  };

  const {
    handleSearchChange,
    handlePageChange,
    handlePageSizeChange,
  } = usePaginationHandlers({
    page,
    pageSize,
    totalCount: filtered.length,
    search,
    setSearch,
    setPage,
    setPageSize,
    onFetch: () => {},
  });

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, page, pageSize]);

  const handleEditOpen = (row) => {
    setEditItem(row);
    setEditSchedule({
      frequency: row.frequency ?? STOCK_COUNT_FREQUENCY.DAILY,
      dayOfMonth: row.dayOfMonth ?? "",
      month: row.scheduleMonth ?? "",
      day: row.scheduleDay ?? "",
      startDay: row.startDayOfWeek ?? "",
      endDay: row.endDayOfWeek ?? "",
    });
    setEditOpen(true);
  };

  const handleEditClose = () => {
    setEditOpen(false);
    setEditItem(null);
    setEditSchedule(getDefaultStockCountSchedule());
  };

  const handleSave = async () => {
    const scheduleError = validateStockCountSchedule(editSchedule);
    if (scheduleError) {
      toast.warning(scheduleError);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ItemId: editItem.itemId,
        Frequency: editSchedule.frequency,
        DayOfMonth:
          editSchedule.frequency === STOCK_COUNT_FREQUENCY.MONTHLY
            ? Number(editSchedule.dayOfMonth)
            : null,
        ScheduleMonth:
          editSchedule.frequency === STOCK_COUNT_FREQUENCY.YEARLY
            ? Number(editSchedule.month)
            : null,
        ScheduleDay:
          editSchedule.frequency === STOCK_COUNT_FREQUENCY.YEARLY
            ? Number(editSchedule.day)
            : null,
        StartDayOfWeek:
          editSchedule.frequency === STOCK_COUNT_FREQUENCY.WEEKLY
            ? Number(editSchedule.startDay)
            : null,
        EndDayOfWeek: null,
      };
      const response = await fetch(`${BASE_URL}/Items/UpdateStockCountSchedule`, {
        method: "POST",
        body: JSON.stringify(payload),
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      const data = await response.json();
      if (data.statusCode === 200) {
        toast.success(data.message);
        handleEditClose();
        fetchSchedules();
      } else {
        toast.error(data.message || "Failed to update schedule");
      }
    } catch (error) {
      toast.error(error.message || "Failed to update schedule");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className={styles.pageTitle}>
        <h1>Stock Count Schedule</h1>
        <ul>
          <li>
            <Link href="/inventory/stock-count-schedule/">Stock Count Schedule</Link>
          </li>
        </ul>
      </div>

      <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}>
        <Grid item xs={12} lg={4}>
          <Search className="search-form">
            <StyledInputBase
              placeholder="Search by item code or name.."
              inputProps={{ "aria-label": "search" }}
              value={search}
              onChange={handleSearchChange}
            />
          </Search>
        </Grid>

        <Grid item xs={12}>
          <Paper>
          <TableContainer
            ref={tableContainerRef}
            sx={{ maxHeight: 560, overflow: "auto" }}
          >
            <Table stickyHeader aria-label="stock count schedule table" className="dark-table">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <SortableTableCell label="Item Code" sortKey="itemCode" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Item Name" sortKey="itemName" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Frequency" sortKey="frequency" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Schedule" sortKey="schedule" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Status" sortKey="isItemActive" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      <CircularProgress size={24} />
                    </TableCell>
                  </TableRow>
                ) : paged.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      <Typography color="error">
                        No items with stock count involvement found
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  paged.map((row, index) => (
                    <TableRow key={row.itemId}>
                      <TableCell>{(page - 1) * pageSize + index + 1}</TableCell>
                      <TableCell>{row.itemCode || "–"}</TableCell>
                      <TableCell>{row.itemName}</TableCell>
                      <TableCell>
                        {getStockCountFrequencyLabel(
                          row.frequency ?? STOCK_COUNT_FREQUENCY.DAILY
                        )}
                      </TableCell>
                      <TableCell>
                        {getStockCountScheduleLabel(
                          row.frequency ?? STOCK_COUNT_FREQUENCY.DAILY,
                          row.dayOfMonth,
                          row.scheduleMonth,
                          row.scheduleDay,
                          row.startDayOfWeek,
                          row.endDayOfWeek
                        )}
                      </TableCell>
                      <TableCell>
                        {row.isItemActive ? (
                          <Chip label="Active" color="success" size="small" />
                        ) : (
                          <Chip label="Inactive" color="error" size="small" />
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="Edit Schedule" placement="top">
                          <IconButton
                            onClick={() => handleEditOpen(row)}
                            aria-label="edit"
                            size="small"
                          >
                            <BorderColorIcon color="primary" fontSize="inherit" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
            <Grid container justifyContent="space-between" alignItems="center" sx={{ px: 2, py: 1.5 }}>
              <Pagination
                count={pageCount}
                page={page}
                onChange={handlePageChange}
                color="primary"
                shape="rounded"
              />
              <FormControl size="small" sx={{ mr: 2, width: "100px" }}>
                <InputLabel>Page Size</InputLabel>
                <Select
                  value={pageSize}
                  label="Page Size"
                  onChange={handlePageSizeChange}
                >
                  <MenuItem value={5}>5</MenuItem>
                  <MenuItem value={10}>10</MenuItem>
                  <MenuItem value={25}>25</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Paper>
        </Grid>
      </Grid>

      {/* ── Edit Modal ─────────────────────────────────────────────────────── */}
      <Modal open={editOpen} onClose={handleEditClose}>
        <Box sx={modalStyle} className="bg-black">
          <Typography variant="h5" sx={{ fontWeight: "500", mb: 1 }}>
            Edit Stock Count Schedule
          </Typography>
          {editItem && (
            <Typography variant="subtitle2" sx={{ mb: 2, color: "text.secondary" }}>
              {[editItem.itemCode, editItem.itemName].filter(Boolean).join(" — ")}
            </Typography>
          )}
          <StockCountScheduleFields schedule={editSchedule} onChange={setEditSchedule} />
          <Box display="flex" mt={3} justifyContent="space-between">
            <Button variant="contained" color="error" size="small" onClick={handleEditClose}>
              Cancel
            </Button>
            <Button
              variant="contained"
              size="small"
              disabled={saving}
              onClick={handleSave}
            >
              {saving ? "Saving..." : "Save"}
            </Button>
          </Box>
        </Box>
      </Modal>
    </>
  );
}
