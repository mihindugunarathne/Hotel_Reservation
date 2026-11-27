import React, { useEffect, useState } from "react";
import {
  Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, IconButton, MenuItem, Table, TableBody,
  TableCell, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import BASE_URL from "Base/api";
import { amenityOptionLabel, fetchUnitAmenityOptions } from "@/utils/hotel-reservation/fetchAmenities";
import { toast } from "react-toastify";

const emptyUnit = () => ({
  Name: "",
  Code: "",
  Description: "",
  DisplayOrder: 0,
  IsActive: true,
  AmenityIds: [],
  PropertyTypeId: "",
});

export default function PropertyUnitsTab({ propertyId, canEdit, refreshToken }) {
  const [units, setUnits] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [accommodationTypes, setAccommodationTypes] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyUnit());

  const hdr = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

  const loadUnits = () => {
    if (!propertyId) return;
    fetch(`${BASE_URL}/HotelReservationAccommodationUnit/GetAccommodationUnitsByProperty?propertyId=${propertyId}`, { headers: hdr() })
      .then((r) => r.json())
      .then((u) => setUnits(u.result || u.Result || []));
  };

  useEffect(loadUnits, [propertyId, refreshToken]);

  useEffect(() => {
    if (!dialogOpen) return;
    fetchUnitAmenityOptions(form.AmenityIds).then(setAmenities);
    fetch(`${BASE_URL}/HotelReservationPropertyType/GetActivePropertyTypes`, { headers: hdr() })
      .then((r) => r.json())
      .then((d) => setAccommodationTypes(d.result || d.Result || []));
  }, [dialogOpen, form.AmenityIds]);

  const typeOptions = () => {
    const active = accommodationTypes || [];
    const currentId = form.PropertyTypeId ? Number(form.PropertyTypeId) : 0;
    if (currentId > 0 && !active.some((t) => t.id === currentId) && form.PropertyTypeName) {
      return [...active, { id: currentId, name: `${form.PropertyTypeName} (inactive)`, isActive: false }];
    }
    return active;
  };

  const openNew = () => {
    setForm(emptyUnit());
    setDialogOpen(true);
  };

  const openEdit = (row) => {
    setForm({
      Id: row.id,
      Name: row.name,
      Code: row.code || "",
      Description: row.description || "",
      DisplayOrder: row.displayOrder ?? 0,
      IsActive: row.isActive !== false,
      AmenityIds: row.amenityIds || [],
      PropertyTypeId: row.propertyTypeId ? String(row.propertyTypeId) : "",
      PropertyTypeName: row.propertyTypeName || "",
    });
    setDialogOpen(true);
  };

  const save = () => {
    if (!form.PropertyTypeId) {
      toast.error("Accommodation type is required.");
      return;
    }
    const payload = {
      ...form,
      PropertyId: propertyId,
      PropertyTypeId: Number(form.PropertyTypeId),
      DisplayOrder: Number(form.DisplayOrder) || 0,
      AmenityIds: form.AmenityIds || [],
    };
    fetch(`${BASE_URL}/HotelReservationAccommodationUnit/SaveAccommodationUnit`, {
      method: "POST",
      headers: { ...hdr(), "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.statusCode === 200 || d.statusCode === "SUCCESS") {
          toast.success("Accommodation unit saved");
          setDialogOpen(false);
          loadUnits();
        } else toast.error(d.message || "Save failed");
      });
  };

  const remove = (id) => {
    if (!window.confirm("Delete this accommodation unit?")) return;
    fetch(`${BASE_URL}/HotelReservationAccommodationUnit/DeleteAccommodationUnit?id=${id}`, {
      method: "POST",
      headers: hdr(),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.statusCode === 200 || d.statusCode === "SUCCESS") {
          toast.success("Deleted");
          loadUnits();
        } else toast.error(d.message);
      });
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6">Accommodation units</Typography>
        {canEdit ? <Button variant="contained" size="small" onClick={openNew}>Add unit</Button> : null}
      </Box>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Accommodation type</TableCell>
            <TableCell>Code</TableCell>
            <TableCell>Rooms</TableCell>
            <TableCell>Amenities</TableCell>
            <TableCell>Active</TableCell>
            {canEdit ? <TableCell /> : null}
          </TableRow>
        </TableHead>
        <TableBody>
          {units.map((u) => (
            <TableRow key={u.id}>
              <TableCell>{u.name}</TableCell>
              <TableCell>{u.propertyTypeName || "Type not set"}</TableCell>
              <TableCell>{u.code}</TableCell>
              <TableCell>{u.activeRoomCount ?? 0}</TableCell>
              <TableCell>{u.amenityLabel || "—"}</TableCell>
              <TableCell>{u.isActive ? "Yes" : "No"}</TableCell>
              {canEdit ? (
                <TableCell align="right">
                  <IconButton size="small" onClick={() => openEdit(u)}><EditIcon fontSize="small" /></IconButton>
                  <Button size="small" color="error" onClick={() => remove(u.id)}>Delete</Button>
                </TableCell>
              ) : null}
            </TableRow>
          ))}
          {units.length === 0 ? (
            <TableRow>
              <TableCell colSpan={canEdit ? 7 : 6}>
                <Typography color="text.secondary">No accommodation units yet.</Typography>
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { overflow: "visible" } }}
      >
        <DialogTitle>{form.Id ? "Edit accommodation unit" : "New accommodation unit"}</DialogTitle>
        <DialogContent
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 2,
            pt: 2.5,
            overflow: "visible",
            "& .MuiInputLabel-root.MuiInputLabel-shrink": {
              bgcolor: "background.paper",
              px: 0.75,
            },
          }}
        >
          <TextField
            label="Name"
            value={form.Name}
            onChange={(e) => setForm((f) => ({ ...f, Name: e.target.value }))}
            fullWidth
            autoComplete="off"
          />
          <TextField
            select
            fullWidth
            label="Accommodation type"
            value={form.PropertyTypeId}
            onChange={(e) => setForm((f) => ({ ...f, PropertyTypeId: e.target.value }))}
            InputLabelProps={{ shrink: true }}
            autoComplete="off"
            inputProps={{ id: "property-unit-accommodation-type", "aria-required": true }}
          >
            {typeOptions().map((t) => (
              <MenuItem key={t.id} value={String(t.id)} disabled={t.isActive === false && String(t.id) !== form.PropertyTypeId}>
                {t.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Code" value={form.Code} onChange={(e) => setForm((f) => ({ ...f, Code: e.target.value }))} fullWidth autoComplete="off" />
          <TextField label="Description" multiline minRows={2} value={form.Description} onChange={(e) => setForm((f) => ({ ...f, Description: e.target.value }))} fullWidth />
          <TextField label="Display order" type="number" value={form.DisplayOrder} onChange={(e) => setForm((f) => ({ ...f, DisplayOrder: e.target.value }))} fullWidth />
          <TextField
            select
            fullWidth
            label="Unit amenities"
            value={form.AmenityIds}
            onChange={(e) => setForm((f) => ({ ...f, AmenityIds: e.target.value }))}
            InputLabelProps={{ shrink: true }}
            SelectProps={{
              multiple: true,
              renderValue: (selected) => {
                if (!selected?.length) return "\u00a0";
                return (
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                    {selected.map((id) => {
                      const row = amenities.find((a) => a.id === id);
                      return <Chip key={id} size="small" label={row ? amenityOptionLabel(row) : id} />;
                    })}
                  </Box>
                );
              },
            }}
          >
            {amenities.map((a) => (
              <MenuItem key={a.id} value={a.id}>{amenityOptionLabel(a)}</MenuItem>
            ))}
          </TextField>
          <FormControlLabel control={<Checkbox checked={form.IsActive} onChange={(e) => setForm((f) => ({ ...f, IsActive: e.target.checked }))} />} label="Active" />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={save}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}