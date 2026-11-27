import React, { useState } from "react";
import {
  Checkbox, FormControl, FormControlLabel, InputLabel, MenuItem, Select, Typography,
} from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import { Field, Form, Formik } from "formik";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";

const style = { position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: 520, maxHeight: "90vh", overflow: "auto", bgcolor: "background.paper", boxShadow: 24, p: 2 };

export default function AddMenuItem({ fetchItems, properties, categories }) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const uploadImage = async (file, setFieldValue) => {
    if (!file) return;
    setUploading(true);
    const body = new FormData();
    body.append("File", file);
    try {
      const res = await fetch(`${BASE_URL}/HotelReservationRoomServiceMenu/UploadItemImage`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        body,
      });
      const d = await res.json();
      const url = d.result?.url || d.Result?.url;
      if (d.statusCode === 200 || d.statusCode === "SUCCESS") {
        setFieldValue("ImageUrl", url);
        toast.success("Image uploaded");
      } else toast.error(d.message || "Upload failed");
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <Button variant="outlined" onClick={() => setOpen(true)}>+ add item</Button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box sx={style} className="bg-black">
          <Formik
            initialValues={{
              PropertyId: properties[0]?.id || "",
              CategoryId: categories[0]?.id || "",
              Name: "",
              ShortDescription: "",
              SellingPrice: "",
              ImageUrl: "",
              DisplayOrder: 1,
              IsActive: true,
              IsAvailable: true,
            }}
            onSubmit={(values) => {
              if (!values.PropertyId || !values.CategoryId) {
                toast.error("Select property and category.");
                return;
              }
              const token = localStorage.getItem("token");
              fetch(`${BASE_URL}/HotelReservationRoomServiceMenu/CreateItem`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                  ...values,
                  PropertyId: Number(values.PropertyId),
                  CategoryId: Number(values.CategoryId),
                  SellingPrice: Number(values.SellingPrice),
                  DisplayOrder: Number(values.DisplayOrder) || 0,
                  ShortDescription: values.ShortDescription || null,
                  ImageUrl: values.ImageUrl || null,
                }),
              })
                .then((r) => r.json())
                .then((d) => {
                  if (d.statusCode === 200 || d.statusCode === "SUCCESS") {
                    toast.success("Item created");
                    setOpen(false);
                    fetchItems?.();
                  } else toast.error(d.message || "Could not save");
                });
            }}
          >
            {({ values, setFieldValue }) => (
              <Form>
                <Typography variant="h6">Add menu item</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Property-specific à-la-carte price. Not linked to booking meal plans.
                </Typography>
                <FormControl fullWidth size="small" margin="dense">
                  <InputLabel>Property</InputLabel>
                  <Select value={values.PropertyId} label="Property" onChange={(e) => setFieldValue("PropertyId", e.target.value)}>
                    {properties.map((p) => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
                  </Select>
                </FormControl>
                <FormControl fullWidth size="small" margin="dense">
                  <InputLabel>Category</InputLabel>
                  <Select value={values.CategoryId} label="Category" onChange={(e) => setFieldValue("CategoryId", e.target.value)}>
                    {categories.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                  </Select>
                </FormControl>
                <Field as={TextField} fullWidth size="small" name="Name" label="Item name" margin="dense" required />
                <Field as={TextField} fullWidth size="small" name="ShortDescription" label="Short description" margin="dense" multiline rows={2} />
                <Field as={TextField} fullWidth size="small" type="number" name="SellingPrice" label="Selling price" margin="dense" required inputProps={{ min: 0, step: "0.01" }} />
                <Field as={TextField} fullWidth size="small" type="number" name="DisplayOrder" label="Display order" margin="dense" />
                <Box mt={1}>
                  <Button variant="outlined" component="label" size="small" disabled={uploading}>
                    {values.ImageUrl ? "Replace image" : "Upload image (optional)"}
                    <input type="file" hidden accept="image/*" onChange={(e) => uploadImage(e.target.files?.[0], setFieldValue)} />
                  </Button>
                  {values.ImageUrl ? (
                    <Typography variant="caption" display="block" sx={{ mt: 0.5 }} color="text.secondary">Image attached</Typography>
                  ) : null}
                </Box>
                <FormControlLabel control={<Field as={Checkbox} name="IsActive" checked={values.IsActive} onChange={() => setFieldValue("IsActive", !values.IsActive)} />} label="Active (on menu)" />
                <FormControlLabel control={<Field as={Checkbox} name="IsAvailable" checked={values.IsAvailable} onChange={() => setFieldValue("IsAvailable", !values.IsAvailable)} />} label="Available to order" />
                <Box display="flex" justifyContent="space-between" mt={2}>
                  <Button onClick={() => setOpen(false)}>Cancel</Button>
                  <Button type="submit" variant="contained">Save</Button>
                </Box>
              </Form>
            )}
          </Formik>
        </Box>
      </Modal>
    </>
  );
}