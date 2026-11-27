import React, { useEffect, useRef, useState } from "react";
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
import { Pagination, Typography, FormControl, InputLabel, MenuItem, Select, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Stack, Tooltip, IconButton, Box } from "@mui/material";
import LocalPrintshopIcon from "@mui/icons-material/LocalPrintshop";
import { ToastContainer } from "react-toastify";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import DateRangeFilter, { buildDateRangeQuery } from "@/components/utils/DateRangeFilter";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import BASE_URL from "Base/api";
import { formatCurrency, formatDate } from "@/components/utils/formatHelper";
import { getCashInOutLabel } from "@/components/types/types";

export default function CashInOut() {
  const cId = sessionStorage.getItem("category")
  const { navigate, create, update, remove, print } = IsPermissionEnabled(cId);
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const {
    data: cashInOut,
    totalCount,
    page,
    pageSize,
    search,
    filter,
    setPage,
    setPageSize,
    setSearch,
    setFilter,
    setExtraQuery,
    fetchData: fetchCashInOutList,
      handleSearchChange,
    handlePageChange,
    handlePageSizeChange,
    handleChangePage,
    handleChangeRowsPerPage,
    sortBy,
    sortDirection,
    handleSortChange,
  } = usePaginatedFetch(
      "Shift/GetAllCashInOutPagedResult",
      "",
      10,
      false,
      false,
      "",
      null
    );
  const sortProps = { sortBy, sortDirection, onSort: handleSortChange };
  const tableContainerRef = useRef(null);
  useEffect(() => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [page, pageSize]);
  const handleDateRangeChange = (from, to) => {
    setFromDate(from);
    setToDate(to);
    const extra = buildDateRangeQuery(from, to);
    setExtraQuery(extra);
    setPage(1);
    fetchCashInOutList(1, search, pageSize, false, filter, extra);
  };
  const handleFilterChange = (event) => {
    setFilter(event.target.value);
    setPage(1);
    fetchCashInOutList(1, search, pageSize, undefined, event.target.value);
  };





  const openCashInOutPrintPopup = (item) => {
    const query = new URLSearchParams({
      id: String(item.id ?? ""),
      shiftCode: item.shiftCode ?? "" });

    window.open(
      `/sales/cash-in-out/print?${query.toString()}`,
      `cash-in-out-print-${item.id}`,
      "popup=yes,width=1200,height=900,scrollbars=yes,resizable=yes"
    );
  };

  const handleOpenApprove = (item) => {
    setSelectedRecord(item);
    setApproveModalOpen(true);
  };

  const handleOpenReject = (item) => {
    setSelectedRecord(item);
    setRejectReason("");
    setRejectError("");
    setRejectModalOpen(true);
  };

  const handleCloseApprove = () => {
    setApproveModalOpen(false);
    setSelectedRecord(null);
  };

  const handleCloseReject = () => {
    setRejectModalOpen(false);
    setSelectedRecord(null);
    setRejectReason("");
    setRejectError("");
  };

  const handleConfirmApprove = async () => {
    if (!selectedRecord) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${BASE_URL}/Shift/ApproveCashInOutStatusAsync?id=${selectedRecord.id}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json" } }
      );

      const text = await response.text();
      let payload = text;
      try {
        payload = text ? JSON.parse(text) : null;
      } catch (error) {
        // keep text as fallback
      }

      if (!response.ok) {
        throw new Error("Failed to approve cash in/out");
      }

      fetchCashInOutList(page, search, pageSize, undefined, filter);
    } catch (error) {
      console.error("Approve error:", error);
    } finally {
      handleCloseApprove();
    }
  };

  const handleConfirmReject = async () => {
    if (!selectedRecord) return;
    if (!rejectReason.trim()) {
      setRejectError("Reason is required");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${BASE_URL}/Shift/RejectCashInOutStatusAsync?id=${selectedRecord.id}&reason=${encodeURIComponent(rejectReason.trim())}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json" } }
      );

      const text = await response.text();
      let payload = text;
      try {
        payload = text ? JSON.parse(text) : null;
      } catch (error) {
        // keep text fallback
      }

      if (!response.ok) {
        throw new Error("Failed to reject cash in/out");
      }

      fetchCashInOutList(page, search, pageSize, undefined, filter);
    } catch (error) {
      console.error("Reject error:", error);
    } finally {
      handleCloseReject();
    }
  };

  if (!navigate) {
    return <AccessDenied />;
  }

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Cash In/Out</h1>
        <ul>
          <li>
            <Link href="/sales/cash-in-out/">Cash In/Out</Link>
          </li>
        </ul>
      </div>
      <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}>
        <Grid item xs={12} order={{ xs: 2, lg: 1 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
            <Search className="search-form">
              <StyledInputBase
                placeholder="Search by Shift, Warehouse or Cash Flow Type.."
                inputProps={{ "aria-label": "search" }}
                value={search}
                onChange={handleSearchChange}
              />
            </Search>
            <FormControl size="small" sx={{ width: 140 }}>
              <InputLabel>Type</InputLabel>
              <Select
                value={filter}
                label="Type"
                onChange={handleFilterChange}
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="1">Cash In</MenuItem>
                <MenuItem value="2">Cash Out</MenuItem>
                <MenuItem value="3">Bank</MenuItem>
              </Select>
            </FormControl>
            <Box sx={{ ml: { xs: 0, md: "auto" } }}>
              <DateRangeFilter fromDate={fromDate} toDate={toDate} onChange={handleDateRangeChange} />
            </Box>
          </Box>
        </Grid>
        <Grid item xs={12} order={{ xs: 3, lg: 3 }}>
          <Paper>
          <TableContainer
            ref={tableContainerRef}
            sx={{ maxHeight: 560, overflow: "auto" }}
          >
            <Table stickyHeader aria-label="simple table" className="dark-table">
              <TableHead>
                <TableRow>
                  <SortableTableCell label="Shift" sortKey="shiftCode" {...sortProps} />
                  <SortableTableCell label="Date" sortKey="createdOn" {...sortProps} />
                  <SortableTableCell label="Description" sortKey="description" {...sortProps} />
                  <SortableTableCell label="Warehouse" sortKey="warehouseName" {...sortProps} />
                  <SortableTableCell label="Created By" sortKey="createdUser" {...sortProps} />
                  <SortableTableCell label="Cash Flow Type" sortKey="cashFlowType" {...sortProps} />
                  <SortableTableCell label="Type" sortKey="cashType" {...sortProps} />
                  <SortableTableCell
                    label="Bank Involved"
                    sortKey="isBankInvolved"
                    sx={{ width: 88, maxWidth: 88, px: 0.75 }}
                    {...sortProps}
                  />
                  <SortableTableCell label="Status" sortKey="status" {...sortProps} />
                  <SortableTableCell label="Amount" sortKey="amount" {...sortProps} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {cashInOut.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11}>
                      <Typography color="error">No Data Available</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  cashInOut.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>{item.shiftCode}</TableCell>
                      <TableCell>{formatDate(item.createdOn)}</TableCell>
                      <TableCell>{item.description}</TableCell>
                      <TableCell>{item.warehouseName}</TableCell>
                      <TableCell>{item.createdUser}</TableCell>
                      <TableCell>{item.cashFlowType}</TableCell>
                      <TableCell>
                        {(() => {
                          const label = getCashInOutLabel(item);
                          const badge = label === "Cash In"
                            ? "cashInBadge"
                            : label === "Cash Out"
                              ? "cashOutBadge"
                              : label === "N/A"
                                ? ""
                                : "primaryBadge";
                          return badge ? <span className={badge}>{label}</span> : label;
                        })()}
                      </TableCell>
                      <TableCell sx={{ width: 88, maxWidth: 88, px: 0.75 }}>
                        {item.isBankInvolved ? (
                          <span className="successBadge" style={{ padding: "4px 8px", fontSize: 12 }}>Ticked</span>
                        ) : (
                          <span className="dangerBadge" style={{ padding: "4px 8px", fontSize: 12 }}>Not Ticked</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {item.status === 2 ? <span className="successBadge">Approved</span> : (item.status === 3 ? <span className="dangerBadge">Rejected</span> : "Pending")}
                      </TableCell>
                      <TableCell>{formatCurrency(item.amount)}</TableCell>
                      <TableCell align="right">
                        <Box display="flex" justifyContent="flex-end" alignItems="center" gap={1}>
                          {item.status === 3 ? item.rejectedReason : ""}
                          {print ? (
                            <Tooltip title="Print (Default)" placement="top">
                              <IconButton
                                aria-label="print default"
                                size="small"
                                onClick={() => openCashInOutPrintPopup(item)}
                              >
                                <LocalPrintshopIcon color="action" fontSize="medium" />
                              </IconButton>
                            </Tooltip>
                          ) : (
                            ""
                          )}
                          {update && item.status !== 2 && item.status !== 3 && (
                            <Stack direction="row" spacing={1} justifyContent="flex-end">
                              <Button variant="contained" color="success" size="small" onClick={() => handleOpenApprove(item)}>
                                Approve
                              </Button>
                              <Button variant="outlined" color="error" size="small" onClick={() => handleOpenReject(item)}>
                                Reject
                              </Button>
                            </Stack>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
            <Grid container justifyContent="space-between" alignItems="center" sx={{ px: 2, py: 1.5 }}>
              <Pagination
                count={Math.ceil(totalCount / pageSize)}
                page={page}
                onChange={handlePageChange}
                color="primary"
                shape="rounded"
              />
              <FormControl size="small" sx={{ mr: 2, width: "100px" }}>
                <InputLabel>Page Size</InputLabel>
                <Select value={pageSize} label="Page Size" onChange={handlePageSizeChange}>
                  <MenuItem value={5}>5</MenuItem>
                  <MenuItem value={10}>10</MenuItem>
                  <MenuItem value={25}>25</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Paper>
        </Grid>
      </Grid>
      <Dialog open={approveModalOpen} onClose={handleCloseApprove} maxWidth="xs" fullWidth>
        <DialogTitle>Approve Cash In/Out</DialogTitle>
        <DialogContent dividers>
          <Typography>
            Are you sure you want to approve {selectedRecord?.description ? `"${selectedRecord.description}"` : "this record"}?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseApprove} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleConfirmApprove} variant="contained" color="primary">
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={rejectModalOpen} onClose={handleCloseReject} maxWidth="xs" fullWidth>
        <DialogTitle>Reject Cash In/Out</DialogTitle>
        <DialogContent dividers>
          <Typography gutterBottom>
            Please provide a reason for rejecting {selectedRecord?.description ? `"${selectedRecord.description}"` : "this record"}.
          </Typography>
          <TextField
            autoFocus
            fullWidth
            label="Reason"
            multiline
            minRows={2}
            value={rejectReason}
            onChange={(event) => {
              setRejectReason(event.target.value);
              if (rejectError) setRejectError("");
            }}
            error={Boolean(rejectError)}
            helperText={rejectError}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseReject} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleConfirmReject} variant="contained" color="error">
            Confirm Reject
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}