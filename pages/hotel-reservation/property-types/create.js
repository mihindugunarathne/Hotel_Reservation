import React, { useState } from "react";
import { Checkbox, FormControlLabel, Grid, Typography } from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import { Field, Form, Formik } from "formik";
import * as Yup from "yup";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";

const style = { position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: { lg: 480, xs: 340 }, bgcolor: "background.paper", boxShadow: 24, p: 2 };

const schema = Yup.object({ Name: Yup.string().required("Name is required"), DisplayOrder: Yup.number().min(0).required() });

export default function AddPropertyType({ fetchItems }) {
  const [open, setOpen] = useState(false);
  const handleSubmit = (values) => {
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/HotelReservationPropertyType/CreatePropertyType`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...values, DisplayOrder: Number(values.DisplayOrder) || 0, Code: values.Code || null }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.statusCode === 200 || data.statusCode === "SUCCESS") {
          toast.success(data.message || "Created");
          setOpen(false);
          fetchItems?.();
        } else toast.error(data.message || "Failed");
      });
  };

  return (
    <>
      <Button variant="outlined" onClick={() => setOpen(true)}>+ add new</Button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box sx={style} className="bg-black">
          <Formik initialValues={{ Name: "", Code: "", DisplayOrder: 1, IsActive: true }} validationSchema={schema} onSubmit={handleSubmit}>
            {({ values, setFieldValue, errors, touched }) => (
              <Form>
                <Typography variant="h6" mb={1}>Add accommodation type</Typography>
                <Field as={TextField} fullWidth size="small" name="Name" label="Name" margin="dense" error={touched.Name && !!errors.Name} helperText={touched.Name && errors.Name} />
                <Field as={TextField} fullWidth size="small" name="Code" label="Code" margin="dense" />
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