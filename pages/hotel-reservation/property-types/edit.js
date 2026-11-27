import React, { useState } from "react";
import { Checkbox, FormControlLabel, IconButton, Tooltip, Typography } from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import BorderColorIcon from "@mui/icons-material/BorderColor";
import { Field, Form, Formik } from "formik";
import * as Yup from "yup";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";

const style = { position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: { lg: 480, xs: 340 }, bgcolor: "background.paper", boxShadow: 24, p: 2 };
const schema = Yup.object({ Name: Yup.string().required(), DisplayOrder: Yup.number().min(0).required() });

export default function EditPropertyType({ item, fetchItems }) {
  const [open, setOpen] = useState(false);
  const handleSubmit = (values) => {
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/HotelReservationPropertyType/UpdatePropertyType`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...values, Id: item.id, Code: values.Code || null }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.statusCode === 200 || data.statusCode === "SUCCESS") {
          toast.success("Updated");
          setOpen(false);
          fetchItems?.();
        } else toast.error(data.message || "Failed");
      });
  };

  return (
    <>
      <Tooltip title="Edit"><IconButton size="small" onClick={() => setOpen(true)}><BorderColorIcon color="primary" fontSize="inherit" /></IconButton></Tooltip>
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box sx={style} className="bg-black">
          <Formik enableReinitialize initialValues={{ Name: item.name || "", Code: item.code || "", DisplayOrder: item.displayOrder ?? 0, IsActive: !!item.isActive }} validationSchema={schema} onSubmit={handleSubmit}>
            {({ values, setFieldValue }) => (
              <Form>
                <Typography variant="h6" mb={1}>Edit accommodation type</Typography>
                <Field as={TextField} fullWidth size="small" name="Name" label="Name" margin="dense" />
                <Field as={TextField} fullWidth size="small" name="Code" label="Code" margin="dense" disabled={!!item.isSystem} />
                <Field as={TextField} fullWidth size="small" type="number" name="DisplayOrder" label="Display order" margin="dense" />
                <FormControlLabel control={<Field as={Checkbox} name="IsActive" checked={values.IsActive} onChange={() => setFieldValue("IsActive", !values.IsActive)} />} label="Active" />
                <Box display="flex" justifyContent="space-between" mt={2}>
                  <Button color="error" variant="contained" size="small" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button type="submit" variant="contained" size="small">Save</Button>
                </Box>
              </Form>
            )}
          </Formik>
        </Box>
      </Modal>
    </>
  );
}