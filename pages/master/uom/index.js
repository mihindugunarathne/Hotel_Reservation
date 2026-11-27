import React, { useEffect, useRef } from "react";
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
  FormControl,
  Typography,
  InputLabel,
  MenuItem,
  Select } from "@mui/material";
import { ToastContainer } from "react-toastify";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import AddUOM from "./create";
import { formatDate } from "@/components/utils/formatHelper";
import EditUOM from "./edit";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";

export default function UnitOfMeasure() {
  const cId = sessionStorage.getItem("category")
  const { navigate, create, update, remove, print } = IsPermissionEnabled(cId);
  const controller = "UnitOfMeasure/DeleteUnitOfMeasure";

  const {
    data: uomList,
    totalCount,
    page,
    pageSize,
    search,
    setPage,
    setPageSize,
    setSearch,
    fetchData: fetchUOMList,
      handleSearchChange,
    handlePageChange,
    handlePageSizeChange,
    handleChangePage,
    handleChangeRowsPerPage,
    sortBy,
    sortDirection,
    handleSortChange,
  } = usePaginatedFetch("UnitOfMeasure/GetAllUnitOfMeasurePaged", "", 10, false, false);
  const sortProps = { sortBy, sortDirection, onSort: handleSortChange };
  const tableContainerRef = useRef(null);
  useEffect(() => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [page, pageSize]);  if (!navigate) {
    return <AccessDenied />;
  }

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Unit of Measures</h1>
        <ul>
          <li>
            <Link href="/master/uom/">Unit of Measures</Link>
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
            <AddUOM fetchItems={() => fetchUOMList()} />
          ) : (
            ""
          )}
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
                  <SortableTableCell label="Name" sortKey="name" {...sortProps} />
                  <SortableTableCell label="Description" sortKey="description" {...sortProps} />
                  <SortableTableCell label="Value" sortKey="value" {...sortProps} />
                  <SortableTableCell label="Active" sortKey="isActive" {...sortProps} />
                  <SortableTableCell label="Created On" sortKey="createdOn" {...sortProps} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!uomList || uomList.length === 0 ? (
                  <TableRow
                    sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
                  >
                    <TableCell colSpan={7} component="th" scope="row">
                      <Typography color="error">
                        No Unit of Measures Available
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  uomList.map((uom, index) => (
                    <TableRow
                      key={index}
                      sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
                    >
                      <TableCell component="th" scope="row">
                        {index + 1}
                      </TableCell>
                      <TableCell component="th" scope="row">
                        {uom.name}
                      </TableCell>
                      <TableCell component="th" scope="row">
                        {uom.description}
                      </TableCell>
                      <TableCell component="th" scope="row">
                        {uom.value}
                      </TableCell>
                      <TableCell>
                        {uom.isActive == true ? (
                          <span className="successBadge">Active</span>
                        ) : (
                          <span className="dangerBadge">Inactive</span>
                        )}
                      </TableCell>
                      <TableCell component="th" scope="row">
                        {formatDate(uom.createdOn)}
                      </TableCell>
                      <TableCell align="right">
                        {update ? <EditUOM item={uom} fetchItems={fetchUOMList} /> : ""}
                        {remove ? <DeleteConfirmationById
                          id={uom.id}
                          controller={controller}
                          fetchItems={fetchUOMList}
                        /> : ""}

                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            </TableContainer>
            <Grid container justifyContent="space-between" alignItems="center" sx={{ px: 2, py: 1.5 }}>
              <Pagination
                count={totalCount ? Math.ceil(totalCount / pageSize) : 1}
                page={page}
                onChange={handleChangePage}
                color="primary"
                shape="rounded"
              />
              <FormControl size="small" sx={{ mr: 2, width: "100px" }}>
                <InputLabel>Page Size</InputLabel>
                <Select
                  value={pageSize}
                  label="Page Size"
                  onChange={handleChangeRowsPerPage}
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
