import React, { useEffect, useState } from "react";
import { Typography, IconButton } from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import BorderColorIcon from "@mui/icons-material/BorderColor";
import CloseIcon from "@mui/icons-material/Close";
import {
  POS_INK,
  posModalPaperSx,
  posOutlinedButtonSx,
  posPrimaryButtonSx,
} from "@/utils/hotel-reservation/posTheme";
import { Form, Formik } from "formik";
import Tooltip from "@mui/material/Tooltip";
import * as Yup from "yup";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";
import PhysicalRoomFormFields, { buildPhysicalRoomPayload } from "@/components/hotel-reservation/PhysicalRoomFormFields";

const schema = Yup.object({
  PropertyId: Yup.string().required().test("pid", "Property is required", (v) => !!v && Number(v) > 0),
  RoomTypeId: Yup.string().required().test("rt", "Room type is required", (v) => !!v && Number(v) > 0),
  RoomNumber: Yup.string().trim().required().max(32),
});

function initialFromItem(item) {
  const amenityIds = item.amenityIds || item.AmenityIds || [];
  const labels = {};
  if (item.amenityLabel) {
    String(item.amenityLabel).split(",").forEach((part, i) => {
      const id = amenityIds[i];
      if (id) labels[id] = part.trim();
    });
  }
  return {
    PropertyId: String(item.propertyId ?? ""),
    AccommodationUnitId: item.accommodationUnitId ? String(item.accommodationUnitId) : "",
    AccommodationUnitName: item.accommodationUnitName || "",
    AccommodationUnitTypeName: item.accommodationUnitTypeName || "",
    RoomTypeId: String(item.roomTypeId ?? ""),
    RoomNumber: item.roomNumber || "",
    Floor: item.floor || "",
    AmenityIds: [...amenityIds],
    AmenityLabels: labels,
    IsActive: item.isActive !== false,
  };
}

export default function EditPhysicalRoom({
  item,
  fetchItems,
  roomTypeOptions,
  propertyOptions,
  lockProperty,
  touchTargets = false,
}) {
  const [open, setOpen] = useState(false);
  const [roomTypes, setRoomTypes] = useState(roomTypeOptions || []);
  const [properties, setProperties] = useState(propertyOptions || []);
  const [detail, setDetail] = useState(item);

  useEffect(() => {
    if (roomTypeOptions?.length) setRoomTypes(roomTypeOptions);
  }, [roomTypeOptions]);

  useEffect(() => {
    if (propertyOptions?.length) setProperties(propertyOptions);
  }, [propertyOptions]);

  useEffect(() => {
    if (!open) return;
    if (roomTypes.length && (lockProperty || properties.length)) return;
    const token = localStorage.getItem("token");
    const hdr = { Authorization: `Bearer ${token}` };
    const tasks = [];
    if (!roomTypes.length && !roomTypeOptions?.length) {
      tasks.push(
        fetch(`${BASE_URL}/HotelReservationRoomType/GetActiveRoomTypes`, { headers: hdr })
          .then((r) => r.json())
          .then((rt) => setRoomTypes(rt.result || rt.Result || [])),
      );
    }
    if (!lockProperty && !properties.length && !propertyOptions?.length) {
      tasks.push(
        fetch(`${BASE_URL}/HotelReservationProperty/GetActiveProperties`, { headers: hdr })
          .then((r) => r.json())
          .then((p) => setProperties(p.result || p.Result || [])),
      );
    }
    Promise.all(tasks);
  }, [open, roomTypes.length, roomTypeOptions, lockProperty, properties.length, propertyOptions]);

  useEffect(() => {
    if (!open) return;
    setDetail(item);
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/HotelReservationPhysicalRoom/GetPhysicalRoomsByProperty?propertyId=${item.propertyId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        const rows = d.result || d.Result || [];
        const full = rows.find((x) => x.id === item.id);
        if (full) setDetail(full);
      })
      .catch(() => {});
  }, [open, item]);

  const handleSubmit = (values, { setSubmitting }) => {
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/HotelReservationPhysicalRoom/UpdatePhysicalRoom`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(buildPhysicalRoomPayload(values, item.id)),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.statusCode === 200 || data.statusCode === "SUCCESS") {
          toast.success("Updated");
          setOpen(false);
          fetchItems?.();
        } else toast.error(data.message || "Failed");
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <>
      <Tooltip title="Edit">
        <IconButton
          size={touchTargets ? "medium" : "small"}
          onClick={() => setOpen(true)}
          sx={touchTargets ? { width: 40, height: 40 } : {}}
        >
          <BorderColorIcon sx={{ color: "#2563EB" }} fontSize="inherit" />
        </IconButton>
      </Tooltip>
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box sx={posModalPaperSx}>
          <Formik
            enableReinitialize
            initialValues={initialFromItem(detail)}
            validationSchema={schema}
            onSubmit={handleSubmit}
          >
            {({ values, setFieldValue, errors, touched, isSubmitting }) => (
              <Form>
                <Box display="flex" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                  <Typography variant="h6" fontWeight={800} sx={{ color: POS_INK }}>
                    Edit room {detail.roomNumber}
                  </Typography>
                  <IconButton aria-label="Close" onClick={() => setOpen(false)} size="small">
                    <CloseIcon />
                  </IconButton>
                </Box>
                {lockProperty ? (
                  <TextField
                    fullWidth
                    size="small"
                    margin="dense"
                    label="Property"
                    value={detail.propertyName || `Property #${detail.propertyId}`}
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
                  properties={
                    lockProperty
                      ? [{ id: detail.propertyId, name: detail.propertyName }]
                      : properties
                  }
                  roomTypes={roomTypes}
                  lockProperty={lockProperty}
                  defaultPropertyId={detail.propertyId}
                  preserveUnitId={values.AccommodationUnitId || detail.accommodationUnitId}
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