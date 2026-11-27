import React, { useEffect, useRef, useState } from "react";
import styles from "@/styles/PageTitle.module.css";
import Link from "next/link";
import { useRouter } from "next/router";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import SaveIcon from "@mui/icons-material/Save";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import * as XLSX from "xlsx";
import BASE_URL from "Base/api";
import SearchItemByName from "@/components/utils/SearchItemByName";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`,
  "Content-Type": "application/json",
});

export default function PriceGroupItemPrices() {
  const cId = typeof window !== "undefined" ? sessionStorage.getItem("category") : null;
  const { navigate } = IsPermissionEnabled(cId);
  const router = useRouter();
  const fileInputRef = useRef(null);
  const itemSearchRef = useRef(null);

  const [groups, setGroups] = useState([]);
  const [priceGroupId, setPriceGroupId] = useState("");
  const [rows, setRows] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [filter, setFilter] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [newPrice, setNewPrice] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);

  const selectedGroup = groups.find((group) => String(group.id) === String(priceGroupId));

  const loadGroups = async () => {
    const response = await fetch(
      `${BASE_URL}/PriceGroup/GetPaged?SkipCount=0&MaxResultCount=1000&Search=null`,
      { headers: authHeaders() }
    );
    const data = await response.json();
    setGroups(data?.result?.items || []);
  };

  const loadPrices = async (groupId) => {
    if (!groupId) {
      setRows([]);
      setDrafts({});
      return;
    }
    const response = await fetch(
      `${BASE_URL}/PriceGroup/GetItemPrices?priceGroupId=${groupId}`,
      { headers: authHeaders() }
    );
    const data = await response.json();
    if (data.statusCode != 200) {
      toast.error(data.message || "Failed to load item prices.");
      setRows([]);
      setDrafts({});
      return;
    }
    const list = data.result || [];
    setRows(list);
    setDrafts(
      list.reduce((acc, row) => {
        acc[row.id] = row.sellingPrice != null ? String(row.sellingPrice) : "";
        return acc;
      }, {})
    );
  };

  useEffect(() => {
    loadGroups().catch(() => toast.error("Failed to load price groups."));
  }, []);

  useEffect(() => {
    if (!router.isReady) return;
    const queryId = router.query.priceGroupId;
    if (queryId) setPriceGroupId(String(queryId));
  }, [router.isReady, router.query.priceGroupId]);

  useEffect(() => {
    if (!priceGroupId) return;
    loadPrices(priceGroupId).catch(() => toast.error("Failed to load item prices."));
  }, [priceGroupId]);

  const handleGroupChange = (event) => {
    const nextId = event.target.value;
    setPriceGroupId(nextId);
    setSelectedItem(null);
    setNewPrice("");
    setFilter("");
    itemSearchRef.current?.clear();
    router.replace(
      { pathname: "/master/price-group/item-prices", query: nextId ? { priceGroupId: nextId } : {} },
      undefined,
      { shallow: true }
    );
  };

  const savePrice = async (itemId, sellingPrice, rowId) => {
    const price = Number(sellingPrice);
    if (!(price > 0)) {
      toast.error("Selling price must be greater than 0.");
      return false;
    }
    setSavingId(rowId || itemId);
    try {
      const response = await fetch(`${BASE_URL}/PriceGroup/SaveItemPrice`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          ItemId: itemId,
          PriceGroupId: Number(priceGroupId),
          SellingPrice: price,
        }),
      });
      const data = await response.json();
      if (data.statusCode != 200) {
        toast.error(data.message || "Failed to save item price.");
        return false;
      }
      toast.success(data.message || "Item price saved.");
      await loadPrices(priceGroupId);
      return true;
    } catch (error) {
      toast.error(error.message || "Failed to save item price.");
      return false;
    } finally {
      setSavingId(null);
    }
  };

  const handleAddPrice = async () => {
    if (!priceGroupId) {
      toast.error("Select a price group first.");
      return;
    }
    if (!selectedItem?.id) {
      toast.error("Select an item first.");
      return;
    }
    const saved = await savePrice(selectedItem.id, newPrice, "new");
    if (saved) {
      setSelectedItem(null);
      setNewPrice("");
      itemSearchRef.current?.clear();
    }
  };

  const handleDownloadTemplate = async () => {
    if (!selectedGroup) {
      toast.error("Select a price group first.");
      return;
    }
    try {
      const response = await fetch(`${BASE_URL}/Items/GetAllItems`, { headers: authHeaders() });
      const data = await response.json();
      const items = Array.isArray(data?.result) ? data.result : [];
      const body = items
        .filter((item) => item.code)
        .sort((a, b) => String(a.code).localeCompare(String(b.code)))
        .map((item) => [item.code, item.name || "", selectedGroup.code || "", 0]);
      if (body.length === 0) {
        toast.error("No items found to download.");
        return;
      }
      const header = ["ItemCode", "ItemName", "PriceGroupCode", "SellingPrice"];
      const sheet = XLSX.utils.aoa_to_sheet([header, ...body]);
      sheet["!cols"] = [{ wch: 20 }, { wch: 40 }, { wch: 20 }, { wch: 16 }];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, "Item Prices");
      XLSX.writeFile(workbook, `PriceGroup_${selectedGroup.code || selectedGroup.id}.xlsx`);
    } catch (error) {
      toast.error(error.message || "Failed to download template.");
    }
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      toast.error("Please select an Excel file (.xlsx or .xls).");
      return;
    }
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch(`${BASE_URL}/PriceGroup/UploadItemPrices`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: formData,
      });
      const data = await response.json();
      if (data.statusCode != 200) {
        toast.error(data.message || "Upload failed.");
        return;
      }
      const result = data.result || {};
      toast.success(`Inserted ${result.inserted || 0}, updated ${result.updated || 0}.`);
      if (result.failedRows?.length) setUploadResult(result);
      if (priceGroupId) await loadPrices(priceGroupId);
    } catch (error) {
      toast.error(error.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const visibleRows = rows.filter((row) => {
    const term = filter.trim().toLowerCase();
    if (!term) return true;
    return (
      String(row.itemCode || "").toLowerCase().includes(term) ||
      String(row.itemName || "").toLowerCase().includes(term)
    );
  });

  if (!navigate) {
    return <AccessDenied />;
  }

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Price Group Item Prices</h1>
        <ul>
          <li>
            <Link href="/master/price-group/">Price Groups</Link>
          </li>
          <li>Item Prices</li>
        </ul>
      </div>

      <Grid container spacing={2}>
        <Grid item xs={12} md={4}>
          <FormControl fullWidth size="small">
            <InputLabel>Price Group</InputLabel>
            <Select value={priceGroupId} label="Price Group" onChange={handleGroupChange}>
              {groups.map((group) => (
                <MenuItem key={group.id} value={String(group.id)}>
                  {group.code} - {group.name}
                  {group.isActive ? "" : " (Inactive)"}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} md={8} display="flex" justifyContent="flex-end" gap={1}>
          <Button
            variant="outlined"
            color="success"
            startIcon={<DownloadIcon />}
            onClick={handleDownloadTemplate}
            disabled={!priceGroupId}
          >
            Download Template
          </Button>
          <input
            type="file"
            ref={fileInputRef}
            accept=".xlsx,.xls"
            hidden
            onChange={handleUpload}
          />
          <Button
            variant="outlined"
            startIcon={<UploadFileIcon />}
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? "Uploading..." : "Upload Excel"}
          </Button>
        </Grid>

        <Grid item xs={12} md={6}>
          <SearchItemByName
            ref={itemSearchRef}
            label="Item"
            placeholder="Search item by name"
            keepValueOnSelect
            fetchUrl={`${BASE_URL}/Items/GetAllItemsByName`}
            getResultLabel={(item) => item.name || item.code || ""}
            onSelect={(item) => {
              setSelectedItem(item);
              const existing = rows.find((row) => row.itemId === item.id);
              if (existing) {
                setNewPrice(String(existing.sellingPrice ?? ""));
                toast.info("This item already has a price in the list. Saving will update it.");
              }
            }}
          />
        </Grid>
        <Grid item xs={12} md={3}>
          <TextField
            fullWidth
            size="small"
            label="Selling Price"
            type="number"
            value={newPrice}
            onChange={(event) => setNewPrice(event.target.value)}
            disabled={!priceGroupId}
          />
        </Grid>
        <Grid item xs={12} md={3} display="flex" alignItems="center">
          <Button variant="contained" onClick={handleAddPrice} disabled={!priceGroupId || savingId === "new"}>
            {selectedItem ? `Save ${selectedItem.code || selectedItem.name}` : "Save Item Price"}
          </Button>
        </Grid>

        <Grid item xs={12} md={4}>
          <TextField
            fullWidth
            size="small"
            placeholder="Filter by item code or name"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
        </Grid>

        <Grid item xs={12}>
          <TableContainer component={Paper}>
            <Table className="dark-table" size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Item Code</TableCell>
                  <TableCell>Item Name</TableCell>
                  <TableCell>Selling Price</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visibleRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <Typography color="error">No item prices for this group.</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>{row.itemCode}</TableCell>
                      <TableCell>{row.itemName}</TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          type="number"
                          value={drafts[row.id] ?? ""}
                          onChange={(event) =>
                            setDrafts((current) => ({ ...current, [row.id]: event.target.value }))
                          }
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          startIcon={<SaveIcon />}
                          disabled={savingId === row.id}
                          onClick={() => savePrice(row.itemId, drafts[row.id], row.id)}
                        >
                          Save
                        </Button>
                        <DeleteConfirmationById
                          id={row.id}
                          controller="PriceGroup/DeleteItemPrice"
                          fetchItems={() => loadPrices(priceGroupId)}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>
      </Grid>

      <Dialog open={Boolean(uploadResult)} onClose={() => setUploadResult(null)} maxWidth="md" fullWidth>
        <DialogTitle>Excel upload result</DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            Inserted {uploadResult?.inserted || 0}. Updated {uploadResult?.updated || 0}. Failed{" "}
            {uploadResult?.failedRows?.length || 0}.
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Row</TableCell>
                <TableCell>Item Code</TableCell>
                <TableCell>Price Group</TableCell>
                <TableCell>Reason</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(uploadResult?.failedRows || []).map((row) => (
                <TableRow key={`${row.rowNumber}-${row.itemCode}-${row.priceGroupCode}`}>
                  <TableCell>{row.rowNumber}</TableCell>
                  <TableCell>{row.itemCode}</TableCell>
                  <TableCell>{row.priceGroupCode}</TableCell>
                  <TableCell>{row.reason}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Box display="flex" justifyContent="flex-end" mt={2}>
            <Button onClick={() => setUploadResult(null)}>Close</Button>
          </Box>
        </DialogContent>
      </Dialog>
    </>
  );
}
