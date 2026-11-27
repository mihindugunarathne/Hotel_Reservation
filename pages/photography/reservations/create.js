import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import {
  Alert,
  Divider,
  Grid,
  IconButton,
  ListItemText,
  MenuItem,
  OutlinedInput,
  Radio,
  Select,
  Typography,
} from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { Field, Form, Formik } from "formik";
import * as Yup from "yup";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import BASE_URL from "Base/api";
import useApi from "@/components/utils/useApi";
import {
  getEventTimeSelectOptions,
  normalizeEventTime,
  sessionFromEventTime,
} from "@/components/Photography/eventTimeOptions";
import { rememberCreatedReservation } from "@/components/Photography/ownReservations";
import { validateReservationForm } from "@/utils/photography/reservationFormValidation";
import {
  CONTACT_PHONE_ERROR,
  CONTACT_PHONE_PLACEHOLDER,
  isValidContactPhone,
  sanitizeContactPhoneInput,
} from "@/components/utils/contactPhoneValidation";
import EventCrewFields, { emptyEventDetails } from "./EventCrewFields";

const sameDaySessionError = (event, events) => {
  if (!event?.EventDate || !event?.EventSession) return "";
  const clash = (events || []).some(
    (other) =>
      other.id !== event.id &&
      other.EventDate === event.EventDate &&
      other.EventSession === event.EventSession
  );
  return clash
    ? "Another event already uses this date and session. Change the date or the session."
    : "";
};

const EVENT_SESSIONS = ["Morning", "Evening"];

const todayInputValue = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const isOnOrAfterToday = (dateStr) => {
  if (!dateStr) return false;
  return String(dateStr).slice(0, 10) >= todayInputValue();
};

const eventFieldErrors = (event, events = [], { minEventDateToday = false } = {}) => {
  const errors = {};
  if (!event.EventDate) errors.date = "Date is required";
  else if (minEventDateToday && !isOnOrAfterToday(event.EventDate)) {
    errors.date = "Date must be today or a future date";
  }
  if (!event.EventSession || !EVENT_SESSIONS.includes(event.EventSession)) {
    errors.session = "Session is required";
  }
  const clash = sameDaySessionError(event, events);
  if (clash) errors.clash = clash;
  return errors;
};

const style = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: { xs: "96vw", md: "94vw" },
  maxWidth: 1100,
  bgcolor: "background.paper",
  boxShadow: 24,
  p: { xs: 1.5, md: 2 },
  maxHeight: "92vh",
  overflowY: "auto",
};

const optionalPhoneRule = Yup.string().test(
  "contact-phone",
  CONTACT_PHONE_ERROR,
  (value) => isValidContactPhone(value)
);

const buildValidationSchema = (minEventDateToday = false) =>
  Yup.object().shape({
    CoupleNames: Yup.string().required("Couple / client name is required"),
    CustomerMobileNo: optionalPhoneRule,
    LocalContactNo: optionalPhoneRule,
    Events: Yup.array()
      .min(1, "At least one event is required")
      .of(
        Yup.object({
          EventDate: Yup.string()
            .required("Date is required")
            .test(
              "not-past",
              "Date must be today or a future date",
              (value) => !minEventDateToday || !value || isOnOrAfterToday(value)
            ),
          EventSession: Yup.string()
            .oneOf(EVENT_SESSIONS, "Session is required")
            .required("Session is required"),
          NoOfGuests: Yup.number()
            .transform((value, originalValue) =>
              originalValue === "" || originalValue == null ? undefined : value
            )
            .nullable()
            .notRequired()
            .typeError("No. of guests must be a number")
            .min(1, "No. of guests must be at least 1"),
        })
      ),
  });

const defaultValidationSchema = buildValidationSchema(false);

const normalizeDateQuery = (value) => {
  if (!value) return "";
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string") return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const resolveDefaultEventTypeId = (eventTypes, preferredId) => {
  const preferred = Number(preferredId);
  if (Number.isFinite(preferred) && preferred > 0) {
    const match = (eventTypes || []).find((t) => Number(t.id) === preferred);
    if (match) return Number(match.id);
  }
  return eventTypes?.[0]?.id ?? 1;
};

const eventTypeConsumesWeddingCapacity = (eventTypes, typeId) => {
  const match = (eventTypes || []).find((t) => Number(t.id) === Number(typeId));
  return !!(match?.consumesWeddingCapacity || match?.ConsumesWeddingCapacity);
};

/** Returns { ok, message, severity } for wedding-slot impact of the draft events. */
const evaluateWeddingCapacity = async (events, eventTypes) => {
  const weddingEvents = (events || []).filter(
    (e) => e?.EventDate && eventTypeConsumesWeddingCapacity(eventTypes, e.EventType)
  );
  if (!weddingEvents.length) {
    return { ok: true, message: null, severity: "info" };
  }

  const byDate = weddingEvents.reduce((acc, e) => {
    const key = String(e.EventDate).slice(0, 10);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  let lastInfo = null;

  for (const [day, requestCount] of Object.entries(byDate)) {
    const res = await fetch(
      `${BASE_URL}/PhotographyReservation/GetDayAvailability?date=${encodeURIComponent(day)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const json = await res.json().catch(() => ({}));
    const payload = json.result ?? json.Result ?? null;
    if (!res.ok || !payload) continue;

    const booked = Number(payload.weddingsBooked ?? payload.WeddingsBooked ?? 0);
    const max = Number(
      payload.maxEventsPerDay ??
        payload.MaxEventsPerDay ??
        payload.activeTeams ??
        payload.ActiveTeams ??
        0
    );
    const remaining = Number(
      payload.remaining ?? payload.Remaining ?? Math.max(0, max - booked)
    );
    const total = booked + requestCount;

    if (max > 0 && total > max) {
      return {
        ok: false,
        severity: "error",
        message: `Wedding slots exceeded for ${day}: ${booked} already booked, this request adds ${requestCount} more (max ${max}).`,
      };
    }
    if (max > 0 && booked >= max) {
      return {
        ok: false,
        severity: "error",
        message: `Wedding capacity is full for ${day}: ${booked} of ${max} slot(s) used. No more weddings can be booked.`,
      };
    }
    if (max > 0 && total === max) {
      lastInfo = {
        ok: true,
        severity: "warning",
        message: `This booking will use the last wedding slot for ${day} (${total} of ${max}).`,
      };
    } else {
      lastInfo = {
        ok: true,
        severity: "info",
        message: `Wedding slots for ${day}: ${booked} of ${max} used · ${remaining} remaining.`,
      };
    }
  }

  return lastInfo || { ok: true, message: null, severity: "info" };
};

const createEmptyEvent = (eventTypes, isMain = false, preferredTypeId) => ({
  id: Date.now() + Math.random(),
  EventType: resolveDefaultEventTypeId(eventTypes, preferredTypeId),
  EventDate: "",
  EventTime: "",
  EventSession: "",
  Location: "",
  IsMainEvent: isMain,
  ...emptyEventDetails(),
});

function EventRow({
  event,
  events,
  eventTypes,
  teams,
  photographers,
  videographers,
  onUpdate,
  onPatch,
  onRemove,
  onSetMain,
  canRemove,
  showErrors = false,
  minEventDateToday = false,
}) {
  const availableTypes = eventTypes || [];
  const fieldErrors = eventFieldErrors(event, events, { minEventDateToday });
  const dateInvalid =
    Boolean(showErrors && fieldErrors.date) ||
    Boolean(fieldErrors.clash) ||
    (minEventDateToday && event.EventDate && !isOnOrAfterToday(event.EventDate));
  const sessionInvalid = Boolean(showErrors && fieldErrors.session) || Boolean(fieldErrors.clash);
  const rowMessages = [
    fieldErrors.clash,
    showErrors ? fieldErrors.date : "",
    showErrors ? fieldErrors.session : "",
  ].filter(Boolean);

  return (
    <Box sx={{ border: "1px solid", borderColor: event.IsMainEvent ? "primary.main" : "divider", borderRadius: 1, p: { xs: 1, md: 1.25 }, mb: 1, bgcolor: event.IsMainEvent ? "action.selected" : "transparent" }}>
      <Box
        sx={{
          display: "grid",
          gap: 1,
          alignItems: "end",
          gridTemplateColumns: {
            xs: "auto 1fr auto",
            sm: "auto 1fr 1fr 1fr",
            md: "auto minmax(0,1.4fr) minmax(132px,1fr) minmax(110px,0.9fr) minmax(128px,0.95fr) auto",
          },
          gridTemplateAreas: {
            xs: `"radio type del" "date date date" "time time session" "loc loc loc"`,
            sm: `"radio type type type" "date time session del" "loc loc loc loc"`,
            md: `"radio type date time session del" "loc loc loc loc loc loc"`,
          },
        }}
      >
        <Box sx={{ gridArea: "radio" }}>
          <Radio
            checked={event.IsMainEvent}
            onChange={() => onSetMain(event.id)}
            size="small"
            title="Set as main event"
          />
        </Box>
        <Box sx={{ gridArea: "type", minWidth: 0 }}>
          <Typography variant="caption" sx={{ fontWeight: 500 }}>
            Event Type {event.IsMainEvent && <span style={{ color: "#1976d2" }}>(Main)</span>}
          </Typography>
          <TextField
            select
            fullWidth
            size="small"
            value={event.EventType}
            onChange={(e) => onUpdate(event.id, "EventType", Number(e.target.value))}
          >
            {availableTypes.map((t) => (
              <MenuItem key={t.id} value={t.id}>
                {t.name}
              </MenuItem>
            ))}
          </TextField>
        </Box>
        <Box sx={{ gridArea: "date", minWidth: 0 }}>
          <Typography variant="caption" sx={{ fontWeight: 500 }}>Date *</Typography>
          <TextField
            fullWidth
            type="date"
            size="small"
            value={event.EventDate}
            onChange={(e) => onUpdate(event.id, "EventDate", e.target.value)}
            InputLabelProps={{ shrink: true }}
            inputProps={minEventDateToday ? { min: todayInputValue() } : undefined}
            error={dateInvalid}
          />
        </Box>
        <Box sx={{ gridArea: "time", minWidth: 0 }}>
          <Typography variant="caption" sx={{ fontWeight: 500 }}>Time</Typography>
          <TextField
            select
            fullWidth
            size="small"
            value={normalizeEventTime(event.EventTime) || ""}
            onChange={(e) => {
              const nextTime = e.target.value;
              const session = sessionFromEventTime(nextTime);
              if (session && onPatch) {
                onPatch(event.id, { EventTime: nextTime, EventSession: session });
              } else {
                onUpdate(event.id, "EventTime", nextTime);
              }
            }}
            SelectProps={{ displayEmpty: true }}
          >
            <MenuItem value="">
              <em>Select time</em>
            </MenuItem>
            {getEventTimeSelectOptions(event.EventTime).map((t) => (
              <MenuItem key={t} value={t}>
                {t}
              </MenuItem>
            ))}
          </TextField>
        </Box>
        <Box sx={{ gridArea: "session", minWidth: 0 }}>
          <Typography variant="caption" sx={{ fontWeight: 500 }}>Session *</Typography>
          <TextField
            select
            fullWidth
            size="small"
            value={event.EventSession || ""}
            onChange={(e) => onUpdate(event.id, "EventSession", e.target.value)}
            disabled={Boolean(normalizeEventTime(event.EventTime))}
            error={sessionInvalid}
            SelectProps={{
              displayEmpty: true,
              renderValue: (v) => v || "Select session",
            }}
          >
            <MenuItem value="">
              <em>Select session</em>
            </MenuItem>
            {EVENT_SESSIONS.map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </TextField>
        </Box>
        <Box sx={{ gridArea: "loc", minWidth: 0 }}>
          <Typography variant="caption" sx={{ fontWeight: 500 }}>Location</Typography>
          <TextField
            fullWidth
            size="small"
            value={event.Location}
            onChange={(e) => onUpdate(event.id, "Location", e.target.value)}
          />
        </Box>
        <Box sx={{ gridArea: "del", display: "flex", justifyContent: "flex-end", alignItems: "flex-end", pb: 0.25 }}>
          {canRemove && (
            <IconButton size="small" color="error" onClick={() => onRemove(event.id)} title="Remove event">
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
      </Box>
      {rowMessages.length > 0 && (
        <Alert severity="error" sx={{ mt: 1, py: 0, "& .MuiAlert-message": { fontSize: 12 } }}>
          {rowMessages.join(" · ")}
        </Alert>
      )}
      <EventCrewFields
        event={event}
        teams={teams}
        photographers={photographers}
        videographers={videographers}
        onUpdate={(field, value) => onUpdate(event.id, field, value)}
        onPatch={(patch) => onPatch(event.id, patch)}
        showErrors={showErrors}
      />
    </Box>
  );
}

function ReservationFormFields({
  errors,
  touched,
  values,
  setFieldValue,
  inputRef,
  teams,
  photographers,
  videographers,
  teamDefaultIds,
  eventTypes,
  availabilityMsg,
  availabilitySeverity,
  submitCount = 0,
  status,
  minEventDateToday = false,
}) {
  const canAddMore = (eventTypes || []).length > 0;
  const showFieldErrors = submitCount > 0 || Boolean(status?.showErrors);

  const handleEventUpdate = (id, field, value) => {
    setFieldValue(
      "Events",
      values.Events.map((e) => (e.id === id ? { ...e, [field]: value } : e))
    );
  };

  const handleEventPatch = (id, patch) => {
    setFieldValue(
      "Events",
      values.Events.map((e) => (e.id === id ? { ...e, ...patch } : e))
    );
  };

  const handleEventRemove = (id) => {
    const filtered = values.Events.filter((e) => e.id !== id);
    if (filtered.length > 0 && !filtered.some((e) => e.IsMainEvent)) {
      filtered[0].IsMainEvent = true;
    }
    setFieldValue("Events", filtered);
  };

  const handleSetMain = (id) => {
    setFieldValue(
      "Events",
      values.Events.map((e) => ({ ...e, IsMainEvent: e.id === id }))
    );
  };

  const handleAddEvent = () => {
    if (!eventTypes || eventTypes.length === 0) return;
    setFieldValue("Events", [
      ...values.Events,
      createEmptyEvent(eventTypes, false),
    ]);
  };

  return (
    <Form>
      <Grid spacing={1} container>
        <Grid item xs={12}>
          <Typography variant="h5" sx={{ fontWeight: "500", mb: "12px" }}>
            Add Reservation
          </Typography>
        </Grid>

        {availabilityMsg && (
          <Grid item xs={12}>
            <Alert
              severity={availabilitySeverity}
              sx={{
                py: 0.5,
                alignItems: "center",
                border:
                  availabilitySeverity === "error"
                    ? "1px solid #FECACA"
                    : undefined,
              }}
            >
              {availabilityMsg}
            </Alert>
          </Grid>
        )}

        <Grid item xs={12} md={6} mt={1}>
          <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "5px" }}>
            Couple / Client Names *
          </Typography>
          <Field
            as={TextField}
            fullWidth
            name="CoupleNames"
            size="small"
            inputRef={inputRef}
            error={showFieldErrors && Boolean(errors.CoupleNames)}
            helperText={showFieldErrors && errors.CoupleNames ? errors.CoupleNames : undefined}
          />
        </Grid>

        <Grid item xs={12} md={6} mt={1}>
          <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "5px" }}>
            Customer Mobile / WhatsApp No
          </Typography>
          <TextField
            fullWidth
            name="CustomerMobileNo"
            size="small"
            placeholder={CONTACT_PHONE_PLACEHOLDER}
            value={values.CustomerMobileNo || ""}
            onChange={(e) =>
              setFieldValue("CustomerMobileNo", sanitizeContactPhoneInput(e.target.value))
            }
            inputProps={{ inputMode: "tel", autoComplete: "tel" }}
            error={showFieldErrors && Boolean(errors.CustomerMobileNo)}
            helperText={
              showFieldErrors && errors.CustomerMobileNo ? errors.CustomerMobileNo : undefined
            }
          />
        </Grid>

        <Grid item xs={12} md={6} mt={1}>
          <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "5px" }}>
            Local Contact Name (if can't reach main)
          </Typography>
          <Field
            as={TextField}
            fullWidth
            name="LocalContactName"
            size="small"
            placeholder="Alternative contact person"
          />
        </Grid>

        <Grid item xs={12} md={6} mt={1}>
          <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "5px" }}>
            Local Contact No
          </Typography>
          <TextField
            fullWidth
            name="LocalContactNo"
            size="small"
            placeholder={CONTACT_PHONE_PLACEHOLDER}
            value={values.LocalContactNo || ""}
            onChange={(e) =>
              setFieldValue("LocalContactNo", sanitizeContactPhoneInput(e.target.value))
            }
            inputProps={{ inputMode: "tel", autoComplete: "tel" }}
            error={showFieldErrors && Boolean(errors.LocalContactNo)}
            helperText={
              showFieldErrors && errors.LocalContactNo ? errors.LocalContactNo : undefined
            }
          />
        </Grid>

        <Grid item xs={12} mt={1}>
          <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "5px" }}>
            Client Local Address
          </Typography>
          <Field
            as={TextField}
            fullWidth
            name="ClientLocalAddress"
            size="small"
            multiline
            rows={2}
            placeholder="Optional local address"
          />
        </Grid>

        <Grid item xs={12} mt={2}>
          <Divider />
          <Box display="flex" justifyContent="space-between" alignItems="center" mt={1} mb={1}>
            <Typography sx={{ fontWeight: "500", fontSize: "14px" }}>
              Events (select one as main)
            </Typography>
            <Button
              size="small"
              startIcon={<AddCircleOutlineIcon />}
              onClick={handleAddEvent}
              disabled={!canAddMore}
            >
              Add Event
            </Button>
          </Box>
        </Grid>

        <Grid item xs={12}>
          {values.Events.map((event) => (
            <EventRow
              key={event.id}
              event={event}
              events={values.Events}
              eventTypes={eventTypes}
              teams={teams}
              photographers={photographers}
              videographers={videographers}
              onUpdate={handleEventUpdate}
              onPatch={handleEventPatch}
              onRemove={handleEventRemove}
              onSetMain={handleSetMain}
              canRemove={values.Events.length > 1}
              showErrors={showFieldErrors}
              minEventDateToday={minEventDateToday}
            />
          ))}
        </Grid>

        <Grid item xs={12} mt={1}>
          <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "5px" }}>
            Remark
          </Typography>
          <Field
            as={TextField}
            fullWidth
            multiline
            minRows={2}
            name="Remark"
            size="small"
          />
        </Grid>
      </Grid>
    </Form>
  );
}

export default function AddReservation({
  fetchItems,
  defaultEventDate,
  defaultEventTypeId,
  externalOpen,
  onExternalClose,
  hideTrigger = false,
  /** When true (Availability booking only): event dates must be today or later. */
  minEventDateToday = false,
}) {
  const router = useRouter();
  const queryDate = normalizeDateQuery(router.query?.eventDate);
  const returnUrl = Array.isArray(router.query?.returnUrl)
    ? router.query.returnUrl[0]
    : router.query?.returnUrl;
  const rawInitialDate = defaultEventDate || queryDate || "";
  const initialDate =
    minEventDateToday && rawInitialDate && !isOnOrAfterToday(rawInitialDate)
      ? todayInputValue()
      : rawInitialDate;
  const queryTypeId = Array.isArray(router.query?.eventType)
    ? router.query.eventType[0]
    : router.query?.eventType;
  const preferredEventTypeId = defaultEventTypeId ?? queryTypeId;
  const validationSchema = useMemo(
    () => buildValidationSchema(Boolean(minEventDateToday)),
    [minEventDateToday]
  );

  const isControlled = typeof externalOpen === "boolean";
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isControlled ? externalOpen : internalOpen;

  const [availabilityMsg, setAvailabilityMsg] = useState(null);
  const [availabilitySeverity, setAvailabilitySeverity] = useState("info");
  const [capacityBlocked, setCapacityBlocked] = useState(false);
  const inputRef = useRef(null);
  const autoOpenedRef = useRef(false);
  const capacityCheckKeyRef = useRef("");

  const applyCapacityResult = useCallback((result) => {
    if (!result?.message) {
      setAvailabilityMsg(null);
      setAvailabilitySeverity("info");
      setCapacityBlocked(false);
      return;
    }
    setAvailabilityMsg(result.message);
    setAvailabilitySeverity(result.severity || (result.ok ? "info" : "error"));
    setCapacityBlocked(!result.ok);
  }, []);

  const { data: teams } = useApi("/PhotographyTeam/GetActiveTeams");
  const { data: photographers } = useApi("/Photographer/GetActivePhotographers");
  const { data: eventTypesRaw } = useApi("/PhotographyEventType/GetActiveEventTypes");
  const eventTypes = Array.isArray(eventTypesRaw) ? eventTypesRaw : [];

  const teamDefaultIds = (teamId) => {
    if (!teamId) return [];
    return (photographers || [])
      .filter((p) => Number(p.defaultTeamId) === Number(teamId))
      .map((p) => p.id);
  };

  const videographers = (photographers || []).filter((p) => p.isVideography);

  const isPageRoute =
    router.pathname === "/photography/reservations/create" ||
    router.pathname === "/photography/reservations/create/";

  const leaveCreatePage = () => {
    if (!isPageRoute) return;
    if (typeof returnUrl === "string" && returnUrl.startsWith("/")) {
      router.replace(returnUrl);
      return;
    }
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.replace("/photography/reservations/");
  };

  const handleOpen = () => {
    if (!isControlled) setInternalOpen(true);
  };

  const handleClose = () => {
    setAvailabilityMsg(null);
    setAvailabilitySeverity("info");
    setCapacityBlocked(false);
    capacityCheckKeyRef.current = "";
    if (isControlled) {
      onExternalClose?.();
      return;
    }
    setInternalOpen(false);
    if (isPageRoute) leaveCreatePage();
  };

  useEffect(() => {
    if (isControlled || !router.isReady || autoOpenedRef.current) return;
    if (queryDate || (isPageRoute && router.asPath?.includes("eventDate="))) {
      autoOpenedRef.current = true;
      setInternalOpen(true);
    }
  }, [isControlled, router.isReady, queryDate, isPageRoute, router.asPath]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const handleSubmit = async (values) => {
    if (!values.Events || values.Events.length === 0) {
      toast.error("At least one event is required");
      return;
    }
    const mainEvents = values.Events.filter((e) => e.IsMainEvent);
    if (mainEvents.length === 0) {
      toast.error("One event must be marked as the main event");
      return;
    }
    for (const evt of values.Events) {
      if (!evt.EventDate) {
        toast.error("Date is required for each event");
        return;
      }
      if (!evt.EventSession || !EVENT_SESSIONS.includes(evt.EventSession)) {
        toast.error("Session (Morning or Evening) is required for each event");
        return;
      }
    }

    try {
      const capacity = await evaluateWeddingCapacity(values.Events, eventTypes);
      applyCapacityResult(capacity);
      if (!capacity.ok) {
        toast.error(capacity.message || "Wedding capacity exceeded for this date");
        return;
      }
    } catch {
      // Fall through to server-side capacity validation.
    }

    const token = localStorage.getItem("token");
    const crewIds = (event, teamId, selectedIds, crew) => {
      const defaults = !teamId
        ? []
        : (crew || []).filter((p) => Number(p.defaultTeamId) === Number(teamId)).map((p) => p.id);
      return Array.from(new Set([...defaults, ...(selectedIds || [])]));
    };
    const mapEvent = (e) => ({
      EventType: Number(e.EventType),
      EventDate: e.EventDate || null,
      EventTime: e.EventTime || null,
      EventSession: e.EventSession || null,
      Location: e.Location || null,
      IsMainEvent: e.IsMainEvent,
      CeremonyType: e.CeremonyType ? Number(e.CeremonyType) : null,
      CeremonyTypeOther: Number(e.CeremonyType) === 3 ? e.CeremonyTypeOther || null : null,
      NoOfGuests: e.NoOfGuests ? Number(e.NoOfGuests) : null,
      MakeupArtist: e.MakeupArtist || null,
      AssignedTeamId: e.AssignedTeamId ? Number(e.AssignedTeamId) : null,
      HasVideography: !!e.HasVideography,
      AssignedVideographyTeamId:
        e.HasVideography && e.AssignedVideographyTeamId ? Number(e.AssignedVideographyTeamId) : null,
      PhotographerIds: crewIds(e, e.AssignedTeamId, e.PhotographerIds, photographers),
      VideographerIds: e.HasVideography
        ? crewIds(e, e.AssignedVideographyTeamId, e.VideographerIds, videographers)
        : [],
      MobileContentCreatorRequired: !!e.MobileContentCreatorRequired,
      MobileContentCreatorId:
        e.MobileContentCreatorRequired && e.MobileContentCreatorId
          ? Number(e.MobileContentCreatorId)
          : null,
    });
    const mappedEvents = values.Events.map(mapEvent);
    const mainMapped = mappedEvents.find((e) => e.IsMainEvent) || mappedEvents[0];

    const payload = {
      CoupleNames: values.CoupleNames,
      Events: mappedEvents,
      CeremonyType: mainMapped.CeremonyType,
      CeremonyTypeOther: mainMapped.CeremonyTypeOther,
      NoOfGuests: mainMapped.NoOfGuests,
      MakeupArtist: mainMapped.MakeupArtist,
      CustomerMobileNo: values.CustomerMobileNo,
      LocalContactName: values.LocalContactName || null,
      LocalContactNo: values.LocalContactNo || null,
      ClientLocalAddress: values.ClientLocalAddress || null,
      AssignedTeamId: mainMapped.AssignedTeamId,
      HasVideography: mappedEvents.some((e) => e.HasVideography),
      AssignedVideographyTeamId: mainMapped.HasVideography ? mainMapped.AssignedVideographyTeamId : null,
      MobileContentCreatorRequired: !!mainMapped.MobileContentCreatorRequired,
      MobileContentCreatorId: mainMapped.MobileContentCreatorRequired
        ? mainMapped.MobileContentCreatorId
        : null,
      Remark: values.Remark,
      Photographers: mainMapped.PhotographerIds.map((id) => {
        const p = (photographers || []).find((x) => Number(x.id) === Number(id));
        const isVideo = !!(p?.isVideography || p?.IsVideography);
        const isCreator = !!(p?.isContentCreator || p?.IsContentCreator);
        const role =
          isVideo && isCreator
            ? "Videography / Content Creator"
            : isVideo
              ? "Videography"
              : isCreator
                ? "Content Creator"
                : "Photographer";
        return { PhotographerId: Number(id), RoleInEvent: role };
      }),
      Videographers: mainMapped.VideographerIds.map((id) => ({
        PhotographerId: Number(id),
        RoleInEvent: "Videography",
      })),
    };

    fetch(`${BASE_URL}/PhotographyReservation/CreateReservation`, {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    })
      .then((response) => response.json())
      .then((data) => {
        const sc = data.statusCode ?? data.StatusCode;
        const msg = data.message ?? data.Message ?? "";
        if (sc === 200 || sc === "SUCCESS") {
          rememberCreatedReservation(data, values.CoupleNames);
          toast.success(msg || "Reservation created");
          setAvailabilityMsg(null);
          setCapacityBlocked(false);
          // Refresh Availability KPIs/banner before closing so the same window updates immediately.
          Promise.resolve(fetchItems?.(values))
            .catch(() => {})
            .finally(() => {
              if (isControlled) {
                onExternalClose?.();
              } else {
                setInternalOpen(false);
              }
              if (isPageRoute) leaveCreatePage();
            });
        } else {
          const errMsg = msg || "Failed to create reservation";
          toast.error(errMsg);
          setAvailabilitySeverity("error");
          setAvailabilityMsg(errMsg);
          setCapacityBlocked(/wedding|capacity|slot|exceed/i.test(errMsg));
        }
      })
      .catch((error) => {
        const errMsg = error.message || "Failed to create reservation";
        toast.error(errMsg);
        setAvailabilitySeverity("error");
        setAvailabilityMsg(errMsg);
      });
  };

  const getInitialEvents = () => {
    const defaultEvent = {
      id: Date.now(),
      EventType: resolveDefaultEventTypeId(eventTypes, preferredEventTypeId),
      EventDate: initialDate,
      EventTime: "",
      EventSession: "",
      Location: "",
      IsMainEvent: true,
      ...emptyEventDetails(),
    };
    return [defaultEvent];
  };

  return (
    <>
      {!hideTrigger && !isControlled && !isPageRoute && (
        <Button variant="outlined" onClick={handleOpen}>
          + add new
        </Button>
      )}
      {!hideTrigger && !isControlled && isPageRoute && !open && (
        <Box sx={{ p: 3 }}>
          <Button variant="contained" onClick={handleOpen}>
            + Add Reservation
          </Button>
        </Box>
      )}
      <Modal open={!!open} onClose={handleClose}>
        <Box sx={style} className="bg-black">
          <Formik
            key={`${String(open)}-${initialDate}-${preferredEventTypeId || ""}-${eventTypes.length}`}
            initialValues={{
              CoupleNames: "",
              CustomerMobileNo: "",
              LocalContactName: "",
              LocalContactNo: "",
              ClientLocalAddress: "",
              Events: getInitialEvents(),
              MobileContentCreatorRequired: false,
              MobileContentCreatorId: "",
              Remark: "",
            }}
            validationSchema={validationSchema || defaultValidationSchema}
            onSubmit={handleSubmit}
          >
            {(formik) => (
              <>
                <WeddingCapacityLiveCheck
                  open={!!open}
                  events={formik.values.Events}
                  eventTypes={eventTypes}
                  checkKeyRef={capacityCheckKeyRef}
                  onResult={applyCapacityResult}
                />
                <ReservationFormFields
                  {...formik}
                  inputRef={inputRef}
                  teams={teams}
                  photographers={photographers}
                  videographers={videographers}
                  teamDefaultIds={teamDefaultIds}
                  eventTypes={eventTypes}
                  availabilityMsg={availabilityMsg}
                  availabilitySeverity={availabilitySeverity}
                  minEventDateToday={minEventDateToday}
                />
                <Box display="flex" mt={2} justifyContent="space-between">
                  <Button variant="contained" color="error" onClick={handleClose} size="small">
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="contained"
                    size="small"
                    disabled={capacityBlocked}
                    onClick={async () => {
                      formik.setStatus({ showErrors: true });
                      const ok = await validateReservationForm(formik, {
                        collectExtraMessages: (values) => {
                          const messages = [];
                          if (!values.Events?.length) {
                            messages.push("At least one event is required");
                          } else if (!values.Events.some((e) => e.IsMainEvent)) {
                            messages.push("One event must be marked as the main event");
                          }
                          (values.Events || []).forEach((event, index) => {
                            const prefix =
                              (values.Events || []).length > 1 ? `Event ${index + 1}: ` : "";
                            const fieldErrors = eventFieldErrors(event, values.Events, {
                              minEventDateToday,
                            });
                            if (fieldErrors.date && minEventDateToday && event.EventDate) {
                              messages.push(`${prefix}${fieldErrors.date}`);
                            }
                            const clash = sameDaySessionError(event, values.Events);
                            if (clash) messages.push(`${prefix}${clash}`);
                          });
                          return messages;
                        },
                      });
                      if (!ok) return;
                      if (capacityBlocked) {
                        toast.error(
                          availabilityMsg || "Wedding capacity exceeded for this date"
                        );
                        return;
                      }
                      formik.handleSubmit();
                    }}
                  >
                    Save
                  </Button>
                </Box>
              </>
            )}
          </Formik>
        </Box>
      </Modal>
    </>
  );
}

function WeddingCapacityLiveCheck({ open, events, eventTypes, checkKeyRef, onResult }) {
  const key = JSON.stringify(
    (events || []).map((e) => ({
      d: e?.EventDate || "",
      t: Number(e?.EventType) || 0,
    }))
  );

  useEffect(() => {
    if (!open) return undefined;
    if (checkKeyRef.current === key) return undefined;
    const timer = setTimeout(async () => {
      try {
        const result = await evaluateWeddingCapacity(events, eventTypes);
        checkKeyRef.current = key;
        onResult(result);
      } catch {
        // Ignore transient network errors while typing.
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [open, key, events, eventTypes, checkKeyRef, onResult]);

  return null;
}