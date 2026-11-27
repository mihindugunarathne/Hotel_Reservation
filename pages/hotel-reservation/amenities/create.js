import React, { useState } from "react";
import { Checkbox, FormControl, FormControlLabel, InputLabel, MenuItem, Select, Typography } from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import { Field, Form, Formik } from "formik";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";
import { AMENITY_APPLIES_TO } from "@/utils/hotel-reservation/constants";

const style = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: { lg: 480, xs: 340 },
  bgcolor: "background.paper",
  boxShadow: 24,
  p: 2,
  maxHeight: "90vh",
  overflow: "auto",
};

export default function AddAmenity({ fetchItems }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outlined" onClick={() => setOpen(true)}>+ add new</Button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box sx={style} className="bg-black">
          <Formik
            initialValues={{ Name: "", AppliesTo: String(AMENITY_APPLIES_TO.Both), DisplayOrder: 0, IsActive: true }}
            onSubmit={(values, { setSubmitting }) => {
              const token = localStorage.getItem("token");
              fetch(`${BASE_URL}/HotelReservationAmenity/CreateAmenity`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                  Name: values.Name.trim(),
                  AppliesTo: Number(values.AppliesTo),
                  DisplayOrder: Number(values.DisplayOrder) || 0,
                  IsActive: values.IsActive,
                }),
              })
                .then((r) => r.json())
                .then((d) => {
                  if (d.statusCode === 200 || d.statusCode === "SUCCESS") {
                    toast.success("Amenity created");
                    setOpen(false);
                    fetchItems?.();
                  } else toast.error(d.message || "Failed");
                })
                .finally(() => setSubmitting(false));
            }}
          >
            {({ values, setFieldValue, isSubmitting }) => (
              <Form>
                <Typography variant="h6" sx={{ mb: 1 }}>Add amenity</Typography>
                <Field as={TextField} fullWidth size="small" name="Name" label="Name" margin="dense" required />
                <FormControl fullWidth size="small" margin="dense">
                  <InputLabel>Applies to</InputLabel>
                  <Select
                    value={values.AppliesTo}
                    label="Applies to"
                    onChange={(e) => setFieldValue("AppliesTo", e.target.value)}
                  >
                    <MenuItem value={String(AMENITY_APPLIES_TO.AccommodationUnit)}>Accommodation unit</MenuItem>
                    <MenuItem value={String(AMENITY_APPLIES_TO.PhysicalRoom)}>Room</MenuItem>
                    <MenuItem value={String(AMENITY_APPLIES_TO.Both)}>Both</MenuItem>
                  </Select>
                </FormControl>
                <Field as={TextField} fullWidth size="small" type="number" name="DisplayOrder" label="Display order" margin="dense" />
                <FormControlLabel
                  control={<Checkbox checked={values.IsActive} onChange={() => setFieldValue("IsActive", !values.IsActive)} />}
                  label="Active"
                />
                <Box display="flex" justifyContent="space-between" mt={2}>
                  <Button onClick={() => setOpen(false)} disabled={isSubmitting}>Cancel</Button>
                  <Button type="submit" variant="contained" disabled={isSubmitting}>Save</Button>
                </Box>
              </Form>
            )}
          </Formik>
        </Box>
      </Modal>
    </>
  );
}