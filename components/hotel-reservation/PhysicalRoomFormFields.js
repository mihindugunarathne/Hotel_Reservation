import React from "react";
import {
  Box,
  Checkbox,
  Chip,
  FormControlLabel,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";

const selectLabelProps = { shrink: true };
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
        <TextField
          select
          fullWidth
          size="small"
          margin="dense"
          label="Property"
          value={values.PropertyId}
          onChange={(e) => handlePropertyChange(e.target.value)}
          error={touched.PropertyId && Boolean(errors.PropertyId)}
          disabled={lockProperty && !!defaultPropertyId}
          InputLabelProps={selectLabelProps}
        >
          <MenuItem value="" disabled>
            Select property
          </MenuItem>
          {properties.map((p) => (
            <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>
          ))}
        </TextField>
      )}

      <TextField
        select
        fullWidth
        size="small"
        margin="dense"
        label="Accommodation unit"
        value={values.AccommodationUnitId ?? UNASSIGNED}
        disabled={!values.PropertyId}
        onChange={(e) => {
          const next = e.target.value;
          setFieldValue("AccommodationUnitId", next);
          const picked = units.find((u) => String(u.id) === String(next));
          setFieldValue("AccommodationUnitName", picked?.name || "");
          setFieldValue("AccommodationUnitTypeName", picked?.propertyTypeName || "");
        }}
        InputLabelProps={selectLabelProps}
        SelectProps={{
          displayEmpty: true,
          renderValue: (selected) => {
            if (!selected) return "\u00a0";
            const picked = units.find((u) => String(u.id) === String(selected));
            if (picked) {
              const label = formatAccommodationUnitOption(picked);
              return picked.isActive === false ? `${label} — inactive` : label;
            }
            const typeName = values.AccommodationUnitTypeName || "";
            return typeName
              ? `${values.AccommodationUnitName || `Unit #${selected}`} · ${typeName}`
              : (values.AccommodationUnitName || `Unit #${selected}`);
          },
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
      </TextField>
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

      <TextField
        select
        fullWidth
        size="small"
        margin="dense"
        label="Room type"
        value={values.RoomTypeId}
        onChange={(e) => setFieldValue("RoomTypeId", e.target.value)}
        error={touched.RoomTypeId && Boolean(errors.RoomTypeId)}
        InputLabelProps={selectLabelProps}
      >
        <MenuItem value="" disabled>
          Select type
        </MenuItem>
        {roomTypes.map((rt) => (
          <MenuItem key={rt.id} value={String(rt.id)}>
            {rt.name}
            {rt.maxOccupancy != null ? ` (max ${rt.maxOccupancy})` : ""}
          </MenuItem>
        ))}
      </TextField>

      <Field
        as={TextField}
        fullWidth
        size="small"
        name="RoomNumber"
        label="Room number / name"
        margin="dense"
      />
      <Field as={TextField} fullWidth size="small" name="Floor" label="Floor (optional)" margin="dense" />

      <TextField
        select
        fullWidth
        size="small"
        margin="dense"
        label="Room amenities"
        value={amenityValue}
        disabled={amenitiesStatus === "loading" && amenities.length === 0}
        onChange={(e) => {
          const next = (e.target.value || []).map((x) => Number(x));
          setFieldValue("AmenityIds", next);
        }}
        InputLabelProps={selectLabelProps}
        SelectProps={{
          multiple: true,
          renderValue: (selected) => {
            if (!(selected || []).length) return "\u00a0";
            return (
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
              </Box>
            );
          },
        }}
      >
        {amenities.map((a) => (
          <MenuItem key={a.id} value={String(a.id)}>{amenityOptionLabel(a)}</MenuItem>
        ))}
      </TextField>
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