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
import { Pagination, Typography, FormControl, InputLabel, MenuItem, Select } from "@mui/material";
import { ToastContainer } from "react-toastify";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import AddSalesPerson from "./create";
import IsAppSettingEnabled from "@/components/utils/IsAppSettingEnabled";
import EditSalesPerson from "./edit";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import SortableTableCell from "@/components/UIElements/Table/SortableTableCell";
import useApi from "@/components/utils/useApi";

export default function SalesPerson() { 
  const cId = sessionStorage.getItem("category")
  const { navigate, create, update, remove, print } = IsPermissionEnabled(cId);
  const { data: supplierList } = useApi("/Supplier/GetAllSupplier");
  const [suppliers, setSuppliers] = useState([]);
  const { data: isSupplierSalesRef } = IsAppSettingEnabled("IsSupplierSalesRef");
  const [supplierInfo, setSupplierInfo] = useState({});

  const {
    data: salesPersonList, 
    totalCount,
    page,
    pageSize,
    search,
    setPage,
    setPageSize,
    setSearch,
    fetchData: fetchSalesPersonList,
      handleSearchChange,
    handlePageChange,
    handlePageSizeChange,
    handleChangePage,
    handleChangeRowsPerPage,
    sortBy,
    sortDirection,
    handleSortChange,
  } = usePaginatedFetch("SalesPerson/GetAll");
  const sortProps = { sortBy, sortDirection, onSort: handleSortChange };
  const tableContainerRef = useRef(null);
  useEffect(() => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [page, pageSize]);  useEffect(() => {
    fetchSalesPersonList(page, search, pageSize);
  }, []); 


  const controller = "SalesPerson/DeleteSalesPerson";







  useEffect(() => {
    if (supplierList) {
      setSuppliers(supplierList);

      const supplierMap = supplierList.reduce((acc, supplier) => {
        acc[supplier.id] = supplier;
        return acc;
      }, {});
      setSupplierInfo(supplierMap);
    }
  }, [supplierList]);

  if (!navigate) {
    return <AccessDenied />;
  }

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Sales Person</h1>
        <ul>
          <li>
            <Link href="/master/sales-person/">Sales Person</Link>
          </li>
        </ul>
      </div>
      <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 1, md: 1, lg: 1, xl: 2 }}>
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
        <Grid item xs={12} lg={8} mb={1} display="flex" justifyContent="end" order={{ xs: 1, lg: 2 }}>
          {create ? <AddSalesPerson fetchItems={fetchSalesPersonList} isSupplierSalesRef={isSupplierSalesRef} suppliers={suppliers} /> : ""} {/* <-- Pass renamed function */}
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
                  <SortableTableCell label="Name" sortKey="name" {...sortProps} />
                  <SortableTableCell label="Mobile Number" sortKey="mobileNumber" {...sortProps} />
                  {isSupplierSalesRef && (<TableCell> Supplier</TableCell>)}
                  <SortableTableCell label="Remark" sortKey="remark" {...sortProps} />
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {salesPersonList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <Typography color="error">No Sales Person Available</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  salesPersonList.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        {item?.code}
                      </TableCell>
                      <TableCell>  {item?.name}</TableCell>
                      <TableCell>  {item?.mobileNumber}</TableCell>
                      {isSupplierSalesRef && (<TableCell>  {supplierInfo[item.supplier]?.name || "-"}</TableCell>)}
                      <TableCell>  {item?.remark}</TableCell>
                      <TableCell align="right">
                        {update ? <EditSalesPerson fetchItems={fetchSalesPersonList} item={item} isSupplierSalesRef={isSupplierSalesRef} suppliers={suppliers} /> : ""} {/* <-- Pass renamed function */}
                        {remove ? <DeleteConfirmationById id={item.id} controller={controller} fetchItems={fetchSalesPersonList} /> : ""} {/* <-- Pass renamed function */}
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
