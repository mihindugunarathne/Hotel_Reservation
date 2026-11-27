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
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Pagination,
    Typography,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    Tooltip,
    IconButton,
    Box,
} from "@mui/material";
import LocalPrintshopIcon from "@mui/icons-material/LocalPrintshop";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { ToastContainer } from "react-toastify";
import BASE_URL from "Base/api";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import { formatCurrency, formatDate } from "@/components/utils/formatHelper";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import usePaginationHandlers from "@/components/hooks/usePaginationHandlers";
import DateRangeFilter, { appendDateRangeParams } from "@/components/utils/DateRangeFilter";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import { appendSortQuery, nextSortState } from "@/components/utils/listSort";

export default function Dispatch() {
    const cId = sessionStorage.getItem("category");
    const { navigate, create, print } = IsPermissionEnabled(cId);
    const [dispatchList, setDispatchList] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalCount, setTotalCount] = useState(0);
    const [viewGroup, setViewGroup] = useState(null);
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

    const fetchDispachList = async (page = 1, search = "", size = pageSize, from = fromDate, to = toDate, sortState = sortRef.current) => {
        try {
            const token = localStorage.getItem("token");
            const skip = (page - 1) * size;
            const query = appendSortQuery(
                appendDateRangeParams(
                `${BASE_URL}/StockBalance/GetAllStockDispatchGrouped?SkipCount=${skip}&MaxResultCount=${size}&Search=${search || "null"}`,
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
            setDispatchList(data.result.items || []);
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
        onFetch: (targetPage, value, size) => fetchDispachList(targetPage, value, size, fromDate, toDate, sortRef.current),
    });

    const handleSortChange = (sortKey) => {
        const nextSort = nextSortState(sortRef.current, sortKey);
        sortRef.current = nextSort;
        setSort(nextSort);
        setPage(1);
        fetchDispachList(1, searchTerm, pageSize, fromDate, toDate, nextSort);
    };

    useEffect(() => {
        fetchDispachList();
    }, []);

    const handleDateRangeChange = (from, to) => {
        setFromDate(from);
        setToDate(to);
        setPage(1);
        fetchDispachList(1, searchTerm, pageSize, from, to);
    };

    const openStockDispatchPrintPopup = (group) => {
        const firstLine = group?.lines?.[0];
        const query = new URLSearchParams({
            id: String(group?.firstLineId ?? firstLine?.id ?? ""),
            documentNumber: group?.documentNo ?? firstLine?.documentNo ?? "",
        });

        window.open(
            `/inventory/stock-dispatch/print?${query.toString()}`,
            `stock-dispatch-print-${group?.firstLineId ?? firstLine?.id ?? "group"}`,
            "popup=yes,width=1200,height=900,scrollbars=yes,resizable=yes"
        );
    };

    const handleOpenView = (group) => {
        setViewGroup(group);
    };

    const handleCloseView = () => {
        setViewGroup(null);
    };

    if (!navigate) {
        return <AccessDenied />;
    }

    return (
        <>
            <ToastContainer />
            <div className={styles.pageTitle}>
                <h1>Stock Dispatch</h1>
                <ul>
                    <li>
                        <Link href="/inventory/stock-dispatch/">Stock Dispatch</Link>
                    </li>
                </ul>
            </div>
            <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}>
                <Grid item xs={12} lg={4} order={{ xs: 2, lg: 1 }}>
                    <Search className="search-form">
                        <StyledInputBase
                            placeholder="Search here.."
                            inputProps={{ "aria-label": "search" }}
                            value={searchTerm}
                            onChange={handleSearchChange}
                        />
                    </Search>
                </Grid>
                <Grid item xs={12} lg={8} mb={1} display="flex" justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap" order={{ xs: 1, lg: 2 }}>
                    <DateRangeFilter fromDate={fromDate} toDate={toDate} onChange={handleDateRangeChange} />
                    {create ? (
                        <Button
                            variant="outlined"
                            component={Link}
                            href="/inventory/stock-dispatch/create"
                        >
                            New Dispatch
                        </Button>
                    ) : ""}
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
                                    <SortableTableCell label="Date" sortKey="date" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                                    <SortableTableCell label="Supplier" sortKey="supplierName" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                                    <SortableTableCell label="Warehouse Name" sortKey="warehouseName" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                                    <SortableTableCell label="Remark" sortKey="remark" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                                    <TableCell>Action</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {dispatchList.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5}>
                                            <Typography color="error">No Items Available</Typography>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    dispatchList.map((group) => (
                                        <TableRow key={group.groupKey || group.documentNo || group.firstLineId}>
                                            <TableCell>{formatDate(group.date)}</TableCell>
                                            <TableCell>{group.supplierName}</TableCell>
                                            <TableCell>{group.warehouseName || "—"}</TableCell>
                                            <TableCell>{group.remark || "—"}</TableCell>
                                            <TableCell>
                                                <Box sx={{ display: "flex", gap: 0.5 }}>
                                                    <Tooltip title="View">
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => handleOpenView(group)}
                                                        >
                                                            <VisibilityIcon color="primary" fontSize="medium" />
                                                        </IconButton>
                                                    </Tooltip>
                                                    {print ? (
                                                        <Tooltip title="Print">
                                                            <IconButton
                                                                size="small"
                                                                onClick={() => openStockDispatchPrintPopup(group)}
                                                            >
                                                                <LocalPrintshopIcon color="primary" fontSize="medium" />
                                                            </IconButton>
                                                        </Tooltip>
                                                    ) : null}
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

            <Dialog
                open={Boolean(viewGroup)}
                onClose={handleCloseView}
                maxWidth="lg"
                fullWidth
            >
                <DialogTitle>Stock Dispatch Details</DialogTitle>
                <DialogContent dividers>
                    {viewGroup ? (
                        <>
                            <Grid container spacing={2} sx={{ mb: 2 }}>
                                <Grid item xs={12} sm={6} md={3}>
                                    <Typography variant="body2" color="text.secondary">Date</Typography>
                                    <Typography>{formatDate(viewGroup.date)}</Typography>
                                </Grid>
                                <Grid item xs={12} sm={6} md={3}>
                                    <Typography variant="body2" color="text.secondary">Supplier</Typography>
                                    <Typography>{viewGroup.supplierName || "—"}</Typography>
                                </Grid>
                                <Grid item xs={12} sm={6} md={3}>
                                    <Typography variant="body2" color="text.secondary">Warehouse</Typography>
                                    <Typography>{viewGroup.warehouseName || "—"}</Typography>
                                </Grid>
                                <Grid item xs={12} sm={6} md={3}>
                                    <Typography variant="body2" color="text.secondary">Document No</Typography>
                                    <Typography>{viewGroup.documentNo || "—"}</Typography>
                                </Grid>
                                <Grid item xs={12}>
                                    <Typography variant="body2" color="text.secondary">Remark</Typography>
                                    <Typography>{viewGroup.remark || "—"}</Typography>
                                </Grid>
                            </Grid>
                            <TableContainer component={Paper} variant="outlined">
                                <Table size="small" className="dark-table">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>#</TableCell>
                                            <TableCell>Product Code</TableCell>
                                            <TableCell>Product Name</TableCell>
                                            <TableCell>Batch</TableCell>
                                            <TableCell align="right">Unit Price</TableCell>
                                            <TableCell align="right">Cost Price</TableCell>
                                            <TableCell align="right">Selling Price</TableCell>
                                            <TableCell align="right">Dispatch Qty</TableCell>
                                            <TableCell>Remark</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {(viewGroup.lines || []).map((line, index) => (
                                            <TableRow key={line.id || index}>
                                                <TableCell>{index + 1}</TableCell>
                                                <TableCell>{line.productCode}</TableCell>
                                                <TableCell>{line.productName}</TableCell>
                                                <TableCell>{line.batchNumber || "—"}</TableCell>
                                                <TableCell align="right">{formatCurrency(line.unitPrice)}</TableCell>
                                                <TableCell align="right">{formatCurrency(line.costPrice)}</TableCell>
                                                <TableCell align="right">{formatCurrency(line.sellingPrice)}</TableCell>
                                                <TableCell align="right">{line.dispatchQuantity}</TableCell>
                                                <TableCell>{line.remark || "—"}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </>
                    ) : null}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseView} color="error" variant="contained">
                        Close
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
