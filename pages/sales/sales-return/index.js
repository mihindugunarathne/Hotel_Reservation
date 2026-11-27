import React, { useEffect, useRef, useState } from "react";
import usePaginationHandlers from "@/components/hooks/usePaginationHandlers";
import DateRangeFilter, { appendDateRangeParams } from "@/components/utils/DateRangeFilter";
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
import { Pagination, Typography, FormControl, InputLabel, MenuItem, Select, Button, Tooltip, IconButton } from "@mui/material";
import LocalPrintshopIcon from "@mui/icons-material/LocalPrintshop";
import { toast, ToastContainer } from "react-toastify";
import BASE_URL from "Base/api";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import { useRouter } from "next/router";
import { formatCurrency, formatDate } from "@/components/utils/formatHelper";
import useShiftCheck from "@/components/utils/useShiftCheck";
import { getPaymentMethods } from "@/components/types/types";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import { appendSortQuery, nextSortState } from "@/components/utils/listSort";

const SALES_RETURN_CATEGORY_ID = "62";

export default function SalesReturn() {
    if (typeof window !== "undefined") {
        sessionStorage.setItem("category", SALES_RETURN_CATEGORY_ID);
    }
    const cId = SALES_RETURN_CATEGORY_ID;
    const { navigate, create, update, remove, print } = IsPermissionEnabled(cId);
    const [salesReturnList, setSalesReturnList] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalCount, setTotalCount] = useState(0);
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [sort, setSort] = useState({ sortBy: "", sortDirection: "asc" });
    const sortRef = useRef(sort);
    const tableContainerRef = useRef(null);
    useEffect(() => {
        if (tableContainerRef.current) {
            tableContainerRef.current.scrollTop = 0;
        }
    }, [page, pageSize]);
    sortRef.current = sort;
    const router = useRouter();
    const { result: shiftResult, message: shiftMessage } = useShiftCheck();

    const fetchSalesReturnList = async (page = 1, search = "", size = pageSize, from = fromDate, to = toDate, sortState = sortRef.current) => {
        try {
            const token = localStorage.getItem("token");
            const skip = (page - 1) * size;
            const searchParam = search ? encodeURIComponent(search) : "null";
            const query = appendSortQuery(
                appendDateRangeParams(
                `${BASE_URL}/SalesReturn/GetAllSalesReturnSkipAndTake?SkipCount=${skip}&MaxResultCount=${size}&Search=${searchParam}`,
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
            setSalesReturnList(data.result.items);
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
        onFetch: (targetPage, value, size) => fetchSalesReturnList(targetPage, value, size, fromDate, toDate, sortRef.current),
    });

    const handleSortChange = (sortKey) => {
        const nextSort = nextSortState(sortRef.current, sortKey);
        sortRef.current = nextSort;
        setSort(nextSort);
        setPage(1);
        fetchSalesReturnList(1, searchTerm, pageSize, fromDate, toDate, nextSort);
    };

    useEffect(() => {
        fetchSalesReturnList();
    }, []);

    const handleDateRangeChange = (from, to) => {
        setFromDate(from);
        setToDate(to);
        setPage(1);
        fetchSalesReturnList(1, searchTerm, pageSize, from, to);
    };

    const openSalesReturnPrintPopup = (item) => {
        const query = new URLSearchParams({
            id: String(item.id ?? ""),
            documentNumber: item.documentNo ?? "",
        });

        window.open(
            `/sales/sales-return/print?${query.toString()}`,
            `sales-return-print-${item.id}`,
            "popup=yes,width=1200,height=900,scrollbars=yes,resizable=yes"
        );
    };

    const navigateToCreate = () => {
        if (shiftResult) {
            toast.warning(shiftMessage);
            return;
        }
        router.push("/sales/sales-return/create");
    };

    if (!navigate) {
        return <AccessDenied />;
    }

    return (
        <>
            <ToastContainer />
            <div className={styles.pageTitle}>
                <h1>Sales Returns</h1>
                <ul>
                    <li>
                        <Link href="/sales/sales-return/">Sales Returns</Link>
                    </li>
                </ul>
            </div>
            <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}>
                <Grid item xs={12} lg={4} order={{ xs: 2, lg: 1 }}>
                    <Search className="search-form">
                        <StyledInputBase
                            placeholder="Search by Return No, Customer or Invoice No.."
                            inputProps={{ "aria-label": "search" }}
                            value={searchTerm}
                            onChange={handleSearchChange}
                        />
                    </Search>
                </Grid>
                <Grid item xs={12} lg={8} mb={1} display="flex" justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap" order={{ xs: 1, lg: 2 }}>
                    <DateRangeFilter fromDate={fromDate} toDate={toDate} onChange={handleDateRangeChange} />
                    {create ? <Button variant="outlined" onClick={navigateToCreate}>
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
                                    <SortableTableCell label="Return Date" sortKey="salesReturnDate" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                                    <SortableTableCell label="Return No" sortKey="documentNo" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                                    <SortableTableCell label="Customer Name" sortKey="customerName" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                                    <SortableTableCell label="Invoice No" sortKey="invoiceNo" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                                    <SortableTableCell label="Payment Type" sortKey="paymentType" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                                    <SortableTableCell label="Return Amount" sortKey="returnAmount" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                                    <TableCell align="right">Action</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {salesReturnList.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} align="center">
                                            <Typography color="error">No Sales Returns Available</Typography>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    salesReturnList.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell>{formatDate(item.salesReturnDate)}</TableCell>
                                            <TableCell>{item.documentNo}</TableCell>
                                            <TableCell>{item.customerName}</TableCell>
                                            <TableCell>{item.invoiceNo}</TableCell>
                                            <TableCell>{getPaymentMethods(item.paymentType)}</TableCell>
                                            <TableCell>{formatCurrency(item.returnAmount)}</TableCell>
                                            <TableCell align="right">
                                                {print ? (
                                                    <Tooltip title="Print (Default)" placement="top">
                                                        <IconButton
                                                            aria-label="print default"
                                                            size="small"
                                                            onClick={() => openSalesReturnPrintPopup(item)}
                                                        >
                                                            <LocalPrintshopIcon color="action" fontSize="medium" />
                                                        </IconButton>
                                                    </Tooltip>
                                                ) : (
                                                    ""
                                                )}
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
