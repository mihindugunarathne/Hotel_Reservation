import React, { useState } from "react";
import { Checkbox, FormControlLabel, IconButton, Typography } from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import EditIcon from "@mui/icons-material/Edit";
import { Field, Form, Formik } from "formik";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";

const style = { position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: 480, bgcolor: "background.paper", boxShadow: 24, p: 2 };

export default function EditGuest({ item, fetchItems }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton size="small" onClick={() => setOpen(true)} aria-label="Edit guest"><EditIcon fontSize="small" /></IconButton>
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box sx={style} className="bg-black">
          <Formik
            enableReinitialize
            initialValues={{
              Id: item.id,
              DisplayName: item.displayName || item.DisplayName || "",
              Phone: item.phone || item.Phone || "",
              Email: item.email || item.Email || "",
              Notes: item.notes || item.Notes || "",
              IsActive: item.isActive !== false,
            }}
            onSubmit={(values) => {
              const token = localStorage.getItem("token");
              fetch(`${BASE_URL}/HotelReservationGuestProfile/UpdateGuest`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                  ...values,
                  Phone: values.Phone || null,
                  Email: values.Email || null,
                  Notes: values.Notes || null,
                }),
              })
                .then((r) => r.json())
                .then((d) => {
                  if (d.statusCode === 200 || d.statusCode === "SUCCESS") {
                    const warnings = d.result?.warnings || d.result?.Warnings || [];
                    warnings.forEach((w) => toast.warning(w));
                    toast.success("Guest updated");
                    setOpen(false);
                    fetchItems?.();
                  } else toast.error(d.message || "Could not save");
                });
            }}
          >
            {({ values, setFieldValue }) => (
              <Form>
                <Typography variant="h6">Edit guest</Typography>
                <Field as={TextField} fullWidth size="small" name="DisplayName" label="Name" margin="dense" required />
                <Field as={TextField} fullWidth size="small" name="Phone" label="Phone" margin="dense" />
                <Field as={TextField} fullWidth size="small" name="Email" label="Email" type="email" margin="dense" />
                <Field as={TextField} fullWidth size="small" name="Notes" label="Notes" margin="dense" multiline rows={2} />
                <FormControlLabel control={<Field as={Checkbox} name="IsActive" checked={values.IsActive} onChange={() => setFieldValue("IsActive", !values.IsActive)} />} label="Active" />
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