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
import AddComposition from "@/components/UIElements/Modal/AddComposition";
import BASE_URL from "Base/api";
import { ToastContainer } from "react-toastify";
import { Typography } from "@mui/material";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import EditComposition from "@/components/UIElements/Modal/EditComposition";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import { formatDate } from "@/components/utils/formatHelper";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import { InputLabel, MenuItem, Select } from "@mui/material";
import { FormControl, Pagination } from "@mui/material";
import { Search, StyledInputBase } from "@/styles/main/search-styles";

export default function Composition() {
  const cId = sessionStorage.getItem("category");
  const { navigate, create, update, remove, print } = IsPermissionEnabled(cId);
  const [compositionList, setCompositionList] = useState([]);
  const controller = "Composition/DeleteComposition";

  const {
    data: Composition,
    totalCount,
    page,
    pageSize,
    search,
    setPage,
    setPageSize,
    setSearch,
    fetchData: fetchCompositionList,
      handleSearchChange,
    handlePageChange,
    handlePageSizeChange,
    handleChangePage,
    handleChangeRowsPerPage,
    sortBy,
    sortDirection,
    handleSortChange,
  } = usePaginatedFetch("Composition/GetAllCompositionPage");
  const sortProps = { sortBy, sortDirection, onSort: handleSortChange };
  const tableContainerRef = useRef(null);
  useEffect(() => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [page, pageSize]);  // const fetchCompositionList = async () => {
  //   try {
  //     const response = await fetch(
  //       `${BASE_URL}/Composition/GetAllComposition`,
  //       {
  //         method: "GET",
  //         headers: {
  //           Authorization: `Bearer ${localStorage.getItem("token")}`,
  //           "Content-Type": "application/json",
  //         },
  //       }
  //     );

  //     if (!response.ok) {
  //       throw new Error("Failed to fetch Composition List");
  //     }

  //     const data = await response.json();
  //     setCompositionList(data.result);
  //   } catch (error) {
  //     console.error("Error fetching Composition List:", error);
  //   }
  // };







  useEffect(() => {
    fetchCompositionList();
  }, []);

  if (!navigate) {
    return <AccessDenied />;
  }

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Composition</h1>
        <ul>
          <li>
            <Link href="/">Dashboard</Link>
          </li>
          <li>Composition</li>
        </ul>
      </div>
      <Grid
        container
        rowSpacing={1}
        columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}
      >
        <Grid item xs={12}>
          <Grid
            container
            alignItems="center"
            justifyContent="space-between"
            sx={{ mb: 2 }}
          >
          <Grid item xs={12} md={6} lg={5} order={{ xs: 2, lg: 1 }}>
            <Search className="search-form" style={{ width: "100%" }}>
              <StyledInputBase
                placeholder="Search here.."
                inputProps={{ "aria-label": "search" }}
                value={search}
                onChange={handleSearchChange}
              />
            </Search>
          </Grid>
          <Grid item sx={{ mt: { xs: 2, md: 0 } }} order={{ xs: 1, lg: 2 }}>
          {create ? <AddComposition fetchItems={fetchCompositionList} /> : ""}
        </Grid>
        </Grid>
        
          <Paper>
          <TableContainer
            ref={tableContainerRef}
            sx={{ maxHeight: 560, overflow: "auto" }}
          >
            <Table stickyHeader aria-label="simple table" className="dark-table">
              <TableHead>
                <TableRow>
                  <SortableTableCell label="Composition Name" sortKey="name" {...sortProps} />
                  <SortableTableCell label="Created On" sortKey="createdOn" {...sortProps} />
                  <SortableTableCell label="Status" sortKey="isActive" align="right" {...sortProps} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {Composition.length === 0 ? (
                  <TableRow
                    sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
                  >
                    <TableCell colSpan={3} component="th" scope="row">
                      <Typography color="error">
                        No Compositions Available
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  Composition.map((Composition, index) => (
                    <TableRow
                      key={index}
                      sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
                    >
                      <TableCell component="th" scope="row">
                        {Composition.name}
                      </TableCell>
                      <TableCell component="th" scope="row">
                        {formatDate(Composition.createdOn)}
                      </TableCell>
                      <TableCell align="right">
                        {Composition.isActive == true ? (
                          <span className="successBadge">Active</span>
                        ) : (
                          <span className="dangerBadge">Inactive</span>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        {update ? (
                          <EditComposition
                            fetchItems={fetchCompositionList}
                            item={Composition}
                          />
                        ) : (
                          ""
                        )}
                        {remove ? (
                          <DeleteConfirmationById
                            id={Composition.id}
                            controller={controller}
                            fetchItems={fetchCompositionList}
                          />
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
                count={Math.max(
                  1,
                  Math.ceil((totalCount || 0) / (pageSize || 10))
                )}
                page={page || 1}
                onChange={handlePageChange}
                color="primary"
                shape="rounded"
              />
              <FormControl size="small" sx={{ mr: 2, width: "120px" }}>
                <InputLabel>Page Size</InputLabel>
                <Select
                  value={pageSize || 10}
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
}
