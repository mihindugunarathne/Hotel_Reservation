import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import IconButton from "@mui/material/IconButton";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import styles from "@/styles/PageTitle.module.css";
import BASE_URL from "Base/api";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";

const CATEGORY_ID = 235;

const emptyForm = {
  id: null,
  specialization: "",
  taskId: "",
  inProgressStatusId: "",
  completedStatusId: "",
  isActive: true,
};

const ok = (data) => data?.statusCode === 200 || data?.statusCode === "SUCCESS";

export default function TaskStatusMappingPage() {
  const { navigate, create, update, remove, permissionsLoading } = IsPermissionEnabled(CATEGORY_ID);
  const [rows, setRows] = useState([]);
  const [options, setOptions] = useState({ specializations: [], tasks: [], statuses: [] });
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
    "Content-Type": "application/json",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
      const [listRes, optionRes] = await Promise.all([
        fetch(`${BASE_URL}/PhotographyTaskKanbanMapping/GetAll`, { headers }),
        fetch(`${BASE_URL}/PhotographyTaskKanbanMapping/GetOptions`, { headers }),
      ]);
      const list = await listRes.json();
      const opts = await optionRes.json();
      setRows(ok(list) && Array.isArray(list.result) ? list.result : []);
      const result = opts.result || {};
      setOptions({
        specializations: result.specializations || [],
        tasks: result.tasks || [],
        statuses: result.statuses || [],
      });
    } catch {
      toast.error("Failed to load task status mappings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (row) => {
    setForm({
      id: row.id,
      specialization: row.specialization || "",
      taskId: row.taskId || "",
      inProgressStatusId: row.inProgressStatusId || "",
      completedStatusId: row.completedStatusId || "",
      isActive: !!row.isActive,
    });
    setDialogOpen(true);
  };

  const save = async () => {
    if (!form.specialization.trim()) {
      toast.error("Technician type is required");
      return;
    }
    if (!form.taskId || !form.inProgressStatusId || !form.completedStatusId) {
      toast.error("Task and both Kanban statuses are required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${BASE_URL}/PhotographyTaskKanbanMapping/Save`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          id: form.id,
          specialization: form.specialization.trim(),
          taskId: Number(form.taskId),
          inProgressStatusId: Number(form.inProgressStatusId),
          completedStatusId: Number(form.completedStatusId),
          isActive: form.isActive,
        }),
      });
      const data = await res.json();
      if (!ok(data)) {
        toast.error(data.message || "Could not save mapping");
        return;
      }
      toast.success("Mapping saved");
      setDialogOpen(false);
      await load();
    } catch {
      toast.error("Could not save mapping");
    } finally {
      setSaving(false);
    }
  };

  const setActive = async (row, isActive) => {
    try {
      const res = await fetch(
        `${BASE_URL}/PhotographyTaskKanbanMapping/SetActive/${row.id}?isActive=${isActive}`,
        { method: "POST", headers: authHeaders() }
      );
      const data = await res.json();
      if (!ok(data)) {
        toast.error(data.message || "Could not update mapping");
        return;
      }
      setRows((current) => current.map((item) => (item.id === row.id ? { ...item, isActive } : item)));
    } catch {
      toast.error("Could not update mapping");
    }
  };

  const removeRow = async (row) => {
    if (!window.confirm(`Delete the ${row.specialization} / ${row.taskName} mapping?`)) return;
    try {
      const res = await fetch(`${BASE_URL}/PhotographyTaskKanbanMapping/Delete/${row.id}`, {
        method: "POST",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!ok(data)) {
        toast.error(data.message || "Could not delete mapping");
        return;
      }
      toast.success("Mapping deleted");
      await load();
    } catch {
      toast.error("Could not delete mapping");
    }
  };

  if (!permissionsLoading && !navigate) return <AccessDenied />;

  return (
    <>
      <div className={styles.pageTitle}>
        <h1>Task Status Mapping</h1>
        <ul>
          <li>
            <Link href="/photography/dashboard/">Photography</Link>
          </li>
          <li>Task Status Mapping</li>
        </ul>
      </div>

      <Paper sx={{ p: 2.5 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="space-between" sx={{ mb: 2 }}>
          <Box>
            <Typography sx={{ fontWeight: 800 }}>Technician, task and Kanban status</Typography>
            <Typography variant="body2" color="text.secondary">
              One mapping covers every technician with that specialization. Starting the task moves the reservation to the in-progress column. Completing it moves the reservation to the done column once every assignment of that task is finished.
            </Typography>
          </Box>
          {create && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={openNew} sx={{ alignSelf: "flex-start", whiteSpace: "nowrap" }}>
              Add mapping
            </Button>
          )}
        </Stack>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Technician type</TableCell>
                <TableCell>Task</TableCell>
                <TableCell>In progress</TableCell>
                <TableCell>Completed</TableCell>
                <TableCell>Active</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!loading && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Typography color="text.secondary" sx={{ py: 2 }}>
                      No mappings yet. Add one for each technician type, for example Filter → Filter task → In Filter Process / Filter Done.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell sx={{ fontWeight: 700 }}>{row.specialization}</TableCell>
                  <TableCell>{row.taskName}</TableCell>
                  <TableCell>{row.inProgressStatusName}</TableCell>
                  <TableCell>{row.completedStatusName}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={row.isActive ? "Active" : "Inactive"}
                      color={row.isActive ? "success" : "default"}
                    />
                  </TableCell>
                  <TableCell align="right">
                    {update && (
                      <>
                        <Switch
                          size="small"
                          checked={!!row.isActive}
                          onChange={(e) => setActive(row, e.target.checked)}
                        />
                        <IconButton size="small" onClick={() => openEdit(row)} aria-label="Edit mapping">
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </>
                    )}
                    {remove && (
                      <IconButton size="small" onClick={() => removeRow(row)} aria-label="Delete mapping">
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{form.id ? "Edit mapping" : "Add mapping"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Technician type"
              value={form.specialization}
              onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              placeholder="Filter, Photo Editor…"
              helperText={
                options.specializations.length
                  ? `Existing types: ${options.specializations.join(", ")}`
                  : "Use the same specialization saved on the technician profile."
              }
              fullWidth
            />
            <FormControl fullWidth>
              <InputLabel>Task</InputLabel>
              <Select
                label="Task"
                value={form.taskId}
                onChange={(e) => setForm({ ...form, taskId: e.target.value })}
              >
                {options.tasks.map((task) => (
                  <MenuItem key={task.id} value={task.id}>
                    {task.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Kanban status on in progress</InputLabel>
              <Select
                label="Kanban status on in progress"
                value={form.inProgressStatusId}
                onChange={(e) => setForm({ ...form, inProgressStatusId: e.target.value })}
              >
                {options.statuses.map((status) => (
                  <MenuItem key={status.id} value={status.id}>
                    {status.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Kanban status on completed</InputLabel>
              <Select
                label="Kanban status on completed"
                value={form.completedStatusId}
                onChange={(e) => setForm({ ...form, completedStatusId: e.target.value })}
              >
                {options.statuses.map((status) => (
                  <MenuItem key={`done-${status.id}`} value={status.id}>
                    {status.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControlLabel
              control={
                <Switch
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
              }
              label="Active"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </DialogActions>
      </Dialog>
      <ToastContainer />
    </>
  );
}
