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
import {
  Pagination,
  Typography,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Button,
  Box,
  IconButton,
  Tooltip,
  CircularProgress } from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import LocalPrintshopIcon from "@mui/icons-material/LocalPrintshop";
import DescriptionIcon from "@mui/icons-material/Description";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import { ToastContainer } from "react-toastify";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import DateRangeFilter, { buildDateRangeQuery, readQueryValue } from "@/components/utils/DateRangeFilter";
import { useRouter } from "next/router";
import { formatCurrency, formatDate } from "@/components/utils/formatHelper";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import CancelSalesQuotationById from "./CancelSalesQuotationById";
import GetReportSettingValueByName from "@/components/utils/GetReportSettingValueByName";
import { Report } from "Base/report";
import { Catelogue } from "Base/catelogue";

const getQuotationDiscountDetails = (item) => {
  const gross = Number(item?.grossTotal ?? item?.GrossTotal ?? 0);
  const net = Number(item?.netTotal ?? item?.NetTotal ?? 0);
  const discount = Math.max(0, Number((gross - net).toFixed(2)));
  const discountPercentOfGross =
    gross > 0.000001 ? Math.round((discount / gross) * 10000) / 100 : 0;
  return { gross, net, discount, discountPercentOfGross };
};

const ALLOWED_PAGE_SIZES = [5, 10, 25];

const parseQueryInt = (value, fallback) => {
  const raw = Array.isArray(value) ? value[0] : value;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

const parseQueryPageSize = (value) => {
  const n = parseQueryInt(value, 10);
  return ALLOWED_PAGE_SIZES.includes(n) ? n : 10;
};

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;

const consumeDocumentReload = () => {
  if (typeof window === "undefined") return false;
  if (window.__listPaginationReloadConsumed) return false;
  const nav = performance.getEntriesByType?.("navigation")?.[0];
  const isReload =
    nav && typeof nav.type === "string"
      ? nav.type === "reload"
      : typeof performance.navigation !== "undefined" && performance.navigation.type === 1;
  if (!isReload) return false;
  window.__listPaginationReloadConsumed = true;
  return true;
};

const syncListPaginationQuery = (router, nextPage, nextPageSize, dates) => {
  if (!router.isReady) return;
  const page = String(nextPage);
  const pageSize = String(nextPageSize);
  const nextQuery = { ...router.query, page, pageSize };
  const nextFrom = dates ? dates.fromDate || "" : readQueryValue(router.query, "fromDate");
  const nextTo = dates ? dates.toDate || "" : readQueryValue(router.query, "toDate");
  if (dates) {
    if (nextFrom) nextQuery.fromDate = nextFrom;
    else delete nextQuery.fromDate;
    if (nextTo) nextQuery.toDate = nextTo;
    else delete nextQuery.toDate;
  }
  const currentPage = readQueryValue(router.query, "page");
  const currentSize = readQueryValue(router.query, "pageSize");
  const currentFrom = readQueryValue(router.query, "fromDate");
  const currentTo = readQueryValue(router.query, "toDate");
  if (currentPage === page && currentSize === pageSize && currentFrom === nextFrom && currentTo === nextTo) return;
  router.replace(
    { pathname: router.pathname, query: nextQuery },
    undefined,
    { shallow: true }
  );
};

export default function SalesQuotation() {
  const cId = typeof window !== "undefined" ? sessionStorage.getItem("category") : null;
  const name = typeof window !== "undefined" ? localStorage.getItem("name") : "";
  const { navigate, create, update, remove, print, customPrint, whatsAppShare, permissionsLoading } =
    IsPermissionEnabled(cId);
  const { data: reportName } = GetReportSettingValueByName("SalesQuotation");
  const router = useRouter();
  const initialFromDate = readQueryValue(router.query, "fromDate");
  const initialToDate = readQueryValue(router.query, "toDate");

  const {
    data: quotationList,
    totalCount,
    page,
    pageSize,
    search,
    setPage,
    setPageSize,
    setSearch,
    setExtraQuery,
    fetchData: fetchQuotationList,
      handleSearchChange,
    handlePageChange,
    handlePageSizeChange,
    handleChangePage,
    handleChangeRowsPerPage,
    sortBy,
    sortDirection,
    handleSortChange,
  } = usePaginatedFetch(
      "SalesQuotation/GetAll",
      "",
      10,
      false,
      false,
      "",
      buildDateRangeQuery(initialFromDate, initialToDate)
    );
  const sortProps = { sortBy, sortDirection, onSort: handleSortChange };
  const tableContainerRef = useRef(null);
  useEffect(() => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [page, pageSize]);
  const [fromDate, setFromDate] = useState(initialFromDate);
  const [toDate, setToDate] = useState(initialToDate);
  const handleDateRangeChange = (from, to) => {
    setFromDate(from);
    setToDate(to);
    const extra = buildDateRangeQuery(from, to);
    setExtraQuery(extra);
    setPage(1);
    fetchQuotationList(1, search, pageSize, false, "", extra);
  };
  const restoredFromQueryRef = useRef(false);

  useEffect(() => {
    if (!router.isReady || restoredFromQueryRef.current) return;
    restoredFromQueryRef.current = true;
    const isReload = consumeDocumentReload();
    const queryPage = isReload ? DEFAULT_PAGE : parseQueryInt(router.query.page, DEFAULT_PAGE);
    const querySize = isReload ? DEFAULT_PAGE_SIZE : parseQueryPageSize(router.query.pageSize);
    const queryFrom = readQueryValue(router.query, "fromDate");
    const queryTo = readQueryValue(router.query, "toDate");
    const extra = buildDateRangeQuery(queryFrom, queryTo);
    if (queryFrom || queryTo) {
      setFromDate(queryFrom);
      setToDate(queryTo);
      setExtraQuery(extra);
    }
    if (queryPage === DEFAULT_PAGE && querySize === DEFAULT_PAGE_SIZE && !queryFrom && !queryTo) {
      if (isReload) {
        syncListPaginationQuery(router, queryPage, querySize);
      }
      return;
    }
    setPage(queryPage);
    setPageSize(querySize);
    fetchQuotationList(queryPage, search, querySize, false, "", extra);
  }, [router.isReady]);

  const onPageChange = (event, value) => {
    handlePageChange(event, value);
    syncListPaginationQuery(router, value, pageSize, { fromDate, toDate });
  };

  const onPageSizeChange = (event) => {
    handlePageSizeChange(event);
    const size = Number(event.target.value);
    const maxPage = Math.max(1, Math.ceil(totalCount / size) || 1);
    const newPage = Math.min(page, maxPage);
    syncListPaginationQuery(router, newPage, size, { fromDate, toDate });
  };

  const navigateToCreate = () => {
    router.push({
      pathname: "/sales/sales-quotation/create-sales-quotation" });
  };

  const buildQuotationShareText = (item) => {
    const { gross, net, discount, discountPercentOfGross } =
      getQuotationDiscountDetails(item);
    const parts = [
      `Sales Quotation: ${item.documentNo || ""}`,
      `Customer: ${item.customerName || ""}`,
      `Date: ${formatDate(item.documentDate)}`,
      `Gross total: ${formatCurrency(gross)}`,
    ];
    if (discount >= 0.01) {
      parts.push(
        `Discount: ${formatCurrency(discount)} (${discountPercentOfGross}% of gross)`
      );
    }
    parts.push(`Net total: ${formatCurrency(net)}`);
    if (item.remark) parts.push(`Remark: ${item.remark}`);
    return parts.join("\n");
  };

  const openWhatsAppForQuotation = (item) => {
    const text = encodeURIComponent(buildQuotationShareText(item));
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  };

  const openSalesQuotationPrintPopup = (item) => {
    const query = new URLSearchParams({
      id: String(item.id ?? ""),
      documentNumber: item.documentNo ?? "" });

    window.open(
      `/sales/sales-quotation/print?${query.toString()}`,
      `sales-quotation-print-${item.id}`,
      "popup=yes,width=1200,height=900,scrollbars=yes,resizable=yes"
    );
  };

  if (permissionsLoading) {
    return (
      <Box display="flex" justifyContent="center" py={6}>
        <CircularProgress />
      </Box>
    );
  }

  if (!navigate) {
    return <AccessDenied />;
  }

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Sales Quotation</h1>
        <ul>
          <li>
            <Link href="/sales/sales-quotation/">Sales Quotation</Link>
          </li>
        </ul>
      </div>
      <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}>
        <Grid item xs={12} lg={4} order={{ xs: 2, lg: 1 }}>
          <Search className="search-form">
            <StyledInputBase
              placeholder="Search by Quotation No, Customer"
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
          <DateRangeFilter fromDate={fromDate} toDate={toDate} onChange={handleDateRangeChange} />
          {create && (
            <Button variant="outlined" onClick={navigateToCreate}>
              + Add New
            </Button>
          )}
        </Grid>
        <Grid item xs={12} order={{ xs: 3, lg: 3 }}>
          <Paper>
          <TableContainer
            ref={tableContainerRef}
            sx={{ maxHeight: 560, overflow: "auto" }}
          >
            <Table stickyHeader aria-label="sales quotation table" className="dark-table">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <SortableTableCell label="Quotation Date" sortKey="documentDate" {...sortProps} />
                  <SortableTableCell label="Quotation No" sortKey="documentNo" {...sortProps} />
                  <SortableTableCell label="Customer" sortKey="customerName" {...sortProps} />
                  <SortableTableCell label="Salesperson" sortKey="salesPersonName" {...sortProps} />
                  <SortableTableCell label="Gross Total (Rs)" sortKey="grossTotal" align="right" {...sortProps} />
                  {/* <TableCell align="right">Discount (Rs)</TableCell>
                  <TableCell align="right">Disc. %</TableCell> */}
                  <SortableTableCell label="Net Total (Rs)" sortKey="netTotal" align="right" {...sortProps} />
                  <SortableTableCell label="Remark" sortKey="remark" {...sortProps} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {quotationList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} align="center">
                      <Typography color="error">
                        No Sales Quotations Available
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  quotationList.map((item, index) => {
                    const { gross, net, discount, discountPercentOfGross } =
                      getQuotationDiscountDetails(item);
                    const reportLink = `/PrintDocumentsLocal?InitialCatalog=${Catelogue}&documentNumber=${item.documentNo}&reportName=${reportName}&warehouseId=${item.warehouseId}&currentUser=${name}`;
                    return (
                    <TableRow key={item.id}>
                      <TableCell>{(page - 1) * pageSize + index + 1}</TableCell>
                      <TableCell>{formatDate(item.documentDate)}</TableCell>
                      <TableCell>{item.documentNo}</TableCell>
                      <TableCell>{item.customerName}</TableCell>
                      <TableCell>{item.salesPersonName || "-"}</TableCell>
                      <TableCell align="right">{formatCurrency(gross)}</TableCell>
                      {/* <TableCell align="right">{formatCurrency(discount)}</TableCell>
                      <TableCell align="right">
                        {discount >= 0.01
                          ? `${discountPercentOfGross}%`
                          : "—"}
                      </TableCell> */}
                      <TableCell align="right">{formatCurrency(net)}</TableCell>
                      <TableCell>{item.remark}</TableCell>
                      <TableCell align="right">
                        <Box display="flex" justifyContent="end" gap={0.5} flexWrap="wrap">
                          {whatsAppShare ? (
                            <Tooltip title="Share via WhatsApp" placement="top">
                              <IconButton
                                size="small"
                                aria-label="share quotation on WhatsApp"
                                onClick={() => openWhatsAppForQuotation(item)}
                                sx={{ color: "#7b68ee" }}
                              >
                                <WhatsAppIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : ""}
                          {customPrint ? (
                            <Tooltip title="Print (Custom)" placement="top">
                              <a href={`${Report}${reportLink}`} target="_blank" rel="noopener noreferrer">
                                <IconButton size="small" aria-label="print quotation custom">
                                  <DescriptionIcon color="action" fontSize="small" />
                                </IconButton>
                              </a>
                            </Tooltip>
                          ) : ""}
                          {print ? (
                            <Tooltip title="Print (Default)" placement="top">
                              <IconButton
                                size="small"
                                aria-label="print quotation default"
                                onClick={() => openSalesQuotationPrintPopup(item)}
                                sx={{ color: "#7b68ee" }}
                              >
                                <LocalPrintshopIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : ""}
                          {update && (
                            <IconButton
                              size="small"
                              aria-label="edit quotation"
                              onClick={() =>
                                router.push(
                                  `/sales/sales-quotation/create-sales-quotation?id=${item.id}`
                                )
                              }
                            >
                              <EditIcon color="primary" fontSize="small" />
                            </IconButton>
                          )}
                          {remove && (
                            <CancelSalesQuotationById
                              quotationId={item.id}
                              fetchItems={fetchQuotationList}
                            />
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  )})
                )}
              </TableBody>
            </Table>
          </TableContainer>
            <Grid container justifyContent="space-between" alignItems="center" sx={{ px: 2, py: 1.5 }}>
              <Pagination
                count={Math.ceil(totalCount / pageSize)}
                page={page}
                onChange={onPageChange}
                color="primary"
                shape="rounded"
              />
              <FormControl size="small" sx={{ mr: 2, width: "100px" }}>
                <InputLabel>Page Size</InputLabel>
                <Select
                  value={pageSize}
                  label="Page Size"
                  onChange={onPageSizeChange}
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
    </>
  );
}
