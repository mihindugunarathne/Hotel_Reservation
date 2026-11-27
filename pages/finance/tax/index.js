import React, { useEffect, useRef, useState } from "react";
import usePaginationHandlers from "@/components/hooks/usePaginationHandlers";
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
import { Pagination, Typography, FormControl, InputLabel, MenuItem, Select } from "@mui/material";
import { ToastContainer } from "react-toastify";
import BASE_URL from "Base/api";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import useApi from "@/components/utils/useApi";
import AddTax from "./create";
import EditTax from "./edit";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import { appendSortQuery, nextSortState } from "@/components/utils/listSort";

export default function Tax() {
  const cId = sessionStorage.getItem("category")
  const { navigate, create, update, remove, print } = IsPermissionEnabled(cId);
  const [taxList, setTaxList] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [chartOfAccounts, setChartOfAccounts] = useState([]);
  const controller = "Tax/DeleteTax";
  const [chartOfAccInfo, setChartOfAccInfo] = useState({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [sort, setSort] = useState({ sortBy: "", sortDirection: "asc" });
  const sortRef = useRef(sort);
  const tableContainerRef = useRef(null);
  useEffect(() => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [page, pageSize]);
  sortRef.current = sort;

  const { data: accountList } = useApi("/ChartOfAccount/GetAll");

  useEffect(() => {
    if (accountList) {
      const accMap = accountList.reduce((acc, account) => {
        acc[account.id] = account;
        return acc;
      }, {});
      setChartOfAccInfo(accMap);
      setChartOfAccounts(accountList);
    }
  }, [accountList]);







  const fetchTaxList = async (page = 1, search = "", size = pageSize) => {
    try {
      const token = localStorage.getItem("token");
      const skip = (page - 1) * size;
      let query = `${BASE_URL}/Tax/GetAllTax?SkipCount=${skip}&MaxResultCount=${size}&Search=${search || "null"}`;
      query = appendSortQuery(query, sortRef.current);

      const response = await fetch(query, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) throw new Error("Failed to fetch items");

      const data = await response.json();
      setTaxList(data.result.items);
      setTotalCount(data.result.totalCount || 0);
    } catch (error) {
      console.error("Error:", error);
    }
  };
  const {
    handleSearchChange,
    handlePageChange,
    handlePageSizeChange,
    handleChangePage,
    handleChangeRowsPerPage,
  } = usePaginationHandlers({
    page,
    pageSize: pageSize,
    totalCount,
    search: searchTerm,
    setPage,
    setPageSize: setPageSize,
    onSearchValueChange: setSearchTerm,
    onFetch: fetchTaxList,
  });

  const handleSortChange = (sortKey) => {
    const nextSort = nextSortState(sortRef.current, sortKey);
    sortRef.current = nextSort;
    setSort(nextSort);
    setPage(1);
    fetchTaxList(1, searchTerm, pageSize);
  };

  const sortProps = { sortBy: sort.sortBy, sortDirection: sort.sortDirection, onSort: handleSortChange };


  useEffect(() => {
    fetchTaxList();
  }, []);

  if (!navigate) {
    return <AccessDenied />;
  }

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Tax</h1>
        <ul>
          <li>
            <Link href="/finance/tax/">Tax</Link>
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
        <Grid item xs={12} lg={8} mb={1} display="flex" justifyContent="end" order={{ xs: 1, lg: 2 }}>
          {create ? <AddTax fetchItems={fetchTaxList} chartOfAccounts={chartOfAccounts} /> : ""}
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
                  <SortableTableCell label="Code" sortKey="code" {...sortProps} />
                  <SortableTableCell label="Description" sortKey="description" {...sortProps} />
                  <SortableTableCell label="Percentage (%)" sortKey="percentage" {...sortProps} />
                  <SortableTableCell label="Chart of Account" sortKey="chartOfAccount" {...sortProps} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {taxList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <Typography color="error">No Tax Available</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  taxList.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>{item.code}</TableCell>
                      <TableCell>{item.description}</TableCell>
                      <TableCell>{item.percentage}</TableCell>
                      <TableCell>{chartOfAccInfo[item.chartOfAccount]?.code || "-"} - {chartOfAccInfo[item.chartOfAccount]?.description || "-"}</TableCell>                      
                      <TableCell align="right">
                        {update ? <EditTax item={item} fetchItems={fetchTaxList} chartOfAccounts={chartOfAccounts} /> : ""}
                        {remove ? <DeleteConfirmationById id={item.id} controller={controller} fetchItems={fetchTaxList} /> : ""}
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
