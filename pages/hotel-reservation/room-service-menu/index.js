import React, { useCallback, useEffect, useState } from "react";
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
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  Switch,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from "@mui/material";
import { ToastContainer, toast } from "react-toastify";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import { formatDate } from "@/components/utils/formatHelper";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import { CATEGORY } from "@/utils/hotel-reservation/constants";
import BASE_URL from "Base/api";
import AddMenuCategory from "./CategoryCreate";
import EditMenuCategory from "./CategoryEdit";
import AddMenuItem from "./ItemCreate";
import EditMenuItem from "./ItemEdit";

function formatPrice(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return "—";
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function HotelReservationRoomServiceMenu() {
  const { navigate, create, update, remove } = IsPermissionEnabled(CATEGORY.roomServiceMenu);
  const [tab, setTab] = useState(0);
  const [properties, setProperties] = useState([]);
  const [categories, setCategories] = useState([]);
  const [propertyFilter, setPropertyFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("");

  const categoryFetch = usePaginatedFetch(
    "HotelReservationRoomServiceMenu/GetAllCategoryPaged",
    "",
    10,
    false,
    false
  );

  const itemFetch = usePaginatedFetch(
    "HotelReservationRoomServiceMenu/GetAllItemPaged",
    "",
    10,
    false,
    false
  );

  const loadLookups = useCallback(() => {
    if (!navigate) return;
    const token = localStorage.getItem("token");
    const hdr = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${BASE_URL}/HotelReservationProperty/GetActiveProperties`, { headers: hdr }).then((r) => r.json()),
      fetch(`${BASE_URL}/HotelReservationRoomServiceMenu/GetActiveCategories`, { headers: hdr }).then((r) => r.json()),
    ]).then(([p, c]) => {
      setProperties(p.result || p.Result || []);
      setCategories(c.result || c.Result || []);
    });
  }, [navigate]);

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (tab !== 1) return;
    const extra = {};
    if (propertyFilter) extra.propertyId = propertyFilter;
    if (categoryFilter) extra.categoryId = categoryFilter;
    if (availabilityFilter === "yes") extra.isAvailable = "true";
    if (availabilityFilter === "no") extra.isAvailable = "false";
    itemFetch.setExtraQuery(extra);
    itemFetch.fetchData(1, itemFetch.search, itemFetch.pageSize, false, "", extra);
    itemFetch.setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyFilter, categoryFilter, availabilityFilter, tab]);

  const toggleAvailability = async (row) => {
    if (!update) return;
    const token = localStorage.getItem("token");
    const next = !row.isAvailable;
    try {
      const res = await fetch(`${BASE_URL}/HotelReservationRoomServiceMenu/SetItemAvailability`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ Id: row.id, IsAvailable: next }),
      });
      const d = await res.json();
      if (d.statusCode === 200 || d.statusCode === "SUCCESS") {
        toast.success(next ? "Marked available" : "Marked unavailable");
        const extra = {};
        if (propertyFilter) extra.propertyId = propertyFilter;
        if (categoryFilter) extra.categoryId = categoryFilter;
        if (availabilityFilter === "yes") extra.isAvailable = "true";
        if (availabilityFilter === "no") extra.isAvailable = "false";
        itemFetch.fetchData(itemFetch.page, itemFetch.search, itemFetch.pageSize, false, "", extra);
      } else toast.error(d.message || "Update failed");
    } catch {
      toast.error("Update failed");
    }
  };

  if (!navigate) return <AccessDenied />;

  const catPageCount = Math.max(1, Math.ceil((categoryFetch.totalCount || 0) / categoryFetch.pageSize));
  const itemPageCount = Math.max(1, Math.ceil((itemFetch.totalCount || 0) / itemFetch.pageSize));

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Room Service Menu</h1>
        <ul>
          <li><Link href="/hotel-reservation/dashboard/">Hotel Reservation</Link></li>
          <li>Room Service Menu</li>
        </ul>
      </div>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Configure à-la-carte room service categories and property menu items. This is separate from booking meal plans.
        Guest ordering and billing are not enabled in this step.
      </Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Categories" />
        <Tab label="Menu items" />
      </Tabs>

      {tab === 0 ? (
        <Grid container spacing={1}>
          <Grid item xs={12} lg={4}>
            <Search className="search-form">
              <StyledInputBase
                placeholder="Search categories…"
                value={categoryFetch.search}
                onChange={(e) => {
                  categoryFetch.setSearch(e.target.value);
                  categoryFetch.fetchData(1, e.target.value, categoryFetch.pageSize);
                  categoryFetch.setPage(1);
                }}
              />
            </Search>
          </Grid>
          <Grid item xs={12} lg={8} display="flex" justifyContent="end">
            {create ? <AddMenuCategory fetchItems={() => categoryFetch.fetchData()} /> : null}
          </Grid>
          <Grid item xs={12}>
            <TableContainer component={Paper}>
              <Table className="dark-table">
                <TableHead>
                  <TableRow>
                    <TableCell>#</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Order</TableCell>
                    <TableCell>Active</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell align="right">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!categoryFetch.data?.length ? (
                    <TableRow><TableCell colSpan={6}><Typography color="error">No records</Typography></TableCell></TableRow>
                  ) : (
                    categoryFetch.data.map((item, i) => (
                      <TableRow key={item.id}>
                        <TableCell>{(categoryFetch.page - 1) * categoryFetch.pageSize + i + 1}</TableCell>
                        <TableCell>{item.name}</TableCell>
                        <TableCell>{item.displayOrder}</TableCell>
                        <TableCell>{item.isActive ? "Active" : "Inactive"}</TableCell>
                        <TableCell>{formatDate(item.createdOn)}</TableCell>
                        <TableCell align="right">
                          {update ? <EditMenuCategory item={item} fetchItems={categoryFetch.fetchData} /> : null}
                          {remove ? (
                            <DeleteConfirmationById
                              id={item.id}
                              controller="HotelReservationRoomServiceMenu/DeleteCategory"
                              fetchItems={categoryFetch.fetchData}
                            />
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <Pagination
              count={catPageCount}
              page={categoryFetch.page}
              onChange={(_, p) => {
                categoryFetch.setPage(p);
                categoryFetch.fetchData(p, categoryFetch.search, categoryFetch.pageSize);
              }}
              sx={{ mt: 2, display: "flex", justifyContent: "center" }}
            />
          </Grid>
        </Grid>
      ) : (
        <Grid container spacing={1}>
          <Grid item xs={12} lg={3}>
            <Search className="search-form">
              <StyledInputBase
                placeholder="Search items…"
                value={itemFetch.search}
                onChange={(e) => {
                  itemFetch.setSearch(e.target.value);
                  const extra = {};
                  if (propertyFilter) extra.propertyId = propertyFilter;
                  if (categoryFilter) extra.categoryId = categoryFilter;
                  if (availabilityFilter === "yes") extra.isAvailable = "true";
                  if (availabilityFilter === "no") extra.isAvailable = "false";
                  itemFetch.fetchData(1, e.target.value, itemFetch.pageSize, false, "", extra);
                  itemFetch.setPage(1);
                }}
              />
            </Search>
          </Grid>
          <Grid item xs={12} lg={9} display="flex" flexWrap="wrap" gap={1} justifyContent="flex-end" alignItems="center">
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel>Property</InputLabel>
              <Select value={propertyFilter} label="Property" onChange={(e) => setPropertyFilter(e.target.value)}>
                <MenuItem value="">All</MenuItem>
                {properties.map((p) => <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel>Category</InputLabel>
              <Select value={categoryFilter} label="Category" onChange={(e) => setCategoryFilter(e.target.value)}>
                <MenuItem value="">All</MenuItem>
                {categories.map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.name}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>Availability</InputLabel>
              <Select value={availabilityFilter} label="Availability" onChange={(e) => setAvailabilityFilter(e.target.value)}>
                <MenuItem value="">All</MenuItem>
                <MenuItem value="yes">Available</MenuItem>
                <MenuItem value="no">Unavailable</MenuItem>
              </Select>
            </FormControl>
            {create ? (
              <AddMenuItem
                fetchItems={() => {
                  loadLookups();
                  itemFetch.fetchData();
                }}
                properties={properties}
                categories={categories.length ? categories : categoryFetch.data || []}
              />
            ) : null}
          </Grid>
          <Grid item xs={12}>
            <TableContainer component={Paper}>
              <Table className="dark-table" size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>#</TableCell>
                    <TableCell>Property</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell>Item</TableCell>
                    <TableCell>Price</TableCell>
                    <TableCell>Order</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>
                      <Tooltip title="Quick toggle: temporarily unavailable vs available">
                        <span>Available</span>
                      </Tooltip>
                    </TableCell>
                    <TableCell align="right">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!itemFetch.data?.length ? (
                    <TableRow><TableCell colSpan={9}><Typography color="error">No records</Typography></TableCell></TableRow>
                  ) : (
                    itemFetch.data.map((item, i) => (
                      <TableRow key={item.id} sx={{ opacity: item.isActive ? 1 : 0.65 }}>
                        <TableCell>{(itemFetch.page - 1) * itemFetch.pageSize + i + 1}</TableCell>
                        <TableCell>{item.propertyName}</TableCell>
                        <TableCell>{item.categoryName}</TableCell>
                        <TableCell>
                          {item.name}
                          {item.imageUrl ? <Chip size="small" label="Image" sx={{ ml: 0.5 }} /> : null}
                        </TableCell>
                        <TableCell>{formatPrice(item.sellingPrice)}</TableCell>
                        <TableCell>{item.displayOrder}</TableCell>
                        <TableCell>
                          {!item.isActive ? (
                            <Chip size="small" label="Inactive" color="default" />
                          ) : item.isAvailable ? (
                            <Chip size="small" label="On menu" color="success" variant="outlined" />
                          ) : (
                            <Chip size="small" label="Unavailable" color="warning" />
                          )}
                        </TableCell>
                        <TableCell>
                          {update && item.isActive ? (
                            <Switch
                              size="small"
                              checked={item.isAvailable}
                              onChange={() => toggleAvailability(item)}
                              inputProps={{ "aria-label": "Toggle availability" }}
                            />
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell align="right">
                          {update ? (
                            <EditMenuItem
                              item={item}
                              fetchItems={itemFetch.fetchData}
                              properties={properties}
                              categories={categories.length ? categories : []}
                            />
                          ) : null}
                          {remove ? (
                            <DeleteConfirmationById
                              id={item.id}
                              controller="HotelReservationRoomServiceMenu/DeleteItem"
                              fetchItems={itemFetch.fetchData}
                            />
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <Pagination
              count={itemPageCount}
              page={itemFetch.page}
              onChange={(_, p) => {
                const extra = {};
                if (propertyFilter) extra.propertyId = propertyFilter;
                if (categoryFilter) extra.categoryId = categoryFilter;
                if (availabilityFilter === "yes") extra.isAvailable = "true";
                if (availabilityFilter === "no") extra.isAvailable = "false";
                itemFetch.setPage(p);
                itemFetch.fetchData(p, itemFetch.search, itemFetch.pageSize, false, "", extra);
              }}
              sx={{ mt: 2, display: "flex", justifyContent: "center" }}
            />
          </Grid>
        </Grid>
      )}
    </>
  );
}