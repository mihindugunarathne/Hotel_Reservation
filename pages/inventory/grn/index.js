import React, { useEffect, useRef, useState } from "react";
import Grid from "@mui/material/Grid";
import {
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Tooltip,
  IconButton,
  Box,
  Pagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions } from "@mui/material";
import Link from "next/link";
import styles from "@/styles/PageTitle.module.css";
import { toast, ToastContainer } from "react-toastify";
import { useRouter } from "next/router";
import { formatDate } from "@/components/utils/formatHelper";
import PurchaseOrder from "../purchase-order";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import GetAllSalesPersons from "@/components/utils/GetAllSalesPerson";
import IsAppSettingEnabled from "@/components/utils/IsAppSettingEnabled";
import GetReportSettingValueByName from "@/components/utils/GetReportSettingValueByName";
import LocalPrintshopIcon from "@mui/icons-material/LocalPrintshop";
import DescriptionIcon from "@mui/icons-material/Description";
import ShareReports from "@/components/UIElements/Modal/Reports/ShareReports";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import DateRangeFilter, { buildDateRangeQuery } from "@/components/utils/DateRangeFilter";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import { Catelogue } from "Base/catelogue";
import IsFiscalPeriodAvailable from "@/components/utils/IsFiscalPeriodAvailable";
import { Report } from "Base/report";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";

const GRN = () => {
  const cId = sessionStorage.getItem("category")
  const { navigate, create, update, remove, print, customPrint, whatsAppShare } = IsPermissionEnabled(cId);
  const name = localStorage.getItem("name");
  const { data: IsSupplierSalesRef } = IsAppSettingEnabled(
    "IsSupplierSalesRef"
  );
  const { data: ReportName } = GetReportSettingValueByName("GoodReceivedNote");
  const router = useRouter();
  const { data: salesPersonList } = GetAllSalesPersons();
  const [salesPersonInfo, setSalesPersonInfo] = useState({});
  const [printItem, setPrintItem] = useState(null);
  const { data: isFiscalPeriodAvailable } = IsFiscalPeriodAvailable();

  const navigateToCreate = () => {
    if (!isFiscalPeriodAvailable) {
      toast.warning("Please Start Fiscal Period First");
      return;
    }
    router.push({
      pathname: "/inventory/grn/create-grn" });
  };
  useEffect(() => {
    if (salesPersonList) {
      const personMap = salesPersonList.reduce((acc, person) => {
        acc[person.id] = person;
        return acc;
      }, {});
      setSalesPersonInfo(personMap);
    }
  }, [salesPersonList]);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const {
    data: grnList,
    totalCount,
    page,
    pageSize,
    search,
    setPage,
    setPageSize,
    setSearch,
    setExtraQuery,
    fetchData: fetchGRNList,
      handleSearchChange,
    handlePageChange,
    handlePageSizeChange,
    handleChangePage,
    handleChangeRowsPerPage,
    sortBy,
    sortDirection,
    handleSortChange,
  } = usePaginatedFetch(
      "GoodReceivedNote/GetAllGRN",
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
    fetchGRNList(1, search, pageSize, false, "", extra);
  };
  if (!navigate) {
    return <AccessDenied />;
  }

  const tableColumnCount =
    8 + (IsSupplierSalesRef ? 1 : 0) + 2;

  const openGRNPrintPopup = (item, showVat) => {
    const query = new URLSearchParams({
      id: String(item.id ?? ""),
      documentNumber: item.documentNo ?? "",
      showVat: showVat ? "1" : "0" });

    window.open(
      `/inventory/grn/print?${query.toString()}`,
      `grn-print-${item.id}`,
      "popup=yes,width=1200,height=900,scrollbars=yes,resizable=yes"
    );
  };

  const handleVatPrintChoice = (showVat) => {
    if (!printItem) return;
    openGRNPrintPopup(printItem, showVat);
    setPrintItem(null);
  };

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Goods Receive Notes</h1>
        <ul>
          <li>
            <Link href="/inventory/grn">Goods Receive Notes</Link>
          </li>
        </ul>
      </div>
      <Grid
        container
        rowSpacing={1}
        columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}
      >
        <Grid item xs={12} lg={4} order={{ xs: 2, lg: 1 }}>
          <Search className="search-form">
            <StyledInputBase
              placeholder="Search by GRN No or Supplier.."
              inputProps={{ "aria-label": "search" }}
              value={search}
              onChange={handleSearchChange}
            />
          </Search>
        </Grid>
        <Grid
          item
          xs={12}
          lg={8}
          mb={1}
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          gap={1}
          flexWrap="wrap"
          order={{ xs: 1, lg: 2 }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
            <DateRangeFilter fromDate={fromDate} toDate={toDate} onChange={handleDateRangeChange} />
          </Box>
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
                  <SortableTableCell label="GRN Date" sortKey="grnDate" {...sortProps} />
                  <SortableTableCell label="GRN No" sortKey="documentNo" {...sortProps} />
                  <SortableTableCell label="PO No" sortKey="purchaseOrderNo" {...sortProps} />
                  <TableCell>Reference No</TableCell>
                  <SortableTableCell label="Supplier" sortKey="supplierName" {...sortProps} />
                  {IsSupplierSalesRef && (
                    <SortableTableCell label="Sales Person" sortKey="salesPerson" {...sortProps} />
                  )}
                  <TableCell>Remark</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {grnList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={tableColumnCount} align="center">
                      <Typography color="error">
                        No Goods Receive Notes Available
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  grnList.map((item, index) => {
                    const whatsapp = `/PrintDocuments?InitialCatalog=${Catelogue}&documentNumber=${item.documentNo}&reportName=${ReportName}&warehouseId=${item.warehouseId}&currentUser=${name}`;
                    const reportLink = `/PrintDocumentsLocal?InitialCatalog=${Catelogue}&documentNumber=${item.documentNo}&reportName=${ReportName}&warehouseId=${item.warehouseId}&currentUser=${name}`;
                    return (
                      <TableRow key={item.id}>
                        <TableCell>{(page - 1) * pageSize + index + 1}</TableCell>
                        <TableCell>
                          {item.purchaseOrderNo != null ? item.updatedOn ? formatDate(item.updatedOn) : formatDate(item.createdOn) : item.grnDate ? formatDate(item.grnDate) : formatDate(item.createdOn)}
                        </TableCell>
                        <TableCell>{item.documentNo}</TableCell>
                        <TableCell>{item.purchaseOrderNo != null ? item.purchaseOrderNo : "N/A"}</TableCell>
                        <TableCell>{item.referanceNo}</TableCell>
                        <TableCell>{item.supplierName}</TableCell>
                        {IsSupplierSalesRef && (
                          <TableCell>
                            {salesPersonInfo[item.salesPerson]?.name || "-"}
                          </TableCell>
                        )}
                        <TableCell>{item.remark}</TableCell>
                        <TableCell align="right">
                          <Box display="flex" justifyContent="end" gap={1}>
                            {whatsAppShare ? (
                              <ShareReports url={whatsapp} mobile={item.supplierMobileNo} />
                            ) : ""}
                            {customPrint ? (
                              <Tooltip title="Print (Custom)" placement="top">
                                <a href={`${Report}${reportLink}`} target="_blank" rel="noopener noreferrer">
                                  <IconButton aria-label="print custom" size="small">
                                    <DescriptionIcon color="action" fontSize="medium" />
                                  </IconButton>
                                </a>
                              </Tooltip>
                            ) : ""}
                            {print ? (
                              <Tooltip title="Print (Default)" placement="top">
                                <IconButton
                                  aria-label="print default"
                                  size="small"
                                  onClick={() => setPrintItem(item)}
                                >
                                  <LocalPrintshopIcon color="primary" fontSize="medium" />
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
      <Dialog
        open={Boolean(printItem)}
        onClose={() => setPrintItem(null)}
        aria-labelledby="grn-vat-column-title"
      >
        <DialogTitle id="grn-vat-column-title">Print Goods Receive Note</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Do you want to create a separate column for VAT?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => handleVatPrintChoice(false)}>No</Button>
          <Button variant="contained" onClick={() => handleVatPrintChoice(true)}>
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default GRN;
