import React, { useState } from "react";
import { Checkbox, FormControlLabel, Typography } from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import { Field, Form, Formik } from "formik";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";

const style = { position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: 520, bgcolor: "background.paper", boxShadow: 24, p: 2, maxHeight: "90vh", overflow: "auto" };

export default function AddRoomType({ fetchItems }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outlined" onClick={() => setOpen(true)}>+ add new</Button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box sx={style} className="bg-black">
          <Formik initialValues={{ Name: "", Description: "", MaxOccupancy: "", DisplayOrder: 1, IsActive: true }} onSubmit={(values) => {
            const token = localStorage.getItem("token");
            fetch(`${BASE_URL}/HotelReservationRoomType/CreateRoomType`, {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({
                Name: values.Name,
                Description: values.Description || null,
                MaxOccupancy: values.MaxOccupancy === "" ? null : Number(values.MaxOccupancy),
                DisplayOrder: Number(values.DisplayOrder) || 0,
                IsActive: values.IsActive,
              }),
            }).then((r) => r.json()).then((d) => { if (d.statusCode === 200 || d.statusCode === "SUCCESS") { toast.success("Created"); setOpen(false); fetchItems?.(); } else toast.error(d.message); });
          }}>
            {({ values, setFieldValue }) => (
              <Form>
                <Typography variant="h6">Add Room Type</Typography>
                <Field as={TextField} fullWidth size="small" name="Name" label="Name" margin="dense" />
                <Field as={TextField} fullWidth size="small" name="Description" label="Description" margin="dense" multiline rows={2} />
                <Field as={TextField} fullWidth size="small" type="number" name="MaxOccupancy" label="Max occupancy (optional)" margin="dense" />
                <Field as={TextField} fullWidth size="small" type="number" name="DisplayOrder" label="Order" margin="dense" />
                <FormControlLabel control={<Field as={Checkbox} name="IsActive" checked={values.IsActive} onChange={() => setFieldValue("IsActive", !values.IsActive)} />} label="Active" />
                <Box display="flex" justifyContent="space-between" mt={2}><Button onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" variant="contained">Save</Button></Box>
              </Form>
            )}
          </Formik>
        </Box>
      </Modal>
    </>
  );
}