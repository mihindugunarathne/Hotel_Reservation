import React, { useState } from "react";
import Link from "next/link";
import {
  Box, Button, Checkbox, FormControlLabel, IconButton, Tooltip, Typography,
} from "@mui/material";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import BorderColorIcon from "@mui/icons-material/BorderColor";
import { Field, Form, Formik } from "formik";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";

const style = { position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: { lg: 520, xs: 360 }, bgcolor: "background.paper", boxShadow: 24, p: 2, maxHeight: "92vh", overflow: "auto" };

export default function EditRoomType({ item, fetchItems }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Tooltip title="Edit"><IconButton size="small" onClick={() => setOpen(true)}><BorderColorIcon color="primary" fontSize="inherit" /></IconButton></Tooltip>
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box sx={style} className="bg-black">
          <Formik enableReinitialize initialValues={{ Name: item.name, Description: item.description || "", MaxOccupancy: item.maxOccupancy ?? "", DisplayOrder: item.displayOrder, IsActive: item.isActive }} onSubmit={(values) => {
            const token = localStorage.getItem("token");
            fetch(`${BASE_URL}/HotelReservationRoomType/UpdateRoomType`, {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({
                Id: item.id,
                Name: values.Name,
                Description: values.Description || null,
                MaxOccupancy: values.MaxOccupancy === "" ? null : Number(values.MaxOccupancy),
                DisplayOrder: Number(values.DisplayOrder) || 0,
                IsActive: values.IsActive,
              }),
            }).then((r) => r.json()).then((d) => { if (d.statusCode === 200 || d.statusCode === "SUCCESS") { toast.success("Updated"); fetchItems?.(); } else toast.error(d.message); });
          }}>
            {({ values, setFieldValue }) => (
              <Form>
                <Typography variant="h6">Edit Room Type</Typography>
                <Field as={TextField} fullWidth size="small" name="Name" label="Name" margin="dense" />
                <Field as={TextField} fullWidth size="small" name="Description" label="Description" margin="dense" />
                <Field as={TextField} fullWidth size="small" type="number" name="MaxOccupancy" label="Max occupancy" margin="dense" />
                <Field as={TextField} fullWidth size="small" type="number" name="DisplayOrder" label="Order" margin="dense" />
                <FormControlLabel control={<Field as={Checkbox} name="IsActive" checked={values.IsActive} onChange={() => setFieldValue("IsActive", !values.IsActive)} />} label="Active" />
                <Box display="flex" justifyContent="flex-end" mt={1}><Button type="submit" variant="contained" size="small">Save details</Button></Box>
              </Form>
            )}
          </Formik>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Room prices are stay packages. <Link href="/hotel-reservation/stay-packages/">Manage packages</Link>
          </Typography>
        </Box>
      </Modal>
    </>
  );
}
