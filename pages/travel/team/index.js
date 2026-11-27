import React, { useEffect, useMemo, useState } from "react";
import Grid from "@mui/material/Grid";
import Link from "next/link";
import styles from "@/styles/PageTitle.module.css";
import {
  Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
  IconButton, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField,
  Box, FormControlLabel, Switch, Stack, Pagination, FormControl, InputLabel, Select, MenuItem,
} from "@mui/material";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import BASE_URL from "Base/api";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";

const CATEGORY_ID = "352";
const emptyForm = () => ({ name: "", role: "", bio: "", photoUrl: "", photoAlt: "", displayOrder: 0, isPublished: true });
const isOk = (res) => [200, 1, "SUCCESS", "200"].includes(res?.statusCode ?? res?.StatusCode);
const messageFrom = (data, text, status, fallback) => {
  const direct = data?.message ?? data?.Message;
  if (typeof direct === "string" && direct.trim()) return direct.trim();
  const errors = data?.errors || data?.Errors;
  if (errors && typeof errors === "object") {
    const lines = Object.entries(errors).flatMap(([key, value]) => (Array.isArray(value) ? value : [value]).filter(Boolean).map((item) => `${key}: ${item}`));
    if (lines.length) return lines.join(" ");
  }
  if (typeof data?.title === "string" && data.title.trim()) return data.title.trim();
  const snippet = text && !text.trim().startsWith("<") ? text.trim().slice(0, 240) : "";
  return snippet ? `${fallback} (HTTP ${status}): ${snippet}` : `${fallback} (HTTP ${status}).`;
};
const readApi = async (response, fallback) => {
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!response.ok || (data && !isOk(data))) return { data, error: messageFrom(data, text, response.status, fallback) };
  return { data, error: "" };
};
const authJson = () => ({ Authorization: `Bearer ${localStorage.getItem("token") || ""}`, "Content-Type": "application/json" });
const unwrap = (data) => data?.result ?? data?.Result ?? data;

export default function TravelTeam() {
  if (typeof window !== "undefined") sessionStorage.setItem("category", CATEGORY_ID);
  const { navigate, create, update, remove } = IsPermissionEnabled(CATEGORY_ID);
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = async () => {
    try {
      const response = await fetch(`${BASE_URL}/TravelTeam/GetAllMembers`, { headers: authJson() });
      const { data, error } = await readApi(response, "Could not load the team");
      if (error) return toast.error(error);
      const list = unwrap(data);
      setRows(Array.isArray(list) ? list : []);
    } catch (err) { toast.error(err?.message ? `Could not load the team. ${err.message}` : "Could not load the team."); }
  };
  useEffect(() => { if (navigate) load(); }, [navigate]);

  const filtered = useMemo(() => rows.filter((row) => {
    const q = search.trim().toLowerCase();
    const matches = !q || (row.name || "").toLowerCase().includes(q) || (row.role || "").toLowerCase().includes(q);
    const state = status === "all" || (status === "active" ? row.isPublished : !row.isPublished);
    return matches && state;
  }), [rows, search, status]);
  const pageRows = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    if (!form.name.trim()) return toast.error("Name is required.");
    const limits = [[form.name, 160, "Name"], [form.role, 160, "Role"], [form.bio, 1200, "Bio"], [form.photoAlt, 300, "Photo alt text"]];
    const tooLong = limits.find(([value, max]) => String(value || "").trim().length > max);
    if (tooLong) return toast.error(`${tooLong[2]} must be ${tooLong[1]} characters or fewer.`);
    setSaving(true);
    try {
      const response = await fetch(`${BASE_URL}/TravelTeam/SaveMember`, {
        method: "POST", headers: authJson(),
        body: JSON.stringify({ ...form, id: editingId, photoUrl: form.photoUrl || null, displayOrder: Number(form.displayOrder) || 0 }),
      });
      const { error } = await readApi(response, "Could not save the team member");
      if (error) return toast.error(error);
      toast.success("Saved.");
      setOpen(false);
      load();
    } catch (err) { toast.error(err?.message ? `Could not save the team member. ${err.message}` : "Could not save the team member."); }
    finally { setSaving(false); }
  };

  const upload = async (file) => {
    if (!file) return;
    const body = new FormData();
    body.append("File", file);
    try {
      const response = await fetch(`${BASE_URL}/TravelTeam/UploadPhoto`, { method: "POST", headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` }, body });
      const { data, error } = await readApi(response, "Could not upload the photo");
      if (error) return toast.error(error);
      setField("photoUrl", unwrap(data)?.url || "");
    } catch (err) {
      toast.error(err?.message ? `Could not upload the photo. ${err.message}` : "Could not upload the photo.");
    }
  };

  if (!navigate) return <AccessDenied />;

  return (
    <>
      <div className={styles.pageTitle}>
        <h1>Our Team</h1>
        <ul>
          <li><Link href="/">Dashboard</Link></li>
          <li>Travel</li>
          <li><Link href="/travel/team/">Our Team</Link></li>
        </ul>
      </div>
      <ToastContainer />
      <Grid container rowSpacing={1} columnSpacing={1}>
        <Grid item xs={12} lg={4}>
          <Search className="search-form">
            <StyledInputBase placeholder="Search here.." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} />
          </Search>
        </Grid>
        <Grid item xs={12} lg={8} mb={1} display="flex" justifyContent="end" alignItems="center" gap={1}>
          <FormControl size="small" sx={{ width: 160 }}>
            <InputLabel>Status</InputLabel>
            <Select value={status} label="Status" onChange={(e) => { setStatus(e.target.value); setPage(0); }}>
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="active">Published</MenuItem>
              <MenuItem value="inactive">Hidden</MenuItem>
            </Select>
          </FormControl>
          {create && <Button variant="outlined" onClick={() => { setEditingId(0); setForm(emptyForm()); setOpen(true); }}>+ add new</Button>}
        </Grid>
        <Grid item xs={12}>
          <TableContainer component={Paper}>
            <Table className="dark-table" size="small">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Order</TableCell>
                  <TableCell>Photo</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pageRows.length === 0 ? (
                  <TableRow><TableCell colSpan={7} align="center"><Typography color="textSecondary">No team members yet. Click &quot;+ add new&quot; to create one.</Typography></TableCell></TableRow>
                ) : pageRows.map((row, idx) => (
                  <TableRow key={row.id} hover>
                    <TableCell>{page * rowsPerPage + idx + 1}</TableCell>
                    <TableCell>{row.displayOrder}</TableCell>
                    <TableCell>{row.photoUrl ? <img src={row.photoUrl} alt="" style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 4 }} /> : "-"}</TableCell>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.role || "-"}</TableCell>
                    <TableCell>{row.isPublished ? <span className="successBadge">Published</span> : <span className="dangerBadge">Hidden</span>}</TableCell>
                    <TableCell align="right">
                      {update && <Tooltip title="Edit"><IconButton size="small" onClick={() => { setEditingId(row.id); setForm({ name: row.name || "", role: row.role || "", bio: row.bio || "", photoUrl: row.photoUrl || "", photoAlt: row.photoAlt || "", displayOrder: row.displayOrder || 0, isPublished: row.isPublished !== false }); setOpen(true); }}><EditIcon fontSize="small" /></IconButton></Tooltip>}
                      {remove && <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => setToDelete(row)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Grid container justifyContent="space-between" alignItems="center" mt={2} mb={2} px={2}>
              <Pagination count={Math.max(1, Math.ceil(filtered.length / rowsPerPage))} page={page + 1} onChange={(_, value) => setPage(value - 1)} color="primary" shape="rounded" />
              <FormControl size="small" sx={{ width: 110 }}>
                <InputLabel>Page Size</InputLabel>
                <Select value={rowsPerPage} label="Page Size" onChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}>
                  <MenuItem value={5}>5</MenuItem><MenuItem value={10}>10</MenuItem><MenuItem value={25}>25</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </TableContainer>
        </Grid>
      </Grid>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editingId ? "Edit team member" : "Add team member"}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Name" required value={form.name} onChange={(e) => setField("name", e.target.value)} fullWidth />
            <TextField label="Role" value={form.role} onChange={(e) => setField("role", e.target.value)} fullWidth />
            <TextField label="Short bio" value={form.bio} onChange={(e) => setField("bio", e.target.value)} multiline minRows={3} fullWidth />
            <TextField label="Display order" type="number" value={form.displayOrder} onChange={(e) => setField("displayOrder", e.target.value)} />
            {form.photoUrl ? <Box component="img" src={form.photoUrl} alt="" sx={{ width: 96, height: 96, objectFit: "cover", borderRadius: 1 }} /> : null}
            <Button component="label" variant="outlined" startIcon={<CloudUploadIcon />}>Upload photo<input hidden type="file" accept="image/*" onChange={(e) => upload(e.target.files?.[0])} /></Button>
            <TextField label="Photo alt text" value={form.photoAlt} onChange={(e) => setField("photoAlt", e.target.value)} fullWidth />
            <FormControlLabel control={<Switch checked={form.isPublished} onChange={(e) => setField("isPublished", e.target.checked)} />} label="Show on the website" />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(toDelete)} onClose={() => setToDelete(null)}>
        <DialogTitle>Remove team member</DialogTitle>
        <DialogContent>Remove {toDelete?.name}?</DialogContent>
        <DialogActions>
          <Button onClick={() => setToDelete(null)}>Cancel</Button>
          <Button color="error" onClick={async () => {
            try {
              const response = await fetch(`${BASE_URL}/TravelTeam/DeleteMember?id=${toDelete.id}`, { method: "POST", headers: authJson() });
              const { error } = await readApi(response, "Could not remove the team member");
              if (error) toast.error(error);
              else { toast.success("Removed."); setToDelete(null); load(); }
            } catch (err) {
              toast.error(err?.message ? `Could not remove the team member. ${err.message}` : "Could not remove the team member.");
            }
          }}>Remove</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
