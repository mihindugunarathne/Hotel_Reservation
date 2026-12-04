import React, { useEffect, useState } from "react";
import { TextField, Typography, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import {
  POS_BLUE,
  POS_INK,
  posHeaderAddButtonSx,
  posModalPaperSx,
  posOutlinedButtonSx,
  posPrimaryButtonSx,
} from "@/utils/hotel-reservation/posTheme";
import { Form, Formik } from "formik";
import * as Yup from "yup";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";
import PhysicalRoomFormFields, { buildPhysicalRoomPayload } from "@/components/hotel-reservation/PhysicalRoomFormFields";

const schema = Yup.object({
  PropertyId: Yup.string().required("Property is required").test("pid", "Property is required", (v) => !!v && Number(v) > 0),
  RoomTypeId: Yup.string().required("Room type is required").test("rt", "Room type is required", (v) => !!v && Number(v) > 0),
  RoomNumber: Yup.string().trim().required("Room number is required").max(32),
});

const emptyValues = (propertyId) => ({
  PropertyId: propertyId ? String(propertyId) : "",
  AccommodationUnitId: "",
  AccommodationUnitName: "",
  AccommodationUnitTypeName: "",
  RoomTypeId: "",
  RoomNumber: "",
  Floor: "",
  AmenityIds: [],
  IsActive: true,
});

export default function AddPhysicalRoom({
  fetchItems,
  defaultPropertyId,
  propertyOptions,
  roomTypeOptions,
  lockProperty,
  triggerVariant = "text",
}) {
  const [open, setOpen] = useState(false);
  const [properties, setProperties] = useState(propertyOptions || []);
  const [roomTypes, setRoomTypes] = useState(roomTypeOptions || []);

  useEffect(() => {
    if (propertyOptions?.length) setProperties(propertyOptions);
    if (roomTypeOptions?.length) setRoomTypes(roomTypeOptions);
  }, [propertyOptions, roomTypeOptions]);

  useEffect(() => {
    if (!open || (properties.length && roomTypes.length)) return;
    const token = localStorage.getItem("token");
    const hdr = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${BASE_URL}/HotelReservationProperty/GetActiveProperties`, { headers: hdr }).then((r) => r.json()),
      fetch(`${BASE_URL}/HotelReservationRoomType/GetActiveRoomTypes`, { headers: hdr }).then((r) => r.json()),
    ]).then(([p, rt]) => {
      if (!propertyOptions?.length) setProperties(p.result || p.Result || []);
      if (!roomTypeOptions?.length) setRoomTypes(rt.result || rt.Result || []);
    });
  }, [open, properties.length, roomTypes.length, propertyOptions, roomTypeOptions]);

  const initialPropertyId = defaultPropertyId ? String(defaultPropertyId) : "";

  return (
    <>
      <Button
        variant={triggerVariant === "outlined" ? "contained" : "text"}
        startIcon={<AddIcon />}
        onClick={() => setOpen(true)}
        sx={triggerVariant === "outlined" ? posHeaderAddButtonSx : { fontWeight: 800, textTransform: "none", color: POS_BLUE }}
      >
        Add room
      </Button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box sx={posModalPaperSx}>
          <Formik
            enableReinitialize
            initialValues={emptyValues(initialPropertyId)}
            validationSchema={schema}
            onSubmit={(values, { setSubmitting }) => {
              const token = localStorage.getItem("token");
              fetch(`${BASE_URL}/HotelReservationPhysicalRoom/CreatePhysicalRoom`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify(buildPhysicalRoomPayload(values)),
              })
                .then((r) => r.json())
                .then((d) => {
                  if (d.statusCode === 200 || d.statusCode === "SUCCESS") {
                    toast.success("Room created");
                    setOpen(false);
                    fetchItems?.();
                  } else toast.error(d.message || "Failed");
                })
                .finally(() => setSubmitting(false));
            }}
          >
            {({ values, setFieldValue, errors, touched, isSubmitting }) => (
              <Form>
                <Box display="flex" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                  <Typography variant="h6" fontWeight={800} sx={{ color: POS_INK }}>
                    Add physical room
                  </Typography>
                  <IconButton aria-label="Close" onClick={() => setOpen(false)} size="small">
                    <CloseIcon />
                  </IconButton>
                </Box>
                {lockProperty && defaultPropertyId ? (
                  <TextField
                    fullWidth
                    size="small"
                    margin="dense"
                    label="Property"
                    value={
                      properties.find((p) => Number(p.id) === Number(defaultPropertyId))?.name
                      || propertyOptions?.[0]?.name
                      || ""
                    }
                    disabled
                    InputLabelProps={{ shrink: true }}
                    sx={{ mb: 1 }}
                  />
                ) : null}
                <PhysicalRoomFormFields
                  values={values}
                  setFieldValue={setFieldValue}
                  errors={errors}
                  touched={touched}
                  properties={properties}
                  roomTypes={roomTypes}
                  lockProperty={lockProperty}
                  defaultPropertyId={defaultPropertyId}
                  hideProperty={lockProperty}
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