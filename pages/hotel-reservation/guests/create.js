import React, { useState } from "react";
import { Checkbox, FormControlLabel, IconButton, Typography } from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import { Field, Form, Formik } from "formik";
import { toast } from "react-toastify";
import {
  POS_INK,
  POS_MUTED,
  posHeaderAddButtonSx,
  posModalPaperSx,
  posOutlinedButtonSx,
  posPrimaryButtonSx,
} from "@/utils/hotel-reservation/posTheme";
import BASE_URL from "Base/api";

export default function AddGuest({ fetchItems, triggerVariant = "text" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant={triggerVariant === "outlined" ? "contained" : "text"}
        startIcon={<AddIcon />}
        onClick={() => setOpen(true)}
        sx={triggerVariant === "outlined" ? posHeaderAddButtonSx : { fontWeight: 800, textTransform: "none" }}
      >
        Add guest
      </Button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box sx={posModalPaperSx}>
          <Formik
            initialValues={{ DisplayName: "", Phone: "", Email: "", Notes: "", IsActive: true }}
            onSubmit={(values, { setSubmitting }) => {
              const token = localStorage.getItem("token");
              fetch(`${BASE_URL}/HotelReservationGuestProfile/CreateGuest`, {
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
                    toast.success(d.message || "Guest created");
                    setOpen(false);
                    fetchItems?.();
                  } else toast.error(d.message || "Could not save");
                })
                .finally(() => setSubmitting(false));
            }}
          >
            {({ values, setFieldValue, isSubmitting }) => (
              <Form>
                <Box display="flex" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                  <Typography variant="h6" fontWeight={800} sx={{ color: POS_INK }}>
                    Add guest
                  </Typography>
                  <IconButton aria-label="Close" onClick={() => setOpen(false)} size="small">
                    <CloseIcon />
                  </IconButton>
                </Box>
                <Field as={TextField} fullWidth size="small" name="DisplayName" label="Name" margin="dense" required />
                <Field as={TextField} fullWidth size="small" name="Phone" label="Phone" margin="dense" />
                <Field as={TextField} fullWidth size="small" name="Email" label="Email" type="email" margin="dense" />
                <Typography variant="caption" sx={{ color: POS_MUTED, fontWeight: 600, display: "block", mb: 0.5 }}>
                  Phone or email is required.
                </Typography>
                <Field
                  as={TextField}
                  fullWidth
                  size="small"
                  name="Notes"
                  label="Notes (optional)"
                  margin="dense"
                  multiline
                  rows={2}
                />
                <FormControlLabel
                  control={
                    <Field
                      as={Checkbox}
                      name="IsActive"
                      checked={values.IsActive}
                      onChange={() => setFieldValue("IsActive", !values.IsActive)}
                    />
                  }
                  label="Active"
                />
                <Box display="flex" justifyContent="flex-end" gap={1} mt={2.5}>
                  <Button onClick={() => setOpen(false)} disabled={isSubmitting} sx={posOutlinedButtonSx}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="contained" disabled={isSubmitting} sx={posPrimaryButtonSx}>
                    Save
                  </Button>
                </Box>
              </Form>
            )}
          </Formik>
        </Box>
      </Modal>
    </>
  );
}