import React, { useEffect, useRef } from "react";
import styles from "@/styles/PageTitle.module.css";
import Link from "next/link";
import { useRouter } from "next/router";
import Button from "@mui/material/Button";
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
} from "@mui/material";
import { ToastContainer } from "react-toastify";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import AddPriceGroupDialog from "./create";
import EditPriceGroupDialog from "./edit";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";

export default function PriceGroups() {
  const router = useRouter();
  const cId = sessionStorage.getItem("category");
  const { navigate } = IsPermissionEnabled(cId);

  const controller = "PriceGroup/Delete";

  const {
    data: priceGroupList,
    totalCount,
    page,
    pageSize,
    search,
    setPage,
    fetchData: fetchPriceGroupList,
    handleSearchChange,
    handlePageChange,
    handlePageSizeChange,
    sortBy,
    sortDirection,
    handleSortChange,
  } = usePaginatedFetch("PriceGroup/GetPaged", "", 10, true, false);
  const sortProps = { sortBy, sortDirection, onSort: handleSortChange };
  const tableContainerRef = useRef(null);
  useEffect(() => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [page, pageSize]);

  if (!navigate) {
    return <AccessDenied />;
  }

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Price Groups</h1>
        <ul>
          <li>
            <Link href="/master/price-group/">Price Groups</Link>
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
          <AddPriceGroupDialog
            fetchItems={() => {
              setPage(1);
              fetchPriceGroupList(1, search, pageSize);
            }}
          />
        </Grid>
        <Grid item xs={12} order={{ xs: 3, lg: 3 }}>
          <Paper>
          <TableContainer
            ref={tableContainerRef}
            sx={{ maxHeight: 560, overflow: "auto" }}
          >
            <Table stickyHeader aria-label="price group table" className="dark-table">
              <TableHead>
                <TableRow>
                  <SortableTableCell label="Code" sortKey="code" {...sortProps} />
                  <SortableTableCell label="Name" sortKey="name" {...sortProps} />
                  <SortableTableCell label="Description" sortKey="description" {...sortProps} />
                  <SortableTableCell label="Active" sortKey="isActive" {...sortProps} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {priceGroupList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <Typography color="error">
                        No Price Groups Available
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  priceGroupList.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.code || ""}</TableCell>
                      <TableCell>{item.name || ""}</TableCell>
                      <TableCell>{item.description || ""}</TableCell>
                      <TableCell>
                        {item.isActive ? (
                          <Typography style={{ color: "#4caf50", fontWeight: "500" }}>
                            Active
                          </Typography>
                        ) : (
                          <Typography style={{ color: "#f44336", fontWeight: "500" }}>
                            Inactive
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          onClick={() =>
                            router.push(`/master/price-group/item-prices?priceGroupId=${item.id}`)
                          }
                        >
                          Prices
                        </Button>
                        <EditPriceGroupDialog
                          fetchItems={fetchPriceGroupList}
                          item={item}
                        />
                        <DeleteConfirmationById
                          id={item.id}
                          controller={controller}
                          fetchItems={fetchPriceGroupList}
                        />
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
}
