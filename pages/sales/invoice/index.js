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
import LocalPrintshopIcon from "@mui/icons-material/LocalPrintshop";
import ArticleIcon from "@mui/icons-material/Article";
import GetReportSettingValueByName from "@/components/utils/GetReportSettingValueByName";
import { Report } from "Base/report";
import useShiftCheck from "@/components/utils/useShiftCheck";
import ShareReports from "@/components/UIElements/Modal/Reports/ShareReports";
import ReceiptIcon from '@mui/icons-material/Receipt';
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import CancelConfirmationById from "./CancelConfirmationById";
import { Catelogue } from "Base/catelogue";
import IsAppSettingEnabled from "@/components/utils/IsAppSettingEnabled";
import { getPaymentMethods } from "@/components/types/types";

export default function Invoice() {
  const cId = sessionStorage.getItem("category")
  const { navigate, create, update, remove, print, customPrint, whatsAppShare } = IsPermissionEnabled(cId);
  const router = useRouter();
  const name = localStorage.getItem("name");
  const { data: InvoiceReportName } = GetReportSettingValueByName("Invoice");
  const { data: POSInvoiceReportName } = GetReportSettingValueByName("POSInvoice");
  const { result: shiftResult, message: shiftMessage } = useShiftCheck();
  const { data: isBookingSystem } = IsAppSettingEnabled(
    "IsBookingSystem"
  );
  const { data: isPaymentTypeEnableToInvoice } = IsAppSettingEnabled(
    "IsPaymentTypeEnableToInvoice"
  );
  const { data: isDoctorInvolved } = IsAppSettingEnabled(
    "IsDoctorInvolved"
  );
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const {
    data: invoiceList,
    totalCount,
    page,
    pageSize,
    search,
    setPage,
    setPageSize,
    setSearch,
    setExtraQuery,
    fetchData: fetchInvoiceList,
      handleSearchChange,
    handlePageChange,
    handlePageSizeChange,
    handleChangePage,
    handleChangeRowsPerPage,
    sortBy,
    sortDirection,
    handleSortChange,
  } = usePaginatedFetch(
      "SalesInvoice/GetAll",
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
    fetchInvoiceList(1, search, pageSize, false, "", extra);
  };

  const navigateToCreate = () => {
    if (shiftResult) {
      toast.warning(shiftMessage);
      return;
    }
    router.push({
      pathname: "/sales/invoice/create-invoice" });
  };

  const openInvoicePrintPopup = (item) => {
    const query = new URLSearchParams({
      id: String(item.id ?? ""),
      documentNumber: item.documentNo ?? "" });

    window.open(
      `/sales/invoice/print?${query.toString()}`,
      `invoice-print-${item.id}`,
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
        <h1>Invoice</h1>
        <ul>
          <li>
            <Link href="/sales/invoice/">Invoice</Link>
          </li>
        </ul>
      </div>
      <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}>
        <Grid item xs={12} lg={4} order={{ xs: 2, lg: 1 }}>
          <Search className="search-form">
            <StyledInputBase
              placeholder="Search by Invoice No, Warehouse or Customer Name.."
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
                  <SortableTableCell label="Invoice Date" sortKey="documentDate" {...sortProps} />
                  <SortableTableCell label="Invoice No" sortKey="documentNo" {...sortProps} />
                  {!isBookingSystem && (
                    <SortableTableCell label="Warehouse" sortKey="warehouseName" {...sortProps} />
                  )}
                  <SortableTableCell label="Net Total (Rs)" sortKey="netTotal" {...sortProps} />
                  <SortableTableCell label="Customer" sortKey="customerName" {...sortProps} />
                  {isPaymentTypeEnableToInvoice && (
                    <SortableTableCell label="Payment Type" sortKey="paymentType" {...sortProps} />
                  )}
                  {isDoctorInvolved && (
                    <>
                      <SortableTableCell label="Doctor" sortKey="doctorName" {...sortProps} />
                      <SortableTableCell label="Patient Reg. No" sortKey="regNo" {...sortProps} />
                    </>
                  )}
                  <SortableTableCell label="Remark" sortKey="remark" {...sortProps} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoiceList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center">
                      <Typography color="error">
                        No Invoices Available
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  invoiceList.map((item, index) => {
                    const cancelled = item.isCanceled === true;
                    const whatsapp = `/PrintDocuments?InitialCatalog=${Catelogue}&documentNumber=${item.documentNo}&reportName=${InvoiceReportName}&warehouseId=${item.warehouseId}&currentUser=${name}`;
                    const invoiceReportLink = `/PrintDocumentsLocal?InitialCatalog=${Catelogue}&documentNumber=${item.documentNo}&reportName=${InvoiceReportName}&warehouseId=${item.warehouseId}&currentUser=${name}`;
                    const POSInvoiceReportLink = `/PrintDocumentsLocal?InitialCatalog=${Catelogue}&documentNumber=${item.documentNo}&reportName=${POSInvoiceReportName}&warehouseId=${item.warehouseId}&currentUser=${name}`;
                    return (

                      <TableRow
                        key={item.id}
                        sx={cancelled ? { opacity: 0.55, "& .MuiTableCell-root": { color: "text.disabled" } } : undefined}
                      >
                        <TableCell>{index + 1}</TableCell>
                        <TableCell>{formatDate(item.documentDate)}</TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center" gap={1}>
                            <span>{item.documentNo}</span>
                            {cancelled && (
                              <Typography variant="caption" color="error" sx={{ fontWeight: 600 }}>
                                Cancelled
                              </Typography>
                            )}
                          </Box>
                        </TableCell>
                        {!isBookingSystem && (<TableCell>{item.warehouseName}</TableCell>)}
                        <TableCell>{formatCurrency(item.netTotal)}</TableCell>
                        <TableCell>{item.customerName}</TableCell>
                        {isPaymentTypeEnableToInvoice && (<TableCell>{getPaymentMethods(item.paymentType)}</TableCell>)}
                        {isDoctorInvolved && (
                          <>
                            <TableCell>{item.doctorName}</TableCell>
                            <TableCell>{item.regNo}</TableCell>
                          </>
                        )}
                        <TableCell>{item.remark}</TableCell>
                        <TableCell align="right">
                          {!cancelled && (
                          <Box display="flex" justifyContent="end" gap={1}>
                            {whatsAppShare ? (
                              <ShareReports url={whatsapp} mobile={item.customerContactNo} />
                            ) : ""}
                            {print ? (
                              <Tooltip title="Print" placement="top">
                                <a href={`${Report}` + invoiceReportLink} target="_blank">
                                  <IconButton aria-label="print" size="small">
                                    <LocalPrintshopIcon color="primary" fontSize="medium" />
                                  </IconButton>
                                </a>
                              </Tooltip>
                            ) : ""}
                            {print ? (
                              <Tooltip title="Print (Local)" placement="top">
                                <IconButton
                                  aria-label="print local"
                                  size="small"
                                  onClick={() => openInvoicePrintPopup(item)}
                                >
                                  <ArticleIcon color="primary" fontSize="medium" />
                                </IconButton>
                              </Tooltip>
                            ) : ""}
                            {customPrint ? (
                              <Tooltip title="Print (Custom)" placement="top">
                                <a href={`${Report}` + POSInvoiceReportLink} target="_blank">
                                  <IconButton aria-label="print custom" size="small">
                                    <ReceiptIcon color="primary" fontSize="medium" />
                                  </IconButton>
                                </a>
                              </Tooltip>
                            ) : ""}
                            {remove ? <CancelConfirmationById invId={item.id} fetchItems={fetchInvoiceList} /> : ""}
                          </Box>
                          )}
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