import React, { useEffect, useRef, useState } from "react";
import Grid from "@mui/material/Grid";
import {
  Button,
  Chip,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tab,
  Tabs,
  Tooltip,
  Typography,
  Box,
  Pagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import PrintIcon from "@mui/icons-material/Print";
import Link from "next/link";
import styles from "@/styles/PageTitle.module.css";
import { toast, ToastContainer } from "react-toastify";
import { useRouter } from "next/router";
import { formatDate } from "@/components/utils/formatHelper";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import BASE_URL from "Base/api";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import { appendSortQuery, nextSortState } from "@/components/utils/listSort";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";

const StockCycleCount = () => {
  const cId = sessionStorage.getItem("category");
  const { navigate, create } = IsPermissionEnabled(cId);
  const router = useRouter();
  const [statusLabels, setStatusLabels] = useState({});
  const [statusTabs, setStatusTabs] = useState([]);
  const [tabValue, setTabValue] = useState(0);
  const [cycleCountList, setCycleCountList] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState({ sortBy: "", sortDirection: "asc" });
  const sortRef = useRef(sort);
  sortRef.current = sort;

  const getStatusColor = (status) => {
    const colorMap = { 0: "default", 1: "success", 2: "info", 3: "warning" };
    return colorMap[status] ?? "default";
  };

  const navigateToCreate = () => {
    router.push({
      pathname: "/inventory/stock-cycle-count/create",
    });
  };

  const fetchCycleCountList = async (pageNum = 1, term = search, size = pageSize, statusVal = null, sortState = sortRef.current) => {
    if (typeof window === "undefined") return;
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const skip = (pageNum - 1) * size;
      const searchParam = term ? encodeURIComponent(term) : "null";
      let url = appendSortQuery(
        `${BASE_URL}/StockCycleCount/GetAllStockCycleCount?SkipCount=${skip}&MaxResultCount=${size}&Search=${searchParam}`,
        sortState
      );
      if (statusVal != null) {
        url += `&status=${statusVal}`;
      }
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        setCycleCountList([]);
        setTotalCount(0);
        return;
      }
      const data = await response.json();
      const result = data?.result;
      if (result?.items) {
        setCycleCountList(result.items);
        setTotalCount(result.totalCount ?? result.items.length);
      } else if (result?.result?.items) {
        setCycleCountList(result.result.items);
        setTotalCount(result.result.totalCount ?? result.result.items.length);
      } else {
        setCycleCountList([]);
        setTotalCount(0);
      }
    } catch (err) {
      console.error(err);
      setCycleCountList([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  const pageBeforeSearchRef = useRef(1);
  const tableContainerRef = useRef(null);
  useEffect(() => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [page, pageSize]);

  const handleSearchChange = (event) => {
    const value = event.target.value;
    const wasEmpty = !search.trim();
    const isEmpty = !value.trim();

    if (wasEmpty && !isEmpty) {
      pageBeforeSearchRef.current = page;
    }

    let targetPage = page;
    if (!isEmpty) {
      targetPage = 1;
    } else if (!wasEmpty) {
      targetPage = pageBeforeSearchRef.current;
    }

    setSearch(value);
    setPage(targetPage);
    const statusVal = statusTabs[tabValue]?.value ?? null;
    fetchCycleCountList(targetPage, value, pageSize, statusVal);
  };

  const handlePageChange = (event, value) => {
    setPage(value);
    const statusVal = statusTabs[tabValue]?.value ?? null;
    fetchCycleCountList(value, search, pageSize, statusVal);
  };

  const handlePageSizeChange = (event) => {
    const size = Number(event.target.value);
    const maxPage = Math.max(1, Math.ceil(totalCount / size));
    const newPage = Math.min(page, maxPage);
    setPageSize(size);
    setPage(newPage);
    const statusVal = statusTabs[tabValue]?.value ?? null;
    fetchCycleCountList(newPage, search, size, statusVal);
  };

  const handleSortChange = (sortKey) => {
    const nextSort = nextSortState(sortRef.current, sortKey);
    sortRef.current = nextSort;
    setSort(nextSort);
    setPage(1);
    const statusVal = statusTabs[tabValue]?.value ?? null;
    fetchCycleCountList(1, search, pageSize, statusVal, nextSort);
  };

  const openPrintPopup = (item) => {
    const query = new URLSearchParams({
      id: String(item.id ?? ""),
      documentNumber: item.documentNo ?? "",
    });
    window.open(
      `/inventory/stock-cycle-count/print?${query.toString()}`,
      `scc-print-${item.id}`,
      "popup=yes,width=1200,height=900,scrollbars=yes,resizable=yes"
    );
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
    setPage(1);
    const statusVal = statusTabs[newValue]?.value ?? null;
    fetchCycleCountList(1, search, pageSize, statusVal);
  };

  useEffect(() => {
    const fetchStatusOptions = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(`${BASE_URL}/EnumLookup/ActivityStatuses`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) return;
        const data = await response.json();
        if (data?.result && typeof data.result === "object") {
          setStatusLabels(data.result);
          const tabs = Object.entries(data.result).map(([value, label]) => ({
            value: Number(value),
            label,
          }));
          setStatusTabs(tabs);
        }
      } catch (err) {
        console.error("Failed to load status options:", err);
      }
    };
    fetchStatusOptions();
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && statusTabs.length > 0) {
      const statusVal = statusTabs[tabValue]?.value ?? null;
      fetchCycleCountList(page, search, pageSize, statusVal);
    }
  }, [statusTabs.length]);

  if (!navigate) {
    return <AccessDenied />;
  }

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Stock Cycle Count</h1>
        <ul>
          <li>
            <Link href="/inventory/stock-cycle-count">Stock Cycle Count</Link>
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
              placeholder="Search here.."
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
          justifyContent="end"
          order={{ xs: 1, lg: 2 }}
        >
          {create ? (
            <Button variant="outlined" onClick={() => navigateToCreate()}>
              + Add New
            </Button>
          ) : (
            ""
          )}
        </Grid>

        <Grid item xs={12} order={{ xs: 3, lg: 3 }}>
          <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 2 }}>
            <Tabs value={tabValue} onChange={handleTabChange}>
              {statusTabs.map((tab, idx) => (
                <Tab key={idx} label={tab.label} />
              ))}
            </Tabs>
          </Box>
          <Paper>
          <TableContainer
            ref={tableContainerRef}
            sx={{ maxHeight: 560, overflow: "auto" }}
          >
            <Table stickyHeader aria-label="simple table" className="dark-table">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <SortableTableCell label="Document No" sortKey="documentNo" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Start Date" sortKey="startDate" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="End Date" sortKey="endDate" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Status" sortKey="status" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <SortableTableCell label="Remark" sortKey="remark" sortBy={sort.sortBy} sortDirection={sort.sortDirection} onSort={handleSortChange} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading && cycleCountList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      <Typography color="textSecondary">
                        Loading...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : cycleCountList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      <Typography color="error">
                        No Stock Cycle Count Available
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  cycleCountList.map((item, index) => (
                    <TableRow key={item.id}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell>{item.documentNo || "-"}</TableCell>
                      <TableCell>
                        {item.startDate
                          ? formatDate(item.startDate)
                          : formatDate(item.createdOn)}
                      </TableCell>
                      <TableCell>
                        {item.endDate ? formatDate(item.endDate) : "-"}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={statusLabels[item.status] ?? item.status ?? "-"}
                          size="small"
                          color={getStatusColor(item.status)}
                        />
                      </TableCell>
                      <TableCell>{item.remark || "-"}</TableCell>
                      <TableCell align="right">
                        {(statusLabels[item.status] ?? "").toLowerCase() === "completed" ? (
                          <Tooltip title="Print">
                            <IconButton
                              size="small"
                              onClick={() => openPrintPopup(item)}
                              aria-label="print"
                            >
                              <PrintIcon fontSize="inherit" />
                            </IconButton>
                          </Tooltip>
                        ) : (
                          <Tooltip title="Edit">
                            <IconButton
                              size="small"
                              onClick={() =>
                                router.push(
                                  `/inventory/stock-cycle-count/edit?id=${item.id}`
                                )
                              }
                              aria-label="edit"
                            >
                              <EditIcon fontSize="inherit" />
                            </IconButton>
                          </Tooltip>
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
                count={Math.ceil((totalCount || 0) / pageSize)}
                page={page}
                onChange={handlePageChange}
                color="primary"
                shape="rounded"
              />
              <FormControl size="small" sx={{ mr: 2, width: "100px" }}>
                <InputLabel>Page Size</InputLabel>
                <Select
                  value={pageSize}
                  label="Page Size"
                  onChange={handlePageSizeChange}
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
};

export default StockCycleCount;
