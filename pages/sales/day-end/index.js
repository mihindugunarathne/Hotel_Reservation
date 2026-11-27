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
import { Pagination, Typography, FormControl, InputLabel, MenuItem, Select, Tooltip, IconButton, Box } from "@mui/material";
import LocalPrintshopIcon from "@mui/icons-material/LocalPrintshop";
import { ToastContainer } from "react-toastify";
import BASE_URL from "Base/api";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import CreateDayEnd from "./create";
import { formatCurrency, formatDate, formatDateWithTime } from "@/components/utils/formatHelper";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import IsAppSettingEnabled from "@/components/utils/IsAppSettingEnabled";
import DeleteDayEndConfirmation from "./DeleteDayEndConfirmation";
import usePaginationHandlers from "@/components/hooks/usePaginationHandlers";
import DateRangeFilter, { appendDateRangeParams } from "@/components/utils/DateRangeFilter";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import { appendSortQuery, nextSortState } from "@/components/utils/listSort";

export default function DayEnd() {
  const cId = sessionStorage.getItem("category")
  const { navigate, create, update, remove, print } = IsPermissionEnabled(cId);
  const [dayEndList, setDayEndList] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const { data: showCashInvoiceTotalsInShiftAndDayend } = IsAppSettingEnabled("ShowCashInvoiceTotalsInShiftAndDayend");

  const dataColumnCount = 13 + (showCashInvoiceTotalsInShiftAndDayend ? 2 : 0);
  const tableColumnCount = dataColumnCount + 1;
  const [sort, setSort] = useState({ sortBy: "", sortDirection: "asc" });
  const sortRef = useRef(sort);
  const tableContainerRef = useRef(null);
  useEffect(() => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [page, pageSize]);
  sortRef.current = sort;

  const fetchDayEndList = async (page = 1, search = "", size = pageSize, from = fromDate, to = toDate, sortState = sortRef.current) => {
    try {
      const token = localStorage.getItem("token");
      const skip = (page - 1) * size;
      const searchParam = search ? encodeURIComponent(search) : "null";
      const query = appendSortQuery(
        appendDateRangeParams(
        `${BASE_URL}/DayEnd/GetAllDayEnd?SkipCount=${skip}&MaxResultCount=${size}&Search=${searchParam}`,
        from,
        to
      ),
        sortState
      );

      const response = await fetch(query, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) throw new Error("Failed to fetch items");

      const data = await response.json();
      setDayEndList(data.result.items);
      setTotalCount(data.result.totalCount || 0);
    } catch (error) {
      console.error("Error:", error);
    }
  };

  const {
    handleSearchChange,
    handlePageChange,
    handlePageSizeChange,
  } = usePaginationHandlers({
    page,
    pageSize,
    totalCount,
    search: searchTerm,
    setPage,
    setPageSize,
    onSearchValueChange: setSearchTerm,
    onFetch: (targetPage, value, size) => fetchDayEndList(targetPage, value, size, fromDate, toDate, sortRef.current),
  });

  const handleSortChange = (sortKey) => {
    const nextSort = nextSortState(sortRef.current, sortKey);
    sortRef.current = nextSort;
    setSort(nextSort);
    setPage(1);
    fetchDayEndList(1, searchTerm, pageSize, fromDate, toDate, nextSort);
  };

  useEffect(() => {
    fetchDayEndList();
  }, []);

  const handleDateRangeChange = (from, to) => {
    setFromDate(from);
    setToDate(to);
    setPage(1);
    fetchDayEndList(1, searchTerm, pageSize, from, to);
  };

  const openDayEndPrintPopup = (item) => {
    const query = new URLSearchParams({
      id: String(item.id ?? ""),
      documentNumber: item.documentNo ?? "",
    });

    window.open(
      `/sales/day-end/print?${query.toString()}`,
      `day-end-print-${item.id}`,
      "popup=yes,width=1200,height=900,scrollbars=yes,resizable=yes"
    );
  };

  if (!navigate) {
    return <AccessDenied />;
  }

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Day End</h1>
        <ul>
          <li>
            <Link href="/sales/day-end/">Day End</Link>
          </li>
        </ul>
      </div>
      <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}>
        <Grid item xs={12} lg={4} order={{ xs: 2, lg: 1 }}>
          <Search className="search-form">
            <StyledInputBase
              placeholder="Search by Code, Warehouse or User.."
              inputProps={{ "aria-label": "search" }}
              value={searchTerm}
              onChange={handleSearchChange}
            />
          </Search>
        </Grid>
        <Grid item xs={12} lg={8} mb={1} display="flex" justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap" order={{ xs: 1, lg: 2 }}>
          <DateRangeFilter fromDate={fromDate} toDate={toDate} onChange={handleDateRangeChange} />
          {create ? <CreateDayEnd fetchItems={fetchDayEndList} /> : ""}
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
                  <SortableTableCell label="Date" sortKey="endDate" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Code" sortKey="documentNo" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Total Invoice" sortKey="totalInvoice" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Total Return" sortKey="totalSalesReturnAmount" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  {showCashInvoiceTotalsInShiftAndDayend && <SortableTableCell label="Cash Inv. Total" sortKey="totalCashInvoice" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />}
                  {showCashInvoiceTotalsInShiftAndDayend && <SortableTableCell label="Cash Return Inv. Total" sortKey="totalCashReturnInvoice" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />}
                  <SortableTableCell label="Canceled Inv." sortKey="canceledInvoice" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Total Outstanding" sortKey="totalOutstanding" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Total Receipt" sortKey="totalReceipt" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Cash Variance" sortKey="cashVariance" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Warehouse" sortKey="warehouseName" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="User" sortKey="userName" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Remark" sortKey="remark" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dayEndList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={tableColumnCount}>
                      <Typography color="error">No Data Available</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  dayEndList.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>{formatDate(item.endDate)}</TableCell>
                      <TableCell>{item.documentNo}</TableCell>
                      <TableCell>{formatCurrency(item.totalInvoice)}</TableCell>
                      <TableCell>{formatCurrency(item.totalSalesReturnAmount)}</TableCell>
                      {showCashInvoiceTotalsInShiftAndDayend && <TableCell>{formatCurrency(item.totalCashInvoice)}</TableCell>}
                      {showCashInvoiceTotalsInShiftAndDayend && <TableCell>{formatCurrency(item.totalCashReturnInvoice)}</TableCell>}
                      <TableCell>{formatCurrency(item.canceledInvoice)}</TableCell>
                      <TableCell>{formatCurrency(item.totalOutstanding)}</TableCell>
                      <TableCell>{formatCurrency(item.totalReceipt)}</TableCell>
                      <TableCell>{item.cashVariance < 0 ? (
                        <span className="dangerBadge">Short /{formatCurrency(item.cashVariance)} </span>
                      ) : item.cashVariance > 0 ? (
                        <span className="successBadge">Excess /{formatCurrency(item.cashVariance)}</span>
                      ) : (
                        ""
                      )}</TableCell>
                      <TableCell>{item.warehouseName}</TableCell>
                      <TableCell>{item.userName}</TableCell>
                      <TableCell>{item.remark}</TableCell>
                      <TableCell align="right">
                        <Box display="flex" justifyContent="end" gap={1}>
                          {print ? (
                            <Tooltip title="Print (Default)" placement="top">
                              <IconButton
                                aria-label="print default"
                                size="small"
                                onClick={() => openDayEndPrintPopup(item)}
                              >
                                <LocalPrintshopIcon color="action" fontSize="medium" />
                              </IconButton>
                            </Tooltip>
                          ) : (
                            ""
                          )}
                          {remove ? (
                            <DeleteDayEndConfirmation
                              id={item.id}
                              fetchItems={fetchDayEndList}
                            />
                          ) : (
                            ""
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
    </>
  );
}
