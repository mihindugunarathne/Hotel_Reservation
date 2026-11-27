import React, { useEffect, useState } from "react";
import { Checkbox, FormControlLabel, FormGroup, Typography } from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import { Field, Form, Formik } from "formik";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";

const style = { position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: 520, bgcolor: "background.paper", boxShadow: 24, p: 2, maxHeight: "90vh", overflow: "auto" };

export default function AddMealPlan({ fetchItems }) {
  const [open, setOpen] = useState(false);
  const [meals, setMeals] = useState([]);
  const [mealIds, setMealIds] = useState([]);

  useEffect(() => {
    if (!open) return;
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/HotelReservationMeal/GetActiveMeals`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json()).then((d) => setMeals(d.result || d.Result || []));
  }, [open]);

  const toggleMeal = (id) => setMealIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <>
      <Button variant="outlined" onClick={() => { setMealIds([]); setOpen(true); }}>+ add new</Button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box sx={style} className="bg-black">
          <Formik initialValues={{ Name: "", Code: "", Description: "", DisplayOrder: 1, IsActive: true }} onSubmit={(values) => {
            const token = localStorage.getItem("token");
            fetch(`${BASE_URL}/HotelReservationMealPlan/CreateMealPlan`, {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ ...values, MealIds: mealIds, Code: values.Code || null, Description: values.Description || null }),
            }).then((r) => r.json()).then((d) => { if (d.statusCode === 200 || d.statusCode === "SUCCESS") { toast.success("Created"); setOpen(false); fetchItems?.(); } else toast.error(d.message); });
          }}>
            {({ values, setFieldValue }) => (
              <Form>
                <Typography variant="h6">Add Meal Plan</Typography>
                <Field as={TextField} fullWidth size="small" name="Name" label="Name" margin="dense" />
                <Field as={TextField} fullWidth size="small" name="Code" label="Code" margin="dense" />
                <Field as={TextField} fullWidth size="small" name="Description" label="Description" margin="dense" />
                <Field as={TextField} fullWidth size="small" type="number" name="DisplayOrder" label="Order" margin="dense" />
                <Typography variant="subtitle2" mt={1}>Meals included</Typography>
                <FormGroup>
                  {meals.map((m) => (
                    <FormControlLabel key={m.id} control={<Checkbox checked={mealIds.includes(m.id)} onChange={() => toggleMeal(m.id)} />} label={m.name} />
                  ))}
                </FormGroup>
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