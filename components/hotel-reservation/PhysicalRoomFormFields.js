import React from "react";
import {
  Box,
  Checkbox,
  Chip,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import { Field } from "formik";
import { usePhysicalRoomLookups } from "@/utils/hotel-reservation/usePhysicalRoomLookups";
import { amenityOptionLabel } from "@/utils/hotel-reservation/fetchAmenities";
import { formatAccommodationUnitOption } from "@/utils/hotel-reservation/formatAccommodationUnit";

const UNASSIGNED = "";

export default function PhysicalRoomFormFields({
  values,
  setFieldValue,
  errors,
  touched,
  properties,
  roomTypes,
  lockProperty,
  defaultPropertyId,
  preserveUnitId,
  onPropertyChange,
  hideProperty,
}) {
  const { units, amenities, unitsStatus, amenitiesStatus, unitBelongsToProperty } = usePhysicalRoomLookups(
    values.PropertyId,
    {
      preserveUnitId: preserveUnitId || values.AccommodationUnitId,
      includeAmenityIds: values.AmenityIds,
    },
  );

  const handlePropertyChange = (nextPropertyId) => {
    const prev = values.PropertyId;
    setFieldValue("PropertyId", nextPropertyId);
    if (prev && prev !== nextPropertyId) {
      setFieldValue("AccommodationUnitId", UNASSIGNED);
      setFieldValue("AccommodationUnitName", "");
      setFieldValue("AccommodationUnitTypeName", "");
    }
    onPropertyChange?.(nextPropertyId);
  };

  React.useEffect(() => {
    if (unitsStatus !== "success") return;
    const unitId = values.AccommodationUnitId;
    if (!unitId) return;
    if (!unitBelongsToProperty(unitId)) {
      setFieldValue("AccommodationUnitId", UNASSIGNED);
    }
  }, [unitsStatus, unitBelongsToProperty, values.AccommodationUnitId, setFieldValue]);

  const amenityValue = Array.isArray(values.AmenityIds) ? values.AmenityIds.map(String) : [];

  return (
    <>
      {hideProperty ? null : (
        <FormControl fullWidth size="small" margin="dense" disabled={lockProperty && !!defaultPropertyId}>
          <InputLabel id="physical-room-property-label" shrink>Property</InputLabel>
          <Select
            labelId="physical-room-property-label"
            value={values.PropertyId}
            label="Property"
            onChange={(e) => handlePropertyChange(e.target.value)}
            error={touched.PropertyId && Boolean(errors.PropertyId)}
          >
            <MenuItem value="">Select property</MenuItem>
            {properties.map((p) => (
              <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>
            ))}
          </Select>
        </FormControl>
      )}

      <FormControl fullWidth size="small" margin="dense" disabled={!values.PropertyId}>
        <InputLabel id="physical-room-unit-label" shrink>Accommodation unit</InputLabel>
        <Select
          labelId="physical-room-unit-label"
          value={values.AccommodationUnitId ?? UNASSIGNED}
          label="Accommodation unit"
          onChange={(e) => {
            const next = e.target.value;
            setFieldValue("AccommodationUnitId", next);
            const picked = units.find((u) => String(u.id) === String(next));
            setFieldValue("AccommodationUnitName", picked?.name || "");
            setFieldValue("AccommodationUnitTypeName", picked?.propertyTypeName || "");
          }}
          displayEmpty
          renderValue={(selected) => {
            if (!selected) return "No unit / unassigned";
            const picked = units.find((u) => String(u.id) === String(selected));
            if (picked) {
              const label = formatAccommodationUnitOption(picked);
              return picked.isActive === false ? `${label} — inactive` : label;
            }
            const typeName = values.AccommodationUnitTypeName || "";
            return typeName
              ? `${values.AccommodationUnitName || `Unit #${selected}`} · ${typeName}`
              : (values.AccommodationUnitName || `Unit #${selected}`);
          }}
        >
          <MenuItem value={UNASSIGNED}>No unit / unassigned</MenuItem>
          {values.AccommodationUnitId
          && !units.some((u) => String(u.id) === String(values.AccommodationUnitId)) ? (
            <MenuItem value={String(values.AccommodationUnitId)}>
              {formatAccommodationUnitOption({ name: values.AccommodationUnitName, propertyTypeName: values.AccommodationUnitTypeName })
                || `Unit #${values.AccommodationUnitId}`}
            </MenuItem>
            ) : null}
          {units.map((u) => (
            <MenuItem key={u.id} value={String(u.id)}>
              {formatAccommodationUnitOption(u)}
              {u.code ? ` (${u.code})` : ""}
              {u.isActive === false ? " — inactive" : ""}
            </MenuItem>
          ))}
        </Select>
        {unitsStatus === "error" ? (
          <Typography variant="caption" color="error" sx={{ mt: 0.5, display: "block" }}>
            Could not load units. Save is still available; the list may be incomplete.
          </Typography>
        ) : null}
        {unitsStatus === "loading" ? (
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
            Loading units…
          </Typography>
        ) : null}
        {unitsStatus === "success" && values.PropertyId && units.length === 0 ? (
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
            No accommodation units on this property. Rooms can stay unassigned.
          </Typography>
        ) : null}
        {values.AccommodationUnitId ? (
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
            Unit type: {values.AccommodationUnitTypeName
              || units.find((u) => String(u.id) === String(values.AccommodationUnitId))?.propertyTypeName
              || "—"}
          </Typography>
        ) : null}
      </FormControl>

      <FormControl fullWidth size="small" margin="dense">
        <InputLabel id="physical-room-type-label" shrink>Room type</InputLabel>
        <Select
          labelId="physical-room-type-label"
          value={values.RoomTypeId}
          label="Room type"
          onChange={(e) => setFieldValue("RoomTypeId", e.target.value)}
          error={touched.RoomTypeId && Boolean(errors.RoomTypeId)}
        >
          <MenuItem value="">Select type</MenuItem>
          {roomTypes.map((rt) => (
            <MenuItem key={rt.id} value={String(rt.id)}>
              {rt.name}
              {rt.maxOccupancy != null ? ` (max ${rt.maxOccupancy})` : ""}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <Field
        as={TextField}
        fullWidth
        size="small"
        name="RoomNumber"
        label="Room number / name"
        margin="dense"
        helperText="Must be unique within the property (e.g. A101)"
      />
      <Field as={TextField} fullWidth size="small" name="Floor" label="Floor (optional)" margin="dense" />

      <FormControl fullWidth size="small" margin="dense" disabled={amenitiesStatus === "loading" && amenities.length === 0}>
        <InputLabel id="physical-room-amenities-label" shrink>Room amenities</InputLabel>
        <Select
          labelId="physical-room-amenities-label"
          multiple
          label="Room amenities"
          value={amenityValue}
          onChange={(e) => {
            const next = (e.target.value || []).map((x) => Number(x));
            setFieldValue("AmenityIds", next);
          }}
          renderValue={(selected) => (
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
              {(selected || []).map((id) => {
                const row = amenities.find((a) => String(a.id) === String(id));
                const label = row
                  ? amenityOptionLabel(row)
                  : (values.AmenityLabels?.[id] || id);
                return (
                  <Chip
                    key={id}
                    size="small"
                    label={label}
                    onDelete={() => {
                      const next = amenityValue
                        .filter((x) => String(x) !== String(id))
                        .map((x) => Number(x));
                      setFieldValue("AmenityIds", next);
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                  />
                );
              })}
              {(selected || []).length === 0 ? (
                <Typography variant="body2" color="text.secondary">None selected</Typography>
              ) : null}
            </Box>
          )}
        >
          {amenities.map((a) => (
            <MenuItem key={a.id} value={String(a.id)}>{amenityOptionLabel(a)}</MenuItem>
          ))}
        </Select>
        {amenitiesStatus === "error" ? (
          <Typography variant="caption" color="error" sx={{ mt: 0.5, display: "block" }}>
            Could not load amenity options.
          </Typography>
        ) : null}
        {amenitiesStatus === "loading" && amenities.length === 0 ? (
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
            Loading amenities…
          </Typography>
        ) : null}
      </FormControl>

      <FormControlLabel
        control={
          <Checkbox
            checked={values.IsActive}
            onChange={() => setFieldValue("IsActive", !values.IsActive)}
          />
        }
        label="Active"
      />
    </>
  );
}

export function buildPhysicalRoomPayload(values, id) {
  const unitRaw = values.AccommodationUnitId;
  const payload = {
    PropertyId: Number(values.PropertyId),
    RoomTypeId: Number(values.RoomTypeId),
    RoomNumber: values.RoomNumber.trim(),
    Floor: values.Floor?.trim() || null,
    IsActive: values.IsActive,
    AccommodationUnitId: unitRaw && Number(unitRaw) > 0 ? Number(unitRaw) : null,
    AmenityIds: (values.AmenityIds || []).filter((x) => x > 0),
  };
  if (id) payload.Id = id;
  return payload;
}