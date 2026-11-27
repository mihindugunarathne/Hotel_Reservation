import React, { useState } from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import BorderColorIcon from "@mui/icons-material/BorderColor";
import {
  Box,
  Checkbox,
  FormControlLabel,
  IconButton,
  Tooltip,
  Typography,
} from "@mui/material";
import DialogContent from "@mui/material/DialogContent";
import TextField from "@mui/material/TextField";
import DialogTitle from "@mui/material/DialogTitle";
import Grid from "@mui/material/Grid";
import { Field, Form, Formik } from "formik";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import * as Yup from "yup";
import BASE_URL from "Base/api";

const validationSchema = Yup.object().shape({
  Name: Yup.string().trim().required("Name is required").max(150, "Name cannot exceed 150 characters"),
  Description: Yup.string().max(500, "Description cannot exceed 500 characters"),
});

export default function EditPriceGroupDialog({ fetchItems, item }) {
  const [open, setOpen] = useState(false);
  const [scroll, setScroll] = useState("paper");

  const handleClickOpen = (scrollType) => () => {
    setOpen(true);
    setScroll(scrollType);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleSubmit = (values) => {
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/PriceGroup/Update`, {
      method: "PUT",
      body: JSON.stringify({
        Id: values.Id,
        Code: values.Code.trim(),
        Name: values.Name.trim(),
        Description: values.Description?.trim() || null,
        IsActive: values.IsActive,
      }),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.statusCode == 200) {
          toast.success(data.message);
          setOpen(false);
          fetchItems();
        } else {
          toast.error(data.message);
        }
      })
      .catch((error) => {
        toast.error(error.message || "Price Group update failed. Please try again.");
      });
  };

  return (
    <>
      <Tooltip title="Edit" placement="top">
        <IconButton onClick={handleClickOpen("paper")} aria-label="edit" size="small">
          <BorderColorIcon color="primary" fontSize="inherit" />
        </IconButton>
      </Tooltip>
      <Dialog
        open={open}
        onClose={handleClose}
        scroll={scroll}
        aria-labelledby="scroll-dialog-title"
        maxWidth="sm"
        fullWidth
      >
        <div className="bg-black">
          <DialogTitle id="scroll-dialog-title">Edit Price Group</DialogTitle>
          <DialogContent>
            <Formik
              initialValues={{
                Id: item.id || 0,
                Code: item.code || "",
                Name: item.name || "",
                Description: item.description || "",
                IsActive: item.isActive || false,
              }}
              validationSchema={validationSchema}
              onSubmit={handleSubmit}
              enableReinitialize
            >
              {({ errors, touched, values, setFieldValue }) => (
                <Form>
                  <Grid container spacing={2} sx={{ mt: 1 }}>
                    <Grid item xs={12}>
                      <Typography component="label" sx={{ fontWeight: "500", fontSize: "14px", mb: "10px", display: "block" }}>
                        Code
                      </Typography>
                      <TextField
                        fullWidth
                        name="Code"
                        value={values.Code}
                        disabled
                        helperText="Code is generated automatically and cannot be changed."
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography component="label" sx={{ fontWeight: "500", fontSize: "14px", mb: "10px", display: "block" }}>
                        Name
                      </Typography>
                      <Field
                        as={TextField}
                        fullWidth
                        name="Name"
                        placeholder="Enter name"
                        error={touched.Name && Boolean(errors.Name)}
                        helperText={touched.Name && errors.Name}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography component="label" sx={{ fontWeight: "500", fontSize: "14px", mb: "10px", display: "block" }}>
                        Description
                      </Typography>
                      <Field
                        as={TextField}
                        fullWidth
                        name="Description"
                        placeholder="Enter description"
                        multiline
                        minRows={2}
                        error={touched.Description && Boolean(errors.Description)}
                        helperText={touched.Description && errors.Description}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={values.IsActive}
                            onChange={(e) => setFieldValue("IsActive", e.target.checked)}
                            name="IsActive"
                          />
                        }
                        label="Active"
                      />
                    </Grid>
                    <Grid item xs={12} sx={{ mt: 2 }}>
                      <Box display="flex" gap={1} justifyContent="flex-end">
                        <Button onClick={handleClose} color="inherit">
                          Cancel
                        </Button>
                        <Button type="submit" variant="contained" color="primary">
                          Update
                        </Button>
                      </Box>
                    </Grid>
                  </Grid>
                </Form>
              )}
            </Formik>
          </DialogContent>
        </div>
      </Dialog>
    </>
  );
}
