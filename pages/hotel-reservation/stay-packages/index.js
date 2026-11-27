import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import styles from "@/styles/PageTitle.module.css";
import Link from "next/link";
import Grid from "@mui/material/Grid";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";
import {
  Accordion, AccordionDetails, AccordionSummary,
  Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControl, FormControlLabel,
  IconButton, InputLabel, MenuItem, Select, TextField, Tooltip, Typography,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import BorderColorIcon from "@mui/icons-material/BorderColor";
import DeleteIcon from "@mui/icons-material/Delete";
import RemoveRedEyeIcon from "@mui/icons-material/RemoveRedEye";
import { ToastContainer, toast } from "react-toastify";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import BASE_URL from "Base/api";
import { apiOk, money } from "@/utils/hotel-reservation/api";
import { CATEGORY, STAY_PACKAGE_CHARGING, STAY_PACKAGE_CHARGING_LABEL, STAY_PACKAGE_SCOPE, stayPackagePriceLabel } from "@/utils/hotel-reservation/constants";
import { formatFixedSlotDurationHours, formatFixedSlotUsage } from "@/utils/hotel-reservation/fixedSlot";
import { formatAccommodationUnitOption } from "@/utils/hotel-reservation/formatAccommodationUnit";
import IncludedMealsPanel from "@/components/hotel-reservation/IncludedMealsPanel";
import { buildMealInclusionSnapshotFromPackageMenus } from "@/utils/hotel-reservation/packageMealInclusionPreview";

const ALL_UNITS_VALUE = "";

function inventoryOptionsForUnit(unitId) {
  if (unitId) {
    return [
      { value: STAY_PACKAGE_SCOPE.IndividualRoom, label: "Individual rooms" },
      { value: STAY_PACKAGE_SCOPE.WholeUnit, label: "Entire unit" },
    ];
  }
  return [
    { value: STAY_PACKAGE_SCOPE.IndividualRoom, label: "Individual rooms" },
    { value: STAY_PACKAGE_SCOPE.WholeProperty, label: "Entire property" },
  ];
}

function isInventoryValidForUnit(inventoryScope, unitId) {
  const scope = Number(inventoryScope);
  if (unitId) {
    return scope === STAY_PACKAGE_SCOPE.IndividualRoom || scope === STAY_PACKAGE_SCOPE.WholeUnit;
  }
  return scope === STAY_PACKAGE_SCOPE.IndividualRoom || scope === STAY_PACKAGE_SCOPE.WholeProperty;
}

const empty = () => ({
  Id: null,
  Name: "",
  PropertyId: "",
  InventoryScope: STAY_PACKAGE_SCOPE.IndividualRoom,
  RoomTypeId: "",
  AccommodationUnitId: "",
  MealPlanId: "",
  ChargingType: STAY_PACKAGE_CHARGING.Nightly,
  SlotStart: "09:00",
  SlotEnd: "17:00",
  CheckInTime: "14:00",
  CheckOutTime: "11:00",
  PackagePrice: "",
  HourlyRate: "",
  NightlyRate: "",
  MinimumHours: 1,
  ValidFrom: "",
  ValidTo: "",
  SlotEndsNextDay: false,
  MealOptions: [{ Id: null, MealPlanId: "", UnitPrice: "", DisplayOrder: 0, IsActive: true }],
  MealMenus: [],
  DisplayOrder: 0,
  IsActive: true,
});

function clock(value) {
  if (!value) return "";
  return String(value).slice(0, 5);
}

function dateInput(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function activeMealOptionsForRow(item) {
  return (item.mealOptions || []).filter((o) => o.isActive !== false);
}

function pricePreviewLines(item) {
  const opts = activeMealOptionsForRow(item);
  const basis = stayPackagePriceLabel(item);
  if (opts.length) {
    return opts.map((o) => ({
      label: o.mealPlanName || "Meal",
      price: money(o.unitPrice),
      unit: o.priceUnitLabel || basis,
    }));
  }
  const amount = item.packagePrice ?? item.hourlyRate ?? item.nightlyRate;
  return [{
    label: item.priceBasis || basis || "Rate",
    price: money(amount),
    unit: item.priceBasis || basis || "",
  }];
}

export default function HotelReservationStayPackages() {
  const router = useRouter();
  const { navigate, create, update, remove } = IsPermissionEnabled(CATEGORY.stayPackage);
  const { data: list, page, pageSize, search, setSearch, setExtraQuery, fetchData: fetchList } =
    usePaginatedFetch("HotelReservationStayPackage/GetAllStayPackagePaged", "", 10, false, false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty());
  const [properties, setProperties] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [mealPlans, setMealPlans] = useState([]);
  const [mealPlansWithMeals, setMealPlansWithMeals] = useState([]);
  const [mealsMaster, setMealsMaster] = useState([]);
  const [units, setUnits] = useState([]);
  const [unitsStatus, setUnitsStatus] = useState("idle");
  const unitsRequestRef = useRef(0);
  const [pricePreview, setPricePreview] = useState(null);
  const hdr = useMemo(() => ({ Authorization: `Bearer ${typeof window !== "undefined" ? localStorage.getItem("token") : ""}` }), []);

  useEffect(() => {
    if (!navigate) return;
    Promise.all([
      fetch(`${BASE_URL}/HotelReservationProperty/GetActiveProperties`, { headers: hdr }).then((r) => r.json()),
      fetch(`${BASE_URL}/HotelReservationRoomType/GetActiveRoomTypes`, { headers: hdr }).then((r) => r.json()),
      fetch(`${BASE_URL}/HotelReservationMealPlan/GetActiveMealPlans`, { headers: hdr }).then((r) => r.json()),
    ]).then(([p, rt, mp]) => {
      setProperties(p.result || p.Result || []);
      setRoomTypes(rt.result || rt.Result || []);
      setMealPlans(mp.result || mp.Result || []);
    });
  }, [navigate, hdr]);

  useEffect(() => {
    if (!open || !navigate) return;
    Promise.all([
      fetch(`${BASE_URL}/HotelReservationMealPlan/GetActiveMealPlansWithMeals`, { headers: hdr }).then((r) => r.json()),
      fetch(`${BASE_URL}/HotelReservationMeal/GetActiveMeals`, { headers: hdr }).then((r) => r.json()),
    ]).then(([plans, meals]) => {
      setMealPlansWithMeals(plans.result || plans.Result || []);
      setMealsMaster(meals.result || meals.Result || []);
    });
  }, [open, navigate, hdr]);

  const applicableMealIds = useMemo(() => {
    const planIds = new Set(
      (form.MealOptions || [])
        .filter((o) => o.MealPlanId)
        .map((o) => Number(o.MealPlanId)),
    );
    const ids = new Set();
    mealPlansWithMeals
      .filter((p) => planIds.has(p.id))
      .forEach((p) => (p.mealIds || []).forEach((id) => ids.add(Number(id))));
    return [...ids].sort((a, b) => {
      const da = mealsMaster.find((m) => m.id === a)?.displayOrder ?? 0;
      const db = mealsMaster.find((m) => m.id === b)?.displayOrder ?? 0;
      if (da !== db) return da - db;
      const na = mealsMaster.find((m) => m.id === a)?.name || "";
      const nb = mealsMaster.find((m) => m.id === b)?.name || "";
      return na.localeCompare(nb);
    });
  }, [form.MealOptions, mealPlansWithMeals, mealsMaster]);

  const mealMenuDescription = (mealId) => {
    const row = (form.MealMenus || []).find((m) => Number(m.MealId) === Number(mealId));
    return row?.Description ?? "";
  };

  const setMealMenuDescription = (mealId, description) => {
    setForm((f) => {
      const next = [...(f.MealMenus || [])];
      const idx = next.findIndex((m) => Number(m.MealId) === Number(mealId));
      const row = {
        ...(idx >= 0 ? next[idx] : { Id: null, MealId: mealId }),
        MealId: mealId,
        Description: description,
      };
      if (idx >= 0) next[idx] = row;
      else next.push(row);
      return { ...f, MealMenus: next };
    });
  };

  useEffect(() => {
    if (!router.isReady) return;
    const propertyId = router.query.propertyId ? String(router.query.propertyId) : "";
    const extra = propertyId ? { propertyId } : {};
    setExtraQuery(extra);
    fetchList(1, search, pageSize, false, "", extra);
  }, [router.isReady, router.query.propertyId]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const charging = Number(form.ChargingType);
  const individual = Number(form.InventoryScope) === STAY_PACKAGE_SCOPE.IndividualRoom;
  const wholeUnit = Number(form.InventoryScope) === STAY_PACKAGE_SCOPE.WholeUnit;
  const hasProperty = Boolean(form.PropertyId);
  const hasSpecificUnit = Boolean(form.AccommodationUnitId);

  const loadUnitsForProperty = useCallback((propertyId, preserveUnitId) => {
    const pid = Number(propertyId);
    if (!pid) {
      setUnits([]);
      setUnitsStatus("idle");
      return;
    }
    const req = ++unitsRequestRef.current;
    setUnitsStatus("loading");
    fetch(`${BASE_URL}/HotelReservationAccommodationUnit/GetAccommodationUnitsByProperty?propertyId=${pid}`, { headers: hdr })
      .then((r) => r.json())
      .then((d) => {
        if (req !== unitsRequestRef.current) return;
        if (!(d.statusCode === 200 || d.statusCode === "SUCCESS")) {
          setUnitsStatus("error");
          return;
        }
        const rows = d.result || d.Result || [];
        let list = rows.filter((u) => u.isActive !== false);
        const keepId = preserveUnitId ? Number(preserveUnitId) : 0;
        if (keepId > 0 && !list.some((u) => u.id === keepId)) {
          const inactive = rows.find((u) => u.id === keepId);
          if (inactive) list = [...list, inactive];
        }
        list.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || String(a.name).localeCompare(String(b.name)));
        setUnits(list);
        setUnitsStatus("success");
      })
      .catch(() => {
        if (req === unitsRequestRef.current) setUnitsStatus("error");
      });
  }, [hdr]);

  useEffect(() => {
    if (!open) return;
    loadUnitsForProperty(form.PropertyId, form.AccommodationUnitId);
  }, [open, form.PropertyId, form.Id, loadUnitsForProperty]); // eslint-disable-line react-hooks/exhaustive-deps -- preserveUnitId from form when dialog opens

  const unitSelectOptions = useMemo(() => {
    let list = [...units];
    const id = form.AccommodationUnitId ? Number(form.AccommodationUnitId) : 0;
    if (id > 0 && !list.some((u) => u.id === id) && (form.AccommodationUnitName || form.Id)) {
      list = [...list, {
        id,
        name: form.AccommodationUnitName || `Unit #${id}`,
        propertyTypeName: form.AccommodationUnitTypeName || "",
        isActive: false,
      }];
    }
    return list;
  }, [units, form.AccommodationUnitId, form.AccommodationUnitName, form.AccommodationUnitTypeName, form.Id]);

  const inventoryOptions = useMemo(() => {
    const base = inventoryOptionsForUnit(form.AccommodationUnitId);
    const scope = Number(form.InventoryScope);
    if (scope && !base.some((o) => Number(o.value) === scope)) {
      const label = scope === STAY_PACKAGE_SCOPE.WholeUnit
        ? "Entire unit"
        : scope === STAY_PACKAGE_SCOPE.WholeProperty
          ? "Entire property"
          : "Individual rooms";
      return [...base, { value: scope, label: `${label} (current)` }];
    }
    return base;
  }, [form.AccommodationUnitId, form.InventoryScope]);

  const priceLabel = stayPackagePriceLabel({ inventoryScope: form.InventoryScope, chargingType: form.ChargingType });

  const handlePropertyChange = (e) => {
    const nextPropertyId = e.target.value;
    setForm((f) => ({
      ...f,
      PropertyId: nextPropertyId,
      AccommodationUnitId: ALL_UNITS_VALUE,
      AccommodationUnitName: "",
      AccommodationUnitTypeName: "",
      InventoryScope: STAY_PACKAGE_SCOPE.IndividualRoom,
      RoomTypeId: "",
    }));
  };

  const handleUnitChange = (e) => {
    const nextUnitId = e.target.value;
    const picked = unitSelectOptions.find((u) => String(u.id) === String(nextUnitId));
    setForm((f) => {
      const next = {
        ...f,
        AccommodationUnitId: nextUnitId,
        AccommodationUnitName: picked?.name || (nextUnitId ? f.AccommodationUnitName : ""),
        AccommodationUnitTypeName: picked?.propertyTypeName || (nextUnitId ? f.AccommodationUnitTypeName : ""),
      };
      if (!isInventoryValidForUnit(f.InventoryScope, nextUnitId)) {
        next.InventoryScope = STAY_PACKAGE_SCOPE.IndividualRoom;
        next.RoomTypeId = "";
      }
      return next;
    });
  };

  const handleInventoryChange = (e) => {
    const scope = Number(e.target.value);
    setForm((f) => ({
      ...f,
      InventoryScope: e.target.value,
      RoomTypeId: scope === STAY_PACKAGE_SCOPE.IndividualRoom ? f.RoomTypeId : "",
    }));
  };

  const openNew = () => {
    const next = empty();
    if (router.query.propertyId) next.PropertyId = String(router.query.propertyId);
    setForm(next);
    setOpen(true);
  };

  const openEdit = (item) => {
    const scopeRaw = Number(item.inventoryScope) || STAY_PACKAGE_SCOPE.IndividualRoom;
    const unitId = scopeRaw === STAY_PACKAGE_SCOPE.WholeProperty
      ? ALL_UNITS_VALUE
      : (item.accommodationUnitId ? String(item.accommodationUnitId) : ALL_UNITS_VALUE);
    const scope = isInventoryValidForUnit(scopeRaw, unitId) ? scopeRaw : STAY_PACKAGE_SCOPE.IndividualRoom;
    setForm({
      Id: item.id,
      Name: item.name || "",
      PropertyId: String(item.propertyId),
      InventoryScope: scope,
      RoomTypeId: item.roomTypeId ? String(item.roomTypeId) : "",
      AccommodationUnitId: unitId,
      AccommodationUnitName: item.accommodationUnitName || "",
      AccommodationUnitTypeName: item.accommodationUnitPropertyTypeName || item.propertyTypeName || "",
      MealPlanId: item.mealPlanId ? String(item.mealPlanId) : "",
      ChargingType: item.chargingType,
      SlotStart: clock(item.slotStart) || "09:00",
      SlotEnd: clock(item.slotEnd) || "17:00",
      SlotEndsNextDay: !!item.slotEndsNextDay,
      CheckInTime: clock(item.checkInTime) || "14:00",
      CheckOutTime: clock(item.checkOutTime) || "11:00",
      PackagePrice: item.packagePrice ?? "",
      HourlyRate: item.hourlyRate ?? "",
      NightlyRate: item.nightlyRate ?? "",
      MinimumHours: item.minimumHours ?? 1,
      ValidFrom: dateInput(item.validFrom),
      ValidTo: dateInput(item.validTo),
      MealOptions: (item.mealOptions || []).length
        ? item.mealOptions.map((o) => ({
          Id: o.id,
          MealPlanId: String(o.mealPlanId),
          UnitPrice: o.unitPrice ?? "",
          DisplayOrder: o.displayOrder ?? 0,
          IsActive: o.isActive !== false,
        }))
        : [{ Id: null, MealPlanId: "", UnitPrice: "", DisplayOrder: 0, IsActive: true }],
      MealMenus: (item.mealMenus || []).map((m) => ({
        Id: m.id,
        MealId: m.mealId,
        Description: m.description || "",
      })),
      DisplayOrder: item.displayOrder ?? 0,
      IsActive: item.isActive !== false,
    });
    setOpen(true);
  };

  const save = async () => {
    const payload = {
      Id: form.Id,
      Name: form.Name,
      PropertyId: Number(form.PropertyId),
      InventoryScope: Number(form.InventoryScope),
      RoomTypeId: individual ? Number(form.RoomTypeId) : null,
      AccommodationUnitId: (individual || wholeUnit) && form.AccommodationUnitId ? Number(form.AccommodationUnitId) : null,
      MealPlanId: form.MealPlanId ? Number(form.MealPlanId) : null,
      ChargingType: charging,
      SlotStart: charging === STAY_PACKAGE_CHARGING.FixedTimeSlot ? form.SlotStart : null,
      SlotEnd: charging === STAY_PACKAGE_CHARGING.FixedTimeSlot ? form.SlotEnd : null,
      CheckInTime: charging === STAY_PACKAGE_CHARGING.Nightly ? form.CheckInTime : null,
      CheckOutTime: charging === STAY_PACKAGE_CHARGING.Nightly ? form.CheckOutTime : null,
      SlotEndsNextDay: charging === STAY_PACKAGE_CHARGING.FixedTimeSlot && form.SlotEndsNextDay,
      PackagePrice: charging === STAY_PACKAGE_CHARGING.FixedTimeSlot && form.PackagePrice !== "" ? Number(form.PackagePrice) : null,
      HourlyRate: charging === STAY_PACKAGE_CHARGING.Hourly && form.HourlyRate !== "" ? Number(form.HourlyRate) : null,
      NightlyRate: charging === STAY_PACKAGE_CHARGING.Nightly && form.NightlyRate !== "" ? Number(form.NightlyRate) : null,
      MinimumHours: charging === STAY_PACKAGE_CHARGING.Hourly ? Number(form.MinimumHours) || 1 : null,
      ValidFrom: form.ValidFrom || null,
      ValidTo: form.ValidTo || null,
      MealOptions: (form.MealOptions || []).map((o, i) => ({
        Id: o.Id,
        MealPlanId: Number(o.MealPlanId) || 0,
        UnitPrice: o.UnitPrice === "" ? 0 : Number(o.UnitPrice),
        DisplayOrder: o.DisplayOrder ?? i,
        IsActive: o.IsActive !== false,
      })).filter((o) => o.MealPlanId > 0),
      MealMenus: (form.MealMenus || [])
        .filter((m) => m.MealId)
        .map((m) => ({
          Id: m.Id,
          MealId: Number(m.MealId),
          Description: m.Description || null,
        })),
      DisplayOrder: Number(form.DisplayOrder) || 0,
      IsActive: form.IsActive,
    };
    const res = await fetch(`${BASE_URL}/HotelReservationStayPackage/SaveStayPackage`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...hdr },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!apiOk(data)) {
      toast.error(data.message || data.Message || "Could not save stay package");
      return;
    }
    toast.success(form.Id ? "Stay package updated" : "Stay package created");
    setOpen(false);
    fetchList();
  };

  if (!navigate) return <AccessDenied />;

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Stay Packages</h1>
        <ul>
          <li><Link href="/hotel-reservation/dashboard/">Hotel Reservation</Link></li>
          <li>Stay Packages</li>
        </ul>
      </div>
      <Grid container spacing={1}>
        <Grid item xs={12} lg={4}>
          <Search className="search-form">
            <StyledInputBase
              placeholder="Search…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); fetchList(1, e.target.value, pageSize); }}
            />
          </Search>
        </Grid>
        <Grid item xs={12} lg={8} display="flex" justifyContent="end">
          {create ? <Button variant="outlined" onClick={openNew}>+ add new</Button> : null}
        </Grid>
        <Grid item xs={12}>
          <TableContainer component={Paper} sx={{ width: "100%", overflowX: "auto" }}>
            <Table className="dark-table" size="small" sx={{ width: "100%", minWidth: 860, tableLayout: "fixed" }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: "20%", minWidth: 120 }}>Name</TableCell>
                  <TableCell sx={{ width: "22%", minWidth: 140 }}>Property</TableCell>
                  <TableCell sx={{ width: "14%", minWidth: 100 }}>Room type</TableCell>
                  <TableCell sx={{ width: "26%", minWidth: 130 }}>Charging</TableCell>
                  <TableCell sx={{ width: "8%", minWidth: 72 }}>Active</TableCell>
                  <TableCell align="right" sx={{ width: 132, minWidth: 132, whiteSpace: "nowrap", px: 1 }}>
                    Action
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!list?.length ? (
                  <TableRow><TableCell colSpan={6}><Typography color="error">No records</Typography></TableCell></TableRow>
                ) : list.map((item) => (
                  <TableRow key={item.id} sx={{ "& td": { py: 1.25, verticalAlign: "middle" } }}>
                    <TableCell sx={{ wordBreak: "break-word" }}>{item.name}</TableCell>
                    <TableCell sx={{ wordBreak: "break-word" }}>{item.propertyName}</TableCell>
                    <TableCell>
                      {Number(item.inventoryScope) === STAY_PACKAGE_SCOPE.WholeProperty
                        ? "Whole property"
                        : Number(item.inventoryScope) === STAY_PACKAGE_SCOPE.WholeUnit
                          ? (item.accommodationUnitName ? `Entire unit · ${item.accommodationUnitName}` : "Entire unit")
                          : (item.accommodationUnitName ? `${item.accommodationUnitName} · ${item.roomTypeName || "Room"}` : (item.roomTypeName || "Room"))}
                    </TableCell>
                    <TableCell sx={{ wordBreak: "break-word" }}>
                      {STAY_PACKAGE_CHARGING_LABEL[item.chargingType] || item.chargingType}
                      {Number(item.chargingType) === STAY_PACKAGE_CHARGING.FixedTimeSlot
                        ? ` · ${item.slotUsageLabel || formatFixedSlotUsage(item.slotStart, item.slotEnd, item.slotEndsNextDay)}`
                        : Number(item.chargingType) === STAY_PACKAGE_CHARGING.Nightly
                          ? ` · ${clock(item.checkInTime)}–${clock(item.checkOutTime)}`
                          : ` · min ${item.minimumHours || 1}h`}
                    </TableCell>
                    <TableCell>{item.isActive ? "Active" : "Inactive"}</TableCell>
                    <TableCell align="right" sx={{ width: 132, minWidth: 132, whiteSpace: "nowrap", px: 1 }}>
                      <Box
                        component="span"
                        sx={{
                          display: "inline-flex",
                          flexWrap: "nowrap",
                          alignItems: "center",
                          justifyContent: "flex-end",
                          gap: 0,
                          width: "100%",
                        }}
                      >
                        <Tooltip title="View prices">
                          <IconButton
                            size="small"
                            aria-label="View prices"
                            onClick={() => setPricePreview({
                              name: item.name,
                              basis: stayPackagePriceLabel(item),
                              lines: pricePreviewLines(item),
                              mealInclusions: buildMealInclusionSnapshotFromPackageMenus(item),
                            })}
                          >
                            <RemoveRedEyeIcon color="primary" fontSize="inherit" />
                          </IconButton>
                        </Tooltip>
                        {update ? (
                          <Tooltip title="Edit">
                            <IconButton size="small" aria-label="Edit stay package" onClick={() => openEdit(item)}>
                              <BorderColorIcon color="primary" fontSize="inherit" />
                            </IconButton>
                          </Tooltip>
                        ) : null}
                        {remove ? (
                          <DeleteConfirmationById id={item.id} controller="HotelReservationStayPackage/DeleteStayPackage" fetchItems={fetchList} />
                        ) : null}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>
      </Grid>

      <Dialog
        open={Boolean(pricePreview)}
        onClose={() => setPricePreview(null)}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: 2, overflow: "hidden" } }}
      >
        <DialogTitle sx={{ pb: 1.5, pt: 2.5, px: 2.5 }}>
          <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: 1, lineHeight: 1.2 }}>
            Package prices
          </Typography>
          <Typography variant="h6" fontWeight={700} sx={{ mt: 0.5, lineHeight: 1.3 }}>
            {pricePreview?.name}
          </Typography>
          {pricePreview?.basis ? (
            <Chip
              size="small"
              label={pricePreview.basis}
              variant="outlined"
              sx={{ mt: 1.25, fontWeight: 500 }}
            />
          ) : null}
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ px: 2.5, pt: 2, pb: 1.5 }}>
          <Paper
            variant="outlined"
            sx={{
              borderRadius: 1.5,
              overflow: "hidden",
              borderColor: "divider",
            }}
          >
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 2,
                px: 2,
                py: 1,
                bgcolor: (theme) => (theme.palette.mode === "dark" ? "rgba(255,255,255,0.06)" : "grey.50"),
              }}
            >
              <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ letterSpacing: 0.5 }}>
                Meal plan
              </Typography>
              <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ letterSpacing: 0.5 }}>
                Selling price
              </Typography>
            </Box>
            {(pricePreview?.lines || []).map((line, i) => (
              <Box
                key={`${line.label}-${i}`}
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 2,
                  px: 2,
                  py: 1.35,
                  borderTop: 1,
                  borderColor: "divider",
                }}
              >
                <Typography variant="body2" fontWeight={500} sx={{ minWidth: 0, pr: 1 }}>
                  {line.label}
                </Typography>
                <Typography variant="body2" fontWeight={700} color="primary.main" sx={{ whiteSpace: "nowrap" }}>
                  {line.price}
                </Typography>
              </Box>
            ))}
          </Paper>
          {pricePreview?.mealInclusions ? (
            <Box sx={{ mt: 2.5 }}>
              <IncludedMealsPanel
                snapshot={pricePreview.mealInclusions}
                title="Included meals"
                defaultExpanded
              />
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              No meal menus recorded for this package yet.
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2, pt: 0 }}>
          <Button variant="outlined" color="inherit" onClick={() => setPricePreview(null)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{form.Id ? "Edit stay package" : "Add stay package"}</DialogTitle>
        <DialogContent sx={{ overflowX: "hidden", pt: 1 }}>
          <TextField fullWidth size="small" label="Name" sx={{ mt: 1, mb: 2 }} value={form.Name} onChange={set("Name")} />
          <FormControl fullWidth size="small" sx={{ mb: 2 }}>
            <InputLabel>Property</InputLabel>
            <Select value={form.PropertyId} label="Property" onChange={handlePropertyChange}>
              <MenuItem value="">Select property</MenuItem>
              {properties.map((p) => <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl fullWidth size="small" sx={{ mb: 2 }} disabled={!hasProperty || unitsStatus === "loading"}>
            <InputLabel>Accommodation unit</InputLabel>
            <Select
              value={form.AccommodationUnitId || ALL_UNITS_VALUE}
              label="Accommodation unit"
              onChange={handleUnitChange}
            >
              <MenuItem value={ALL_UNITS_VALUE}>All units / Entire property</MenuItem>
              {unitSelectOptions.map((u) => (
                <MenuItem key={u.id} value={String(u.id)} disabled={u.isActive === false && String(u.id) !== form.AccommodationUnitId}>
                  {formatAccommodationUnitOption(u)}
                  {u.isActive === false ? " — inactive" : ""}
                </MenuItem>
              ))}
            </Select>
            {unitsStatus === "loading" ? (
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>Loading units…</Typography>
            ) : null}
            {unitsStatus === "error" ? (
              <Typography variant="caption" color="warning.main" sx={{ mt: 0.5, display: "block" }}>
                Could not refresh units. Saved unit selection is kept.
              </Typography>
            ) : null}
            {wholeUnit && !hasSpecificUnit ? (
              <Typography variant="caption" color="error" sx={{ mt: 0.5, display: "block" }}>
                Select a unit for an entire-unit package.
              </Typography>
            ) : null}
          </FormControl>
          <FormControl fullWidth size="small" sx={{ mb: 2 }} disabled={!hasProperty}>
            <InputLabel>Inventory</InputLabel>
            <Select
              value={form.InventoryScope}
              label="Inventory"
              onChange={handleInventoryChange}
            >
              {inventoryOptions.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
          {individual ? (
            <FormControl fullWidth size="small" sx={{ mb: 2 }} required disabled={!hasProperty}>
              <InputLabel>Room type</InputLabel>
              <Select value={form.RoomTypeId} label="Room type" onChange={set("RoomTypeId")}>
                <MenuItem value="">Select room type</MenuItem>
                {roomTypes.map((p) => <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>)}
              </Select>
            </FormControl>
          ) : null}
          <FormControl fullWidth size="small" sx={{ mb: 2 }}>
            <InputLabel>Charging type</InputLabel>
            <Select value={form.ChargingType} label="Charging type" onChange={set("ChargingType")}>
              <MenuItem value={STAY_PACKAGE_CHARGING.Nightly}>Nightly</MenuItem>
              <MenuItem value={STAY_PACKAGE_CHARGING.Hourly}>Hourly</MenuItem>
              <MenuItem value={STAY_PACKAGE_CHARGING.FixedTimeSlot}>Fixed time slot</MenuItem>
            </Select>
          </FormControl>
          {charging === STAY_PACKAGE_CHARGING.FixedTimeSlot ? (
            <>
              <Grid container spacing={2} sx={{ mb: 1 }}>
                <Grid item xs={6}>
                  <TextField fullWidth size="small" type="time" label="Package starts at" InputLabelProps={{ shrink: true }} value={form.SlotStart} onChange={set("SlotStart")} />
                </Grid>
                <Grid item xs={6}>
                  <TextField fullWidth size="small" type="time" label="Package ends at" InputLabelProps={{ shrink: true }} value={form.SlotEnd} onChange={set("SlotEnd")} />
                </Grid>
              </Grid>
              <FormControlLabel
                sx={{ mb: 0.5 }}
                control={
                  <Checkbox
                    checked={form.SlotEndsNextDay}
                    onChange={(e) => setForm((f) => ({ ...f, SlotEndsNextDay: e.target.checked }))}
                  />
                }
                label="Ends next day"
              />
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                {formatFixedSlotUsage(form.SlotStart, form.SlotEnd, form.SlotEndsNextDay)}
                {" · "}
                {formatFixedSlotDurationHours(form.SlotStart, form.SlotEnd, form.SlotEndsNextDay)}
              </Typography>
            </>
          ) : null}
          {charging === STAY_PACKAGE_CHARGING.Hourly ? (
            <Grid container spacing={2} sx={{ mb: 1 }}>
              <Grid item xs={12}>
                <TextField fullWidth size="small" type="number" label="Minimum hours" value={form.MinimumHours} onChange={set("MinimumHours")} inputProps={{ min: 1, step: 1 }} />
              </Grid>
            </Grid>
          ) : null}
          {charging === STAY_PACKAGE_CHARGING.Nightly ? (
            <Grid container spacing={2} sx={{ mb: 1 }}>
              <Grid item xs={6}>
                <TextField fullWidth size="small" type="time" label="Check-in" InputLabelProps={{ shrink: true }} value={form.CheckInTime} onChange={set("CheckInTime")} />
              </Grid>
              <Grid item xs={6}>
                <TextField fullWidth size="small" type="time" label="Checkout" InputLabelProps={{ shrink: true }} value={form.CheckOutTime} onChange={set("CheckOutTime")} />
              </Grid>
            </Grid>
          ) : null}
          <Typography variant="subtitle2" sx={{ mt: 1, mb: 1 }}>Meal options &amp; prices ({priceLabel})</Typography>
          {(form.MealOptions || []).map((row, idx) => (
            <Box
              key={idx}
              sx={{
                display: "grid",
                width: "100%",
                minWidth: 0,
                gap: 1,
                mb: 1.5,
                alignItems: "center",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "minmax(0, 1.4fr) minmax(0, 1fr) auto auto",
                },
              }}
            >
              <FormControl fullWidth size="small" sx={{ minWidth: 0 }}>
                <InputLabel>Meal plan</InputLabel>
                <Select
                  value={row.MealPlanId}
                  label="Meal plan"
                  onChange={(e) => setForm((f) => {
                    const next = [...f.MealOptions];
                    next[idx] = { ...next[idx], MealPlanId: e.target.value };
                    return { ...f, MealOptions: next };
                  })}
                >
                  <MenuItem value="">Select</MenuItem>
                  {mealPlans.map((p) => <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>)}
                </Select>
              </FormControl>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Selling price"
                value={row.UnitPrice}
                onChange={(e) => setForm((f) => {
                  const next = [...f.MealOptions];
                  next[idx] = { ...next[idx], UnitPrice: e.target.value };
                  return { ...f, MealOptions: next };
                })}
                sx={{ minWidth: 0 }}
              />
              <FormControlLabel
                sx={{ m: 0, whiteSpace: "nowrap" }}
                control={
                  <Checkbox
                    size="small"
                    checked={row.IsActive !== false}
                    onChange={(e) => setForm((f) => {
                      const next = [...f.MealOptions];
                      next[idx] = { ...next[idx], IsActive: e.target.checked };
                      return { ...f, MealOptions: next };
                    })}
                  />
                }
                label="Active"
              />
              {(form.MealOptions || []).length > 1 ? (
                <Tooltip title="Remove meal option">
                  <IconButton
                    size="small"
                    color="error"
                    aria-label="Remove meal option"
                    onClick={() => setForm((f) => ({ ...f, MealOptions: f.MealOptions.filter((_, i) => i !== idx) }))}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              ) : (
                <Box sx={{ width: 34, display: { xs: "none", sm: "block" } }} />
              )}
            </Box>
          ))}
          <Button size="small" sx={{ mb: 2 }} onClick={() => setForm((f) => ({
            ...f,
            MealOptions: [...(f.MealOptions || []), { Id: null, MealPlanId: "", UnitPrice: "", DisplayOrder: f.MealOptions.length, IsActive: true }],
          }))}>
            Add meal option
          </Button>
          <Accordion
            disableGutters
            elevation={0}
            sx={{
              mb: 2,
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 1,
              "&:before": { display: "none" },
            }}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="subtitle2">Included meal menus</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
                Describe the food included in this package. This does not create a room-service order.
              </Typography>
              {!applicableMealIds.length ? (
                <Typography variant="body2" color="text.secondary">
                  Add meal options above to see which meals can be described.
                </Typography>
              ) : (
                applicableMealIds.map((mealId) => {
                  const meal = mealsMaster.find((m) => m.id === mealId);
                  const label = meal?.name ? `${meal.name} menu` : `Meal ${mealId} menu`;
                  return (
                    <TextField
                      key={mealId}
                      fullWidth
                      size="small"
                      multiline
                      minRows={2}
                      label={label}
                      sx={{ mb: 1.5 }}
                      value={mealMenuDescription(mealId)}
                      onChange={(e) => setMealMenuDescription(mealId, e.target.value)}
                    />
                  );
                })
              )}
            </AccordionDetails>
          </Accordion>
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <TextField fullWidth size="small" type="date" label="Price applies to stays from" InputLabelProps={{ shrink: true }} value={form.ValidFrom} onChange={set("ValidFrom")} />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth size="small" type="date" label="Price applies to stays until" InputLabelProps={{ shrink: true }} value={form.ValidTo} onChange={set("ValidTo")} />
            </Grid>
          </Grid>
          <FormControlLabel
            sx={{ mt: 1 }}
            control={<Checkbox checked={form.IsActive} onChange={(e) => setForm((f) => ({ ...f, IsActive: e.target.checked }))} />}
            label="Active"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={save}>Save</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
