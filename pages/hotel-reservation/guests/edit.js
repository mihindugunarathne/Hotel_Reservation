import React, { useState } from "react";
import { Checkbox, FormControlLabel, IconButton, Typography, Tooltip } from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import BorderColorOutlinedIcon from "@mui/icons-material/BorderColorOutlined";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import BorderColorIcon from "@mui/icons-material/BorderColor";
import CloseIcon from "@mui/icons-material/Close";
import { Field, Form, Formik } from "formik";
import { toast } from "react-toastify";
import {
  POS_INK,
  posModalPaperSx,
  posOutlinedButtonSx,
  posPrimaryButtonSx,
} from "@/utils/hotel-reservation/posTheme";
import BASE_URL from "Base/api";

export default function EditGuest({ item, fetchItems, touchTargets = false, asButton = false }) {
  const [open, setOpen] = useState(false);
  const trigger = asButton ? (
    <Button variant="outlined" startIcon={<BorderColorOutlinedIcon />} onClick={() => setOpen(true)} sx={posOutlinedButtonSx}>
      Edit guest
    </Button>
  ) : (
    <Tooltip title="Edit guest">
      <IconButton
        size={touchTargets ? "medium" : "small"}
        onClick={() => setOpen(true)}
        aria-label="Edit guest"
        sx={touchTargets ? { width: 40, height: 40 } : {}}
      >
        <BorderColorIcon sx={{ color: "#2563EB" }} fontSize="inherit" />
      </IconButton>
    </Tooltip>
  );
  return (
    <>
      {trigger}
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box sx={posModalPaperSx}>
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
            onSubmit={(values, { setSubmitting }) => {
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
                })
                .finally(() => setSubmitting(false));
            }}
          >
            {({ values, setFieldValue, isSubmitting }) => (
              <Form>
                <Box display="flex" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                  <Typography variant="h6" fontWeight={800} sx={{ color: POS_INK }}>
                    Edit guest
                  </Typography>
                  <IconButton aria-label="Close" onClick={() => setOpen(false)} size="small">
                    <CloseIcon />
                  </IconButton>
                </Box>
                <Field as={TextField} fullWidth size="small" name="DisplayName" label="Name" margin="dense" required />
                <Field as={TextField} fullWidth size="small" name="Phone" label="Phone" margin="dense" />
                <Field as={TextField} fullWidth size="small" name="Email" label="Email" type="email" margin="dense" />
                <Field as={TextField} fullWidth size="small" name="Notes" label="Notes" margin="dense" multiline rows={2} />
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