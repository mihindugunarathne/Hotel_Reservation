import React, { useEffect, useRef, useState } from "react";
import styles from "@/styles/PageTitle.module.css";
import Link from "next/link";
import { writeOrganizedExcel } from "@/components/ReportTemplate/exportReportHtmlToExcel";
import { format } from "date-fns";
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
  Box,
  Button,
  Chip,
  TextField,
  Pagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  CircularProgress,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DownloadIcon from "@mui/icons-material/Download";
import { ToastContainer, toast } from "react-toastify";
import BASE_URL from "Base/api";
import { formatCurrency } from "@/components/utils/formatHelper";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import { nextSortState, sortRows } from "@/components/utils/listSort";

const PAGE_SIZE = 10;
const SUPPLIER_DAILY_OUTSTANDING_CATEGORY_ID = 221;

const formatDisplayDate = (value) => {
  if (!value) return "-";
  try {
    return format(new Date(value), "dd-MMM-yyyy");
  } catch (error) {
    return "-";
  }
};

export default function DailySupplierOutstandings() {
  const cId =
    typeof window !== "undefined"
      ? sessionStorage.getItem("category") || SUPPLIER_DAILY_OUTSTANDING_CATEGORY_ID
      : SUPPLIER_DAILY_OUTSTANDING_CATEGORY_ID;
  const { navigate } = IsPermissionEnabled(cId);

  const [summaries, setSummaries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const tableContainerRef = useRef(null);
  useEffect(() => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [page]);
  const [filterDate, setFilterDate] = useState("");
  const [summarySort, setSummarySort] = useState({ sortBy: "", sortDirection: "asc" });
  const [detailSort, setDetailSort] = useState({ sortBy: "", sortDirection: "asc" });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchSummaries = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const today = new Date().toISOString().slice(0, 10);
      const response = await fetch(
        `${BASE_URL}/Supplier/GetDailySupplierOutstandingSummaryRange?fromDate=2000-01-01&toDate=${today}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      const data = await response.json().catch(() => null);
      const rows = Array.isArray(data?.result) ? data.result : [];
      rows.sort((a, b) => new Date(b.snapshotDate) - new Date(a.snapshotDate));
      setSummaries(rows);
    } catch (error) {
      console.error("Error fetching daily supplier outstanding summaries:", error);
      setSummaries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummaries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openDetail = async (snapshotDate) => {
    const date = (snapshotDate || "").slice(0, 10);
    setSelectedDate(date);
    setDialogOpen(true);
    setDetail(null);
    try {
      setDetailLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${BASE_URL}/Supplier/GetDailySupplierOutstandingBreakdown?snapshotDate=${date}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      const data = await response.json().catch(() => null);
      setDetail(data?.result ?? null);
    } catch (error) {
      console.error("Error fetching supplier breakdown:", error);
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const exportBreakdownToExcel = async (date, suppliers) => {
    if (!suppliers || suppliers.length === 0) {
      toast.error("Nothing to export.");
      return;
    }
    const total = suppliers.reduce(
      (sum, supplier) => sum + (Number(supplier.dueAmount ?? 0) || 0),
      0
    );
    await writeOrganizedExcel(
      {
        title: "DAILY SUPPLIER OUTSTANDING",
        detailsLeft: [["Snapshot Date", date || "-"]],
        detailsRight: [["Suppliers", suppliers.length]],
        sections: [
          {
            title: "Supplier Outstanding",
            headers: ["#", "Supplier Name", "Due Amount"],
            rows: suppliers.map((supplier, index) => [
              index + 1,
              supplier.supplierName || "-",
              Number(supplier.dueAmount ?? 0) || 0,
            ]),
            totals: [["Total Due", total]],
          },
        ],
      },
      `Daily_Supplier_Outstanding_${date}`
    );
    toast.success(`Exported ${suppliers.length} supplier(s)`);
  };

  const handleExportDetail = () =>
    exportBreakdownToExcel(selectedDate, detail?.suppliers ?? []);

  const handleExportDay = async (snapshotDate) => {
    const date = (snapshotDate || "").slice(0, 10);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${BASE_URL}/Supplier/GetDailySupplierOutstandingBreakdown?snapshotDate=${date}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      const data = await response.json().catch(() => null);
      exportBreakdownToExcel(date, data?.result?.suppliers ?? []);
    } catch (error) {
      console.error("Error exporting day:", error);
      toast.error("Failed to export.");
    }
  };

  if (!navigate) {
    return <AccessDenied />;
  }

  const filteredSummaries = filterDate
    ? summaries.filter((s) => (s.snapshotDate || "").slice(0, 10) === filterDate)
    : summaries;
  const sortedSummaries = sortRows(filteredSummaries, summarySort, {
    snapshotDate: (item) => item.snapshotDate,
    supplierCount: (item) => item.supplierCount,
    totalDueAmount: (item) => item.totalDueAmount,
    isFromSnapshot: (item) => item.isFromSnapshot,
  });
  const pageCount = Math.ceil(sortedSummaries.length / PAGE_SIZE) || 1;
  const pagedSummaries = sortedSummaries.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );
  const detailSuppliers = sortRows(detail?.suppliers ?? [], detailSort, {
    supplierName: (item) => item.supplierName,
    dueAmount: (item) => item.dueAmount,
  });
  const summarySortProps = {
    sortBy: summarySort.sortBy,
    sortDirection: summarySort.sortDirection,
    onSort: (sortKey) => {
      setSummarySort((current) => nextSortState(current, sortKey));
      setPage(1);
    },
  };
  const detailSortProps = {
    sortBy: detailSort.sortBy,
    sortDirection: detailSort.sortDirection,
    onSort: (sortKey) => setDetailSort((current) => nextSortState(current, sortKey)),
  };

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Daily Supplier Outstandings</h1>
        <ul>
          <li>
            <Link href="/finance/daily-supplier-outstandings/">
              Daily Supplier Outstandings
            </Link>
          </li>
        </ul>
      </div>

      <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 2 }}>
        <Grid item xs={12}>
          <Box display="flex" gap={1} alignItems="center" flexWrap="wrap" mb={1}>
            <TextField
              label="Search by Date"
              type="date"
              size="small"
              value={filterDate}
              onChange={(e) => {
                setFilterDate(e.target.value);
                setPage(1);
              }}
              InputLabelProps={{ shrink: true }}
              sx={{ minWidth: 180 }}
            />
            {filterDate && (
              <Button
                variant="text"
                size="small"
                onClick={() => {
                  setFilterDate("");
                  setPage(1);
                }}
              >
                Clear
              </Button>
            )}
          </Box>
        </Grid>

        <Grid item xs={12}>
          <Paper>
          <TableContainer ref={tableContainerRef} sx={{ maxHeight: 560, overflow: "auto" }}>
            <Table stickyHeader aria-label="daily supplier outstanding summary table" className="dark-table">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <SortableTableCell label="Snapshot Date" sortKey="snapshotDate" {...summarySortProps} />
                  <SortableTableCell label="Total Suppliers" sortKey="supplierCount" align="right" {...summarySortProps} />
                  <SortableTableCell label="Total Due Amount" sortKey="totalDueAmount" align="right" {...summarySortProps} />
                  <SortableTableCell label="Source" sortKey="isFromSnapshot" align="center" {...summarySortProps} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <Box display="flex" justifyContent="center" py={2}>
                        <CircularProgress size={24} />
                      </Box>
                    </TableCell>
                  </TableRow>
                ) : pagedSummaries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <Typography color="error">
                        No daily supplier outstanding snapshots available
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  pagedSummaries.map((item, index) => (
                    <TableRow
                      key={`${item.snapshotDate}-${index}`}
                      hover
                      onDoubleClick={() => openDetail(item.snapshotDate)}
                      sx={{ cursor: "pointer" }}
                    >
                      <TableCell>{(page - 1) * PAGE_SIZE + index + 1}</TableCell>
                      <TableCell>{formatDisplayDate(item.snapshotDate)}</TableCell>
                      <TableCell align="right">{item.supplierCount}</TableCell>
                      <TableCell align="right">
                        {formatCurrency(item.totalDueAmount)}
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={item.isFromSnapshot ? "Snapshot" : "Live"}
                          color={item.isFromSnapshot ? "primary" : "warning"}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="Download Excel" placement="top">
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleExportDay(item.snapshotDate);
                            }}
                          >
                            <DownloadIcon color="primary" fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            </TableContainer>
            <Grid container justifyContent="flex-start" alignItems="center" sx={{ px: 2, py: 1.5 }}>
              <Pagination
                count={pageCount}
                page={page}
                onChange={(e, value) => setPage(value)}
                color="primary"
                shape="rounded"
              />
            </Grid>
          </Paper>
        </Grid>
      </Grid>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ pr: 6 }}>
          Supplier Outstanding Breakdown - {formatDisplayDate(selectedDate)}
          <IconButton
            onClick={() => setDialogOpen(false)}
            sx={{ position: "absolute", right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {detailLoading ? (
            <Box display="flex" justifyContent="center" py={4}>
              <CircularProgress size={28} />
            </Box>
          ) : (
            <>
              <Box display="flex" gap={3} mb={2} flexWrap="wrap">
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Total Suppliers
                  </Typography>
                  <Typography variant="h6">{detail?.supplierCount ?? 0}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Total Due Amount
                  </Typography>
                  <Typography variant="h6">
                    {formatCurrency(detail?.totalDueAmount ?? 0)}
                  </Typography>
                </Box>
              </Box>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>#</TableCell>
                      <SortableTableCell label="Supplier Name" sortKey="supplierName" {...detailSortProps} />
                      <SortableTableCell label="Due Amount" sortKey="dueAmount" align="right" {...detailSortProps} />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {detailSuppliers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3}>
                          <Typography color="error">
                            No outstanding suppliers for this date
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      detailSuppliers.map((s, index) => (
                        <TableRow key={s.id || `${s.supplierId}-${index}`}>
                          <TableCell>{index + 1}</TableCell>
                          <TableCell>{s.supplierName}</TableCell>
                          <TableCell align="right">
                            {formatCurrency(s.dueAmount)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            startIcon={<DownloadIcon />}
            onClick={handleExportDetail}
            disabled={detailLoading || detailSuppliers.length === 0}
          >
            Excel
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
