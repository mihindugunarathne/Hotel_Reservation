import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import styles from "@/styles/PageTitle.module.css";
import Link from "next/link";
import {
  Box, Button, Checkbox, Chip, CircularProgress, FormControl, FormControlLabel, InputLabel, MenuItem, Select, Tab, Tabs, TextField, Typography,
  Table, TableBody, TableCell, TableHead, TableRow, Paper,
} from "@mui/material";
import { ToastContainer, toast } from "react-toastify";
import BASE_URL from "Base/api";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import { CATEGORY, PRICING_MODE, RATE_KIND, RATE_KIND_LABEL, RATE_UNIT, RATE_UNIT_LABEL } from "@/utils/hotel-reservation/constants";
import AddPhysicalRoom from "../rooms/create";
import EditPhysicalRoom from "../rooms/edit";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import PropertyUnitsTab from "./PropertyUnitsTab";
import { formatAccommodationUnitTableCell } from "@/utils/hotel-reservation/formatAccommodationUnit";

const emptyRoom = () => ({ RoomTypeId: "", Quantity: 1 });
const emptyRate = () => ({ RateUnit: RATE_UNIT.Daily, MealPlanId: "", MinUnits: 1, Price: "", IsActive: true });
const emptyPropertyRoomRate = () => ({
  RoomTypeId: "",
  MealPlanId: "",
  Price: "",
  ValidFrom: "",
  ValidTo: "",
  RateKind: RATE_KIND.Standard,
  Priority: 0,
  IsActive: true,
});

export default function HotelReservationPropertyEdit() {
  const router = useRouter();
  const id = router.query.id ? Number(router.query.id) : null;
  const { navigate, create, update, remove, permissionsLoading } = IsPermissionEnabled(CATEGORY.property);
  const [tab, setTab] = useState(0);
  const [roomTypes, setRoomTypes] = useState([]);
  const [mealPlans, setMealPlans] = useState([]);
  const [form, setForm] = useState({
    Name: "",
    Code: "",
    Description: "",
    ContactPhone: "",
    ContactEmail: "",
    Address: "",
    DefaultCheckInTime: "",
    DefaultCheckOutTime: "",
    PricingMode: PRICING_MODE.SumOfRooms,
    DisplayOrder: 0,
    IsActive: false,
  });
  const [rooms, setRooms] = useState([emptyRoom()]);
  const [physicalRooms, setPhysicalRooms] = useState([]);
  const [rates, setRates] = useState([emptyRate()]);
  const [propertyRoomRates, setPropertyRoomRates] = useState([emptyPropertyRoomRate()]);
  const [unitsRefreshToken, setUnitsRefreshToken] = useState(0);
  const [localPropertyId, setLocalPropertyId] = useState(null);
  const [tabSaving, setTabSaving] = useState(false);

  const propertyId = id || localPropertyId;

  useEffect(() => {
    if (!navigate) return;
    const token = localStorage.getItem("token");
    const hdr = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${BASE_URL}/HotelReservationRoomType/GetActiveRoomTypes`, { headers: hdr }).then((r) => r.json()),
      fetch(`${BASE_URL}/HotelReservationMealPlan/GetActiveMealPlans`, { headers: hdr }).then((r) => r.json()),
    ]).then(([rt, mp]) => {
      setRoomTypes(rt.result || rt.Result || []);
      setMealPlans(mp.result || mp.Result || []);
    });
  }, [navigate]);

  useEffect(() => {
    if (!propertyId || !navigate) return;
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/HotelReservationProperty/GetPropertyById?id=${propertyId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        const p = d.result || d.Result;
        if (!p) return;
        setForm({
          Name: p.name,
          Code: p.code || "",
          Description: p.description || "",
          ContactPhone: p.contactPhone || "",
          ContactEmail: p.contactEmail || "",
          Address: p.address || "",
          DefaultCheckInTime: p.defaultCheckInTime || "",
          DefaultCheckOutTime: p.defaultCheckOutTime || "",
          PricingMode: p.pricingMode,
          DisplayOrder: p.displayOrder,
          IsActive: p.isActive,
        });
        setRooms(p.rooms?.length ? p.rooms.map((r) => ({ RoomTypeId: r.roomTypeId, Quantity: r.quantity })) : [emptyRoom()]);
      });
    fetch(`${BASE_URL}/HotelReservationPhysicalRoom/GetPhysicalRoomsByProperty?propertyId=${propertyId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setPhysicalRooms(d.result || d.Result || []));
    fetch(`${BASE_URL}/HotelReservationProperty/GetPropertyRates?propertyId=${propertyId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        const rows = d.result || d.Result || [];
        setRates(rows.length ? rows.map((x) => ({ RateUnit: x.rateUnit, MealPlanId: x.mealPlanId, MinUnits: x.minUnits, Price: x.price, IsActive: x.isActive })) : [emptyRate()]);
      });
    fetch(`${BASE_URL}/HotelReservationProperty/GetPropertyRoomTypeRates?propertyId=${propertyId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        const rows = d.result || d.Result || [];
        setPropertyRoomRates(rows.length ? rows.map((x) => ({
          RoomTypeId: x.roomTypeId,
          MealPlanId: x.mealPlanId,
          Price: x.price,
          ValidFrom: x.validFrom ? String(x.validFrom).slice(0, 10) : "",
          ValidTo: x.validTo ? String(x.validTo).slice(0, 10) : "",
          RateKind: x.rateKind,
          Priority: x.priority ?? 0,
          IsActive: x.isActive,
        })) : [emptyPropertyRoomRate()]);
      });
  }, [propertyId, navigate]);

  if (permissionsLoading) {
    return (
      <>
        <ToastContainer />
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      </>
    );
  }

  if (!navigate) return <AccessDenied />;
  if (!create && !id) return <AccessDenied />;
  if (id && !update) return <AccessDenied />;

  const buildDetailsPayload = () => ({
    ...form,
    DisplayOrder: Number(form.DisplayOrder) || 0,
    Code: form.Code || null,
    Description: form.Description || null,
    ContactPhone: form.ContactPhone || null,
    ContactEmail: form.ContactEmail || null,
    Address: form.Address || null,
    DefaultCheckInTime: form.DefaultCheckInTime || null,
    DefaultCheckOutTime: form.DefaultCheckOutTime || null,
  });

  const persistDetails = (silent) => {
    if (!String(form.Name || "").trim()) {
      if (!silent) toast.error("Property name is required.");
      return Promise.reject(new Error("validation"));
    }
    const token = localStorage.getItem("token");
    const payload = buildDetailsPayload();
    const pid = propertyId;
    const url = pid ? `${BASE_URL}/HotelReservationProperty/UpdateProperty` : `${BASE_URL}/HotelReservationProperty/CreateProperty`;
    const body = pid ? { ...payload, Id: pid } : payload;
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
      .then((r) => r.json())
      .then((d) => {
        if (d.statusCode === 200 || d.statusCode === "SUCCESS") {
          if (!silent) toast.success("Saved");
          const newId = pid || d.result?.id || d.Result?.id;
          if (newId && !pid) {
            setLocalPropertyId(newId);
            router.replace(`/hotel-reservation/properties/edit/?id=${newId}`, undefined, { shallow: true });
          }
          return newId;
        }
        toast.error(d.message || "Save failed");
        return Promise.reject(new Error(d.message));
      });
  };

  const saveDetails = () => {
    persistDetails(false).catch(() => {});
  };

  const handleTabChange = (_, nextTab) => {
    if (nextTab === 0) {
      setTab(0);
      return;
    }
    const hasName = Boolean(String(form.Name || "").trim());
    if (!propertyId && !hasName) {
      setTab(nextTab);
      return;
    }
    if (propertyId) {
      if (tab === 0) {
        setTabSaving(true);
        persistDetails(true)
          .then(() => setTab(nextTab))
          .catch(() => {})
          .finally(() => setTabSaving(false));
      } else {
        setTab(nextTab);
      }
      return;
    }
    setTabSaving(true);
    persistDetails(true)
      .then(() => setTab(nextTab))
      .catch(() => {})
      .finally(() => setTabSaving(false));
  };

  const saveRooms = () => {
    if (!id) { toast.error("Save property details first"); return; }
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/HotelReservationProperty/SavePropertyRooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        PropertyId: id,
        Rooms: rooms.filter((r) => r.RoomTypeId).map((r) => ({ RoomTypeId: Number(r.RoomTypeId), Quantity: Number(r.Quantity) || 1 })),
      }),
    }).then((r) => r.json()).then((d) => d.statusCode === 200 || d.statusCode === "SUCCESS" ? toast.success("Rooms saved") : toast.error(d.message));
  };

  const reloadPhysicalRooms = () => {
    if (!propertyId) return;
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/HotelReservationPhysicalRoom/GetPhysicalRoomsByProperty?propertyId=${propertyId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setPhysicalRooms(d.result || d.Result || []));
    setUnitsRefreshToken((t) => t + 1);
  };

  const savePropertyRoomRates = () => {
    if (!id) return;
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/HotelReservationProperty/SavePropertyRoomTypeRates`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        PropertyId: id,
        Rates: propertyRoomRates.filter((r) => r.RoomTypeId && r.MealPlanId && r.Price !== "").map((r) => ({
          RoomTypeId: Number(r.RoomTypeId),
          MealPlanId: Number(r.MealPlanId),
          Price: Number(r.Price),
          ValidFrom: r.ValidFrom || null,
          ValidTo: r.ValidTo || null,
          RateKind: Number(r.RateKind),
          Priority: Number(r.Priority) || 0,
          IsActive: r.IsActive !== false,
        })),
      }),
    }).then((r) => r.json()).then((d) => d.statusCode === 200 || d.statusCode === "SUCCESS" ? toast.success("Nightly rates saved") : toast.error(d.message));
  };

  const savePropertyRates = () => {
    if (!id) return;
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/HotelReservationProperty/SavePropertyRates`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        PropertyId: id,
        Rates: rates.filter((r) => r.MealPlanId && r.Price !== "").map((r) => ({
          RateUnit: Number(r.RateUnit), MealPlanId: Number(r.MealPlanId), MinUnits: Number(r.MinUnits) || 1, Price: Number(r.Price), IsActive: true,
        })),
      }),
    }).then((r) => r.json()).then((d) => d.statusCode === 200 || d.statusCode === "SUCCESS" ? toast.success("Rates saved") : toast.error(d.message));
  };

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>{id ? "Edit Property" : "New Property"}</h1>
        <ul><li><Link href="/hotel-reservation/properties/">Properties</Link></li><li>{form.Name || "New"}</li></ul>
      </div>
      <Tabs value={tab} onChange={handleTabChange} sx={{ mb: 2 }}>
        <Tab label="Details" />
        <Tab label="Accommodation units" disabled={tabSaving} />
        <Tab label="Rooms" disabled={tabSaving} />
      </Tabs>

      {tab === 0 && (
        <Paper sx={{ p: 2 }}>
          <TextField fullWidth size="small" label="Name" sx={{ mb: 2 }} value={form.Name} onChange={(e) => setForm({ ...form, Name: e.target.value })} />
          <TextField fullWidth size="small" label="Code" sx={{ mb: 2 }} value={form.Code} onChange={(e) => setForm({ ...form, Code: e.target.value })} />
          <TextField fullWidth size="small" label="Description" multiline rows={2} sx={{ mb: 2 }} value={form.Description} onChange={(e) => setForm({ ...form, Description: e.target.value })} />
          <Typography variant="subtitle2" sx={{ mb: 1, mt: 1 }}>Contact &amp; policies</Typography>
          <TextField fullWidth size="small" label="Phone" sx={{ mb: 2 }} value={form.ContactPhone} onChange={(e) => setForm({ ...form, ContactPhone: e.target.value })} />
          <TextField fullWidth size="small" label="Email" type="email" sx={{ mb: 2 }} value={form.ContactEmail} onChange={(e) => setForm({ ...form, ContactEmail: e.target.value })} />
          <TextField fullWidth size="small" label="Address" multiline rows={2} sx={{ mb: 2 }} value={form.Address} onChange={(e) => setForm({ ...form, Address: e.target.value })} />
          <FormControlLabel control={<Checkbox checked={form.IsActive} onChange={(e) => setForm({ ...form, IsActive: e.target.checked })} />} label="Active" />
          <Box mt={2}><Button variant="contained" onClick={saveDetails}>Save details</Button></Box>
        </Paper>
      )}

      {tab === 1 && propertyId ? (
        <Paper sx={{ p: 2 }}>
          <PropertyUnitsTab propertyId={propertyId} canEdit={create || update} refreshToken={unitsRefreshToken} />
        </Paper>
      ) : tab === 1 && !propertyId ? (
        <Paper sx={{ p: 2 }}>
          <Typography color="text.secondary">Save property name on Details, then open this tab again.</Typography>
        </Paper>
      ) : null}

      {tab === 2 && propertyId && (
        <Paper sx={{ p: 2 }}>
          <Box display="flex" justifyContent="flex-end" mb={2}>
            {create ? (
              <AddPhysicalRoom
                fetchItems={reloadPhysicalRooms}
                defaultPropertyId={propertyId}
                propertyOptions={[{ id: propertyId, name: form.Name }]}
                roomTypeOptions={roomTypes}
                lockProperty
              />
            ) : null}
          </Box>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Room</TableCell>
                <TableCell>Accommodation unit</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Floor</TableCell>
                <TableCell>Room amenities</TableCell>
                <TableCell>Max guests</TableCell>
                <TableCell>Active</TableCell>
                <TableCell align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!physicalRooms.length ? (
                <TableRow>
                  <TableCell colSpan={8}>
                    <Typography color="text.secondary">No physical rooms yet.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                physicalRooms.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.roomNumber}</TableCell>
                    <TableCell>
                      {formatAccommodationUnitTableCell(row.accommodationUnitName, row.accommodationUnitTypeName)}
                    </TableCell>
                    <TableCell>{row.roomTypeName}</TableCell>
                    <TableCell>{row.floor || "—"}</TableCell>
                    <TableCell>
                      <Typography variant="body2" noWrap title={row.amenityLabel || ""} sx={{ maxWidth: 220 }}>
                        {row.amenityLabel || "—"}
                      </Typography>
                    </TableCell>
                    <TableCell>{row.maxOccupancy ?? "—"}</TableCell>
                    <TableCell>
                      <Chip size="small" label={row.isActive ? "Yes" : "No"} color={row.isActive ? "success" : "default"} />
                    </TableCell>
                    <TableCell align="right">
                      {update ? (
                        <EditPhysicalRoom item={row} fetchItems={reloadPhysicalRooms} roomTypeOptions={roomTypes} lockProperty />
                      ) : null}
                      {remove ? (
                        <DeleteConfirmationById
                          id={row.id}
                          controller="HotelReservationPhysicalRoom/DeletePhysicalRoom"
                          fetchItems={reloadPhysicalRooms}
                        />
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Paper>
      )}
      {tab === 2 && !propertyId ? (
        <Paper sx={{ p: 2 }}>
          <Typography color="text.secondary">Save property name on Details, then open this tab again.</Typography>
        </Paper>
      ) : null}


    </>
  );
}
