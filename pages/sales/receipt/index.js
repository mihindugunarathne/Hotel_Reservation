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
import { Pagination, Typography, FormControl, InputLabel, MenuItem, Select, Button, Tooltip, IconButton, Box } from "@mui/material";
import { toast, ToastContainer } from "react-toastify";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import DateRangeFilter, { buildDateRangeQuery } from "@/components/utils/DateRangeFilter";
import { useRouter } from "next/router";
import { formatCurrency, formatDate } from "@/components/utils/formatHelper";
import DescriptionIcon from "@mui/icons-material/Description";
import GridOnIcon from "@mui/icons-material/GridOn";
import { writeOrganizedExcel } from "@/components/ReportTemplate/exportReportHtmlToExcel";
import GetReportSettingValueByName from "@/components/utils/GetReportSettingValueByName";
import { Report } from "Base/report";
import useShiftCheck from "@/components/utils/useShiftCheck";
import ShareReports from "@/components/UIElements/Modal/Reports/ShareReports";
import { getPaymentMethods } from "@/components/types/types";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import { Catelogue } from "Base/catelogue";

export default function Receipt() {
  const cId = sessionStorage.getItem("category")
  const { navigate, create, update, remove, print, whatsAppShare } = IsPermissionEnabled(cId);
  const router = useRouter();
  const name = localStorage.getItem("name");
  const { data: ReportName } = GetReportSettingValueByName("Receipt");
  const { result: shiftResult, message: shiftMessage } = useShiftCheck();
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const {
    data: receiptList,
    totalCount,
    page,
    pageSize,
    search,
    setPage,
    setPageSize,
    setSearch,
    setExtraQuery,
    fetchData: fetchReceiptList,
      handleSearchChange,
    handlePageChange,
    handlePageSizeChange,
    handleChangePage,
    handleChangeRowsPerPage,
    sortBy,
    sortDirection,
    handleSortChange,
  } = usePaginatedFetch(
      "Receipt/GetAll",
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
    fetchReceiptList(1, search, pageSize, false, "", extra);
  };
  const exportReceiptExcel = async (item) => {
    const lines = item.receiptLineDetails || item.ReceiptLineDetails || [];
    await writeOrganizedExcel(
      {
        title: "RECEIPT",
        detailsLeft: [
          ["Receipt No", item.receiptNumber || "-"],
          ["Receipt Date", formatDate(item.receiptDate) || "-"],
          ["Customer", item.customerName || "-"],
          ["Payment Method", getPaymentMethods(item.paymentType) || "-"],
        ],
        detailsRight: [
          ["Net Total", Number(item.totalPaidAmount ?? 0) || 0],
          ["Sales Person", item.salesPersonName || "-"],
          ["Remark", item.remark || "-"],
        ],
        sections: [
          {
            title: "Invoice Allocations",
            headers: ["Invoice No", "Payment Date", "Invoice Amount", "Received Amount"],
            rows: lines.map((line) => [
              line.invoiceNo || line.InvoiceNo || line.documentNo || "-",
              formatDate(line.paymentDate || line.PaymentDate || line.receiptDate) || "-",
              Number(line.totalInvoiceAmount ?? line.TotalInvoiceAmount ?? 0) || 0,
              Number(line.receivedAmount ?? line.ReceivedAmount ?? 0) || 0,
            ]),
            totals: [
              ["Received Amount", Number(item.totalPaidAmount ?? 0) || 0],
            ],
          },
        ],
      },
      `Receipt_${item.receiptNumber || "document"}`
    );
  };

  const navigateToCreate = () => {
    if (shiftResult) {
      toast.warning(shiftMessage);
      return;
    }
    router.push({
      pathname: "/sales/receipt/create-receipt" });
  };

  if (!navigate) {
    return <AccessDenied />;
  }

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Receipt</h1>
        <ul>
          <li>
            <Link href="/sales/receipt/">Receipt</Link>
          </li>
        </ul>
      </div>
      <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}>
        <Grid item xs={12} lg={4} order={{ xs: 2, lg: 1 }}>
          <Search className="search-form">
            <StyledInputBase
              placeholder="Search by Receipt No or Customer.."
              inputProps={{ "aria-label": "search" }}
              value={search}
              onChange={handleSearchChange}
            />
          </Search>
        </Grid>
        <Grid item xs={12} lg={8} mb={1} display="flex" justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap" order={{ xs: 1, lg: 2 }}>
          <DateRangeFilter fromDate={fromDate} toDate={toDate} onChange={handleDateRangeChange} />
          {create ? <Button variant="outlined" onClick={() => navigateToCreate()}>
            + Add New
          </Button> : ""}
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
                  <TableCell>#</TableCell>
                  <SortableTableCell label="Receipt Date" sortKey="receiptDate" {...sortProps} />
                  <SortableTableCell label="Receipt No" sortKey="receiptNumber" {...sortProps} />
                  <SortableTableCell label="Customer" sortKey="customerName" {...sortProps} />
                  <SortableTableCell label="Payment Method" sortKey="paymentType" {...sortProps} />
                  <SortableTableCell label="Net Total (Rs)" sortKey="totalPaidAmount" {...sortProps} />
                  <SortableTableCell label="SalesPerson" sortKey="salesPersonName" {...sortProps} />
                  <SortableTableCell label="Remark" sortKey="remark" {...sortProps} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {receiptList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center">
                      <Typography color="error">
                        No Receipts Available
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  receiptList.map((item, index) => {
                    const whatsapp = `/PrintDocuments?InitialCatalog=${Catelogue}&documentNumber=${item.receiptNumber}&reportName=${ReportName}&warehouseId=${item.warehouseId}&currentUser=${name}`;
                    const reportLink = `/PrintDocumentsLocal?InitialCatalog=${Catelogue}&documentNumber=${item.receiptNumber}&reportName=${ReportName}&warehouseId=${item.warehouseId}&currentUser=${name}`;
                    return (
                      <TableRow key={item.receiptNumber}>
                        <TableCell>{index + 1}</TableCell>
                        <TableCell>{formatDate(item.receiptDate)}</TableCell>
                        <TableCell>{item.receiptNumber}</TableCell>
                        <TableCell>{item.customerName}</TableCell>
                        <TableCell>
                          <Box display="flex" gap={1} alignItems="center">
                            {getPaymentMethods(item.paymentType)}
                            {item.chequeRejected ?
                              <span className="dangerBadge">Rejected</span>
                              : ""}
                          </Box>
                        </TableCell>
                        <TableCell>
                          {formatCurrency(item.totalPaidAmount)}
                        </TableCell>
                        <TableCell>{item.salesPersonName}</TableCell>
                        <TableCell>{item.remark}</TableCell>
                        <TableCell align="right">
                          <Box display="flex" justifyContent="end" gap={1}>
                            {whatsAppShare ? (
                              <ShareReports url={whatsapp} mobile={item.customerContactNo} />
                            ) : ""}
                            {print ? <Tooltip title="Print (Custom)" placement="top">
                              <a href={`${Report}` + reportLink} target="_blank" rel="noopener noreferrer">
                                <IconButton aria-label="print custom" size="small">
                                  <DescriptionIcon color="action" fontSize="medium" />
                                </IconButton>
                              </a>
                            </Tooltip> : ""}
                            {print ? (
                              <Tooltip title="Convert to Excel" placement="top">
                                <IconButton
                                  aria-label="Convert to Excel"
                                  size="small"
                                  onClick={() => exportReceiptExcel(item)}
                                >
                                  <GridOnIcon color="success" fontSize="medium" />
                                </IconButton>
                              </Tooltip>
                            ) : ""}
                          </Box>
                        </TableCell>
                      </TableRow>
                    );
                  })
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