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
import { ToastContainer } from "react-toastify";
import BASE_URL from "Base/api";
import AddShift from "./create";
import EditShift from "./edit";
import { formatCurrency, formatDateWithTime } from "@/components/utils/formatHelper";
import ViewShift from "./view-denomination";
import { Report } from "Base/report";
import GetReportSettingValueByName from "@/components/utils/GetReportSettingValueByName";
import LocalPrintshopIcon from "@mui/icons-material/LocalPrintshop";
import CashInOut from "./create-cash-in-out";
import ViewCashInOut from "./view-cash-in-out";
import ShiftItemReport from "./shift-item-report";
import ShiftStockVariance from "./stock-variance";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import { Catelogue } from "Base/catelogue";
import IsAppSettingEnabled from "@/components/utils/IsAppSettingEnabled";
import usePaginationHandlers from "@/components/hooks/usePaginationHandlers";
import DateRangeFilter, { appendDateRangeParams } from "@/components/utils/DateRangeFilter";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import { appendSortQuery, nextSortState } from "@/components/utils/listSort";

export default function Shift() {
  const cId = sessionStorage.getItem("category")
  const { navigate, create, update, remove, print } = IsPermissionEnabled(cId);
  const [shifts, setShifts] = useState([]);
  const [page, setPage] = useState(1);
  const [activeShiftId, setActiveShiftId] = useState(null);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const { data: ReportName } = GetReportSettingValueByName("ShiftEndReport");
  const name = localStorage.getItem("name");
  const { data: showCashInvoiceTotalsInShiftAndDayend } = IsAppSettingEnabled("ShowCashInvoiceTotalsInShiftAndDayend");
  const { data: isShiftEndReceiptAmountBreakdownEnable } = IsAppSettingEnabled("IsShiftEndReceiptAmountBreakdownEnable");
  const { data: isItemEndInvolveEnable } = IsAppSettingEnabled("IsItemEndInvolveToShiftEndEnable");
  const [sort, setSort] = useState({ sortBy: "", sortDirection: "asc" });
  const sortRef = useRef(sort);
  const tableContainerRef = useRef(null);
  useEffect(() => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [page, pageSize]);
  sortRef.current = sort;


  const fetchShifts = async (page = 1, search = "", size = pageSize, from = fromDate, to = toDate, sortState = sortRef.current) => {
    try {
      const token = localStorage.getItem("token");
      const skip = (page - 1) * size;
      const query = appendSortQuery(
        appendDateRangeParams(
        `${BASE_URL}/Shift/GetAllShift?SkipCount=${skip}&MaxResultCount=${size}&Search=${search || "null"}`,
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

      if (!response.ok) throw new Error("Failed to fetch");

      const data = await response.json();
      setShifts(data.result.items);
      setTotalCount(data.result.totalCount || 0);


    } catch (error) {
      console.error("Error:", error);
    }
  };

  const {
    handlePageChange,
    handlePageSizeChange,
  } = usePaginationHandlers({
    page,
    pageSize,
    totalCount,
    search: "",
    setPage,
    setPageSize,
    onFetch: (targetPage, value, size) => fetchShifts(targetPage, value, size, fromDate, toDate, sortRef.current),
  });

  const handleSortChange = (sortKey) => {
    const nextSort = nextSortState(sortRef.current, sortKey);
    sortRef.current = nextSort;
    setSort(nextSort);
    setPage(1);
    fetchShifts(1, "", pageSize, fromDate, toDate, nextSort);
  };

  useEffect(() => {
    fetchShifts();
  }, []);

  const handleDateRangeChange = (from, to) => {
    setFromDate(from);
    setToDate(to);
    setPage(1);
    fetchShifts(1, "", pageSize, from, to);
  };

  useEffect(() => {
    const user = localStorage.getItem('userid');
    const activeShift = shifts.find(shift => shift.isActive === true && shift.createdBy == user);
    if (activeShift) {
      setActiveShiftId(activeShift.id);
    } else {
      setActiveShiftId(null);
    }
  }, [shifts]);

  if (!navigate) {
    return <AccessDenied />;
  }
  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Shift</h1>
        <ul>
          <li>
            <Link href="/sales/shift/">Shift</Link>
          </li>
        </ul>
      </div>
      <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}>
        <Grid item xs={12} mb={1} display="flex" justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap">
          <Box display="flex" gap={1}>
          {create ? <AddShift fetchItems={fetchShifts} /> : ""}
          {activeShiftId == null ? "" :
            <CashInOut fetchItems={fetchShifts} shiftId={activeShiftId} />
          }
          </Box>
          <DateRangeFilter fromDate={fromDate} toDate={toDate} onChange={handleDateRangeChange} />
        </Grid>
        <Grid item xs={12} >
          <Paper>
          <TableContainer ref={tableContainerRef} sx={{ maxHeight: 560, overflow: "auto" }}>
            <Table
              stickyHeader
              size="small"
              aria-label="simple table"
              className="dark-table"
              sx={{
                "& .MuiTableCell-root": {
                  px: 2,
                  py: 1.25,
                  whiteSpace: "nowrap",
                },
              }}
            >
              <TableHead>
                <TableRow>
                  <SortableTableCell label="Shift Code" sortKey="documentNo" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Terminal" sortKey="terminalCode" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Start Date" sortKey="startDate" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="End Date" sortKey="endDate" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Start Amount" sortKey="totalStartAmount" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="End Amount" sortKey="totalEndAmount" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Total Invoice" sortKey="totalInvoice" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Total Return" sortKey="totalSalesReturnAmount" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  {showCashInvoiceTotalsInShiftAndDayend && <SortableTableCell label="Cash Inv. Total" sortKey="totalCashInvoice" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />}
                  {showCashInvoiceTotalsInShiftAndDayend && <SortableTableCell label="Cash Return Inv. Total" sortKey="totalCashSalesReturnAmount" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />}
                  <SortableTableCell label="Canceled Inv." sortKey="totalCanceledInvoice" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  {isShiftEndReceiptAmountBreakdownEnable && <SortableTableCell label="Total Cash Receipt" sortKey="totalCashReceipt" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />}
                  {isShiftEndReceiptAmountBreakdownEnable && <SortableTableCell label="Total Card Receipt" sortKey="totalCardReceipt" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />}
                  {isShiftEndReceiptAmountBreakdownEnable && <SortableTableCell label="Total Bank Transfer Receipt" sortKey="totalBankTransferReceipt" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />}
                  {isShiftEndReceiptAmountBreakdownEnable && <SortableTableCell label="Total Cheque Receipt" sortKey="totalChequeReceipt" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />}
                  <SortableTableCell label="Receipt Total" sortKey="totalReceipt" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Summary" sortKey="cashVariance" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <TableCell>Physical Difference</TableCell>
                  <SortableTableCell label="Warehouse" sortKey="warehouseName" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="User" sortKey="createdUser" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <TableCell>Cash In/Out</TableCell>
                  <SortableTableCell label="Status" sortKey="isActive" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shifts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11}>
                      <Typography color="error">No Shift Available</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  shifts.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>{item.documentNo}</TableCell>
                      <TableCell>{item.terminalCode}</TableCell>                      
                      <TableCell>{formatDateWithTime(item.startDate)}</TableCell>
                      <TableCell>{!item.isActive && formatDateWithTime(item.endDate)}</TableCell>
                      <TableCell>{formatCurrency(item.totalStartAmount)}</TableCell>
                      <TableCell>{!item.isActive && formatCurrency(item.totalEndAmount)}</TableCell>
                      <TableCell>{!item.isActive && formatCurrency(item.totalInvoice)}</TableCell>
                      <TableCell>{!item.isActive && formatCurrency(item.totalSalesReturnAmount)}</TableCell>
                      {showCashInvoiceTotalsInShiftAndDayend && <TableCell>{!item.isActive && formatCurrency(item.totalCashInvoice)}</TableCell>}
                      {showCashInvoiceTotalsInShiftAndDayend && <TableCell>{!item.isActive && formatCurrency(item.totalCashSalesReturnAmount)}</TableCell>}
                      <TableCell>{!item.isActive && formatCurrency(item.totalCanceledInvoice)}</TableCell>
                      {isShiftEndReceiptAmountBreakdownEnable && <TableCell>{!item.isActive && formatCurrency(item.totalCashReceipt)}</TableCell>}
                      {isShiftEndReceiptAmountBreakdownEnable && <TableCell>{!item.isActive && formatCurrency(item.totalCardReceipt)}</TableCell>}
                      {isShiftEndReceiptAmountBreakdownEnable && <TableCell>{!item.isActive && formatCurrency(item.totalBankTransferReceipt)}</TableCell>}
                      {isShiftEndReceiptAmountBreakdownEnable && <TableCell>{!item.isActive && formatCurrency(item.totalChequeReceipt)}</TableCell>}
                      <TableCell>{!item.isActive && formatCurrency(item.totalReceipt)}</TableCell>
                      <TableCell>
                        {item.cashVariance < 0 ? (
                          <span className="dangerBadge">Short /{item.cashVariance} </span>
                        ) : item.cashVariance > 0 ? (
                          <span className="successBadge">Excess /{item.cashVariance}</span>
                        ) : (
                          ""
                        )}
                      </TableCell>
                      <TableCell>
                        {item.hasPhysicalDifference ? (
                          <span className="dangerBadge">Difference</span>
                        ) : (
                          ""
                        )}
                      </TableCell>
                      <TableCell>{item.warehouseName}</TableCell>
                      <TableCell>{item.createdUser}</TableCell>
                      <TableCell>
                        <ViewCashInOut fetchItems={fetchShifts} shift={item}/>
                      </TableCell>
                      <TableCell>
                        {item.isActive ? (
                          <span className="successBadge">Active</span>
                        ) : (
                          <span className="dangerBadge">Ended</span>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Box display="flex" justifyContent="end" gap={1}>

                          <ViewShift shiftId={item.id} isShiftEnd={item.isActive} />
                          {item.isActive ? (
                            update ? (
                              <EditShift fetchItems={fetchShifts} item={item} />
                            ) : null
                          ) : (
                            <>
                              <ShiftItemReport shiftId={item.id} />
                              {isItemEndInvolveEnable ? (
                                <ShiftStockVariance shift={item} />
                              ) : null}
                              {print ? (
                                <Tooltip title="Print" placement="top">
                                  <a
                                    href={`${Report}/PrintShiftEndLocal?InitialCatalog=${Catelogue}&documentNumber=${item.documentNo}&reportName=${ReportName}&warehouseId=${item.warehouseId}&currentUser=${name}`}
                                    target="_blank"
                                  >
                                    <IconButton aria-label="print" size="small">
                                      <LocalPrintshopIcon color="primary" fontSize="inherit" />
                                    </IconButton>
                                  </a>
                                </Tooltip>
                              ) : null}
                            </>
                          )}
                        </Box>
                      </TableCell>

                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              px={2}
              py={2}
            >
              <Pagination
                count={Math.ceil(totalCount / pageSize)}
                page={page}
                onChange={handlePageChange}
                color="primary"
                shape="rounded"
              />
              <FormControl size="small" sx={{ width: "100px" }}>
                <InputLabel>Page Size</InputLabel>
                <Select value={pageSize} label="Page Size" onChange={handlePageSizeChange}>
                  <MenuItem value={5}>5</MenuItem>
                  <MenuItem value={10}>10</MenuItem>
                  <MenuItem value={25}>25</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </>
  );
}
