import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import {
  Alert,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Radio,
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
import EventCrewFields, { emptyEventDetails } from "../reservations/EventCrewFields";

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

const EVENT_SESSIONS = ["Morning", "Evening"];

const guestRule = Yup.number()
  .transform((value, originalValue) => (originalValue === "" || originalValue == null ? undefined : value))
  .nullable()
  .notRequired()
  .typeError("No. of guests must be a number")
  .min(1, "No. of guests must be at least 1");

const toDateInputValue = (date) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const todayInputValue = () => toDateInputValue(new Date());

const isOnOrBeforeToday = (value) => Boolean(value) && value <= todayInputValue();

const isTodayOrUpcoming = (value) => Boolean(value) && value >= todayInputValue();

const nextDayInputValue = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return toDateInputValue(date);
};

const hasEventOnToday = (events) =>
  (events || []).some((event) => event.EventDate === todayInputValue());

const handoverDayError = (handoverDay, events) => {
  if (!handoverDay) return "";
  if (!isTodayOrUpcoming(handoverDay)) return "Previous days are not allowed";
  if (hasEventOnToday(events) && handoverDay === todayInputValue()) {
    return "Handover day cannot be today when an event date is today";
  }
  return "";
};

const optionalPhoneRule = Yup.string().test(
  "contact-phone",
  CONTACT_PHONE_ERROR,
  (value) => isValidContactPhone(value)
);

const validationSchema = Yup.object().shape({
  CoupleNames: Yup.string().required("Couple / client name is required"),
  CustomerMobileNo: Yup.string()
    .trim()
    .required("Customer Mobile / WhatsApp No is required")
    .test("contact-phone", CONTACT_PHONE_ERROR, (value) => isValidContactPhone(value)),
  LocalContactNo: optionalPhoneRule,
  HandoverDay: Yup.string().test("handover-day", function (value) {
    const message = handoverDayError(value, this.parent?.Events);
    return message ? this.createError({ message }) : true;
  }),
  Events: Yup.array()
    .min(1, "At least one event is required")
    .of(
      Yup.object({
        EventDate: Yup.string()
          .required("Date is required")
          .test(
            "on-or-before-today",
            "Date must be today or any earlier day",
            (value) => !value || isOnOrBeforeToday(value)
          ),
        EventSession: Yup.string()
          .oneOf(EVENT_SESSIONS, "Session is required")
          .required("Session is required"),
        NoOfGuests: guestRule,
      })
    )
    .test(
      "unique-day-session",
      "Two events cannot use the same date and session. Change the date or the session.",
      (events) => {
        if (!events) return true;
        const keys = events
          .filter((event) => event.EventDate && event.EventSession)
          .map((event) => `${event.EventDate}|${event.EventSession}`);
        return keys.length === new Set(keys).size;
      }
    ),
});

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

const createEmptyEvent = (eventTypes, isMain = false) => ({
  id: Date.now() + Math.random(),
  EventType: eventTypes[0]?.id ?? 1,
  EventDate: "",
  EventTime: "",
  EventSession: "",
  Location: "",
  IsMainEvent: isMain,
  ...emptyEventDetails(),
});

const sameDaySessionError = (event, events) => {
  if (!event?.EventDate || !event?.EventSession) return "";
  const clash = (events || []).some(
    (other) =>
      other !== event &&
      other.id !== event.id &&
      other.EventDate === event.EventDate &&
      other.EventSession === event.EventSession
  );
  return clash
    ? "Another event already uses this date and session. Change the date or the session."
    : "";
};

const eventFieldErrors = (event, events = []) => {
  const errors = {};
  if (!event.EventDate) errors.date = "Date is required";
  else if (!isOnOrBeforeToday(event.EventDate)) errors.date = "Future dates are not allowed";
  if (!event.EventSession || !EVENT_SESSIONS.includes(event.EventSession)) {
    errors.session = "Session is required";
  }
  const clash = sameDaySessionError(event, events);
  if (clash) errors.clash = clash;
  return errors;
};

function EventRow({ event, index, events, eventTypes, teams, photographers, videographers, onUpdate, onPatch, onRemove, onSetMain, canRemove, showErrors }) {
  const fieldErrors = eventFieldErrors(event, events);
  const dateInvalid =
    Boolean(fieldErrors.clash) ||
    fieldErrors.date === "Future dates are not allowed" ||
    Boolean(showErrors && fieldErrors.date);
  const sessionInvalid = Boolean(fieldErrors.clash) || Boolean(showErrors && fieldErrors.session);
  const rowMessages = [
    fieldErrors.clash,
    showErrors || fieldErrors.date === "Future dates are not allowed" ? fieldErrors.date : "",
    showErrors ? fieldErrors.session : "",
  ].filter(Boolean);
  const availableTypes = eventTypes || [];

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
            inputProps={{ max: todayInputValue() }}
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
  eventTypes,
  availabilityMsg,
  availabilitySeverity,
  submitCount = 0,
  status,
}) {
  const videographers = (photographers || []).filter((p) => p.isVideography);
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
            Customer Mobile / WhatsApp No *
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
          {values.Events.map((event, idx) => (
            <EventRow
              key={event.id}
              event={event}
              index={idx}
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
            />
          ))}
        </Grid>

        {availabilityMsg && (
          <Grid item xs={12} mt={1}>
            <Alert severity={availabilitySeverity} sx={{ py: 0 }}>
              {availabilityMsg}
            </Alert>
          </Grid>
        )}

        <Grid item xs={12} mt={2}>
          <Divider />
        </Grid>

        <Grid item xs={12} md={4} mt={1}>
          <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "5px" }}>
            Handover Day
          </Typography>
          <TextField
            fullWidth
            type="date"
            size="small"
            value={values.HandoverDay || ""}
            onChange={(e) => setFieldValue("HandoverDay", e.target.value)}
            InputLabelProps={{ shrink: true }}
            inputProps={{
              min: hasEventOnToday(values.Events) ? nextDayInputValue() : todayInputValue(),
            }}
            error={
              showFieldErrors && Boolean(handoverDayError(values.HandoverDay, values.Events))
            }
            helperText={
              showFieldErrors
                ? handoverDayError(values.HandoverDay, values.Events) || undefined
                : undefined
            }
          />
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
  externalOpen,
  onExternalClose,
  hideTrigger = false,
}) {
  const router = useRouter();
  const queryDate = normalizeDateQuery(router.query?.eventDate);
  const initialDate = defaultEventDate || queryDate || "";

  const isControlled = typeof externalOpen === "boolean";
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isControlled ? externalOpen : internalOpen;

  const [availabilityMsg, setAvailabilityMsg] = useState(null);
  const [availabilitySeverity, setAvailabilitySeverity] = useState("info");
  const inputRef = useRef(null);
  const autoOpenedRef = useRef(false);

  const { data: teams } = useApi("/PhotographyTeam/GetActiveTeams");
  const { data: photographers } = useApi("/Photographer/GetActivePhotographers");
  const { data: eventTypesRaw } = useApi("/PhotographyEventType/GetActiveEventTypes");
  const eventTypes = Array.isArray(eventTypesRaw) ? eventTypesRaw : [];

  const handleOpen = () => {
    if (!isControlled) setInternalOpen(true);
  };

  const handleClose = () => {
    setAvailabilityMsg(null);
    if (isControlled) {
      onExternalClose?.();
      return;
    }
    setInternalOpen(false);
  };

  useEffect(() => {
    if (isControlled || !router.isReady || autoOpenedRef.current) return;
    if (queryDate) {
      autoOpenedRef.current = true;
      setInternalOpen(true);
    }
  }, [isControlled, router.isReady, queryDate]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const handleSubmit = (values) => {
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
      if (!isOnOrBeforeToday(evt.EventDate)) {
        toast.error("Event date must be today or any earlier day");
        return;
      }
      if (!evt.EventSession || !EVENT_SESSIONS.includes(evt.EventSession)) {
        toast.error("Session (Morning or Evening) is required for each event");
        return;
      }
      const clash = sameDaySessionError(evt, values.Events);
      if (clash) {
        toast.error(clash);
        return;
      }
    }

    const handoverMessage = handoverDayError(values.HandoverDay, values.Events);
    if (handoverMessage) {
      toast.error(handoverMessage);
      return;
    }

    const token = localStorage.getItem("token");
    const videographers = (photographers || []).filter((p) => p.isVideography);
    const crewIds = (teamId, selectedIds, crew) => {
      const defaults = !teamId
        ? []
        : (crew || []).filter((p) => Number(p.defaultTeamId) === Number(teamId)).map((p) => p.id);
      return Array.from(new Set([...defaults, ...(selectedIds || [])]));
    };
    const mappedEvents = values.Events.map((e) => ({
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
      PhotographerIds: crewIds(e.AssignedTeamId, e.PhotographerIds, photographers),
      VideographerIds: e.HasVideography
        ? crewIds(e.AssignedVideographyTeamId, e.VideographerIds, videographers)
        : [],
      MobileContentCreatorRequired: !!e.MobileContentCreatorRequired,
      MobileContentCreatorId:
        e.MobileContentCreatorRequired && e.MobileContentCreatorId
          ? Number(e.MobileContentCreatorId)
          : null,
    }));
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
      HandoverDate: values.HandoverDay || null,
      HandoverDay: values.HandoverDay || null,
      HasVideography: mappedEvents.some((e) => e.HasVideography),
      AssignedVideographyTeamId: mainMapped.HasVideography ? mainMapped.AssignedVideographyTeamId : null,
      MobileContentCreatorRequired: !!mainMapped.MobileContentCreatorRequired,
      MobileContentCreatorId: mainMapped.MobileContentCreatorRequired
        ? mainMapped.MobileContentCreatorId
        : null,
      Remark: values.Remark,
      Photographers: mainMapped.PhotographerIds.map((id) => ({
        PhotographerId: Number(id),
        RoleInEvent: "Photographer",
      })),
      Videographers: mainMapped.VideographerIds.map((id) => ({
        PhotographerId: Number(id),
        RoleInEvent: "Videography",
      })),
      CurrentAgentType: 3,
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
      .then(async (data) => {
        const sc = data.statusCode ?? data.StatusCode;
        const msg = data.message ?? data.Message ?? "";
        if (sc === 200 || sc === "SUCCESS") {
          await rememberCreatedReservation(data, values.CoupleNames);
          toast.success(msg || "Reservation created");
          setAvailabilityMsg(null);
          if (isControlled) {
            onExternalClose?.();
          } else {
            setInternalOpen(false);
          }
          fetchItems?.(data);
        } else {
          toast.error(msg || "Failed to create reservation");
        }
      })
      .catch((error) => {
        toast.error(error.message || "");
      });
  };

  const getInitialEvents = () => {
    const defaultEvent = {
      id: Date.now(),
      EventType: eventTypes[0]?.id ?? 1,
      EventDate: isOnOrBeforeToday(initialDate) ? initialDate : "",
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
      {!hideTrigger && !isControlled && (
        <Button variant="contained" onClick={handleOpen}>
          Add Reservation
        </Button>
      )}
      <Modal open={!!open} onClose={handleClose}>
        <Box sx={style} className="bg-black">
          <Formik
            key={`${String(open)}-${initialDate}-${eventTypes.length}`}
            initialValues={{
              CoupleNames: "",
              CustomerMobileNo: "",
              LocalContactName: "",
              LocalContactNo: "",
              ClientLocalAddress: "",
              Events: getInitialEvents(),
              HandoverDay: "",
              MobileContentCreatorRequired: false,
              MobileContentCreatorId: "",
              Remark: "",
            }}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
          >
            {(formik) => (
              <>
                <ReservationFormFields
                  {...formik}
                  inputRef={inputRef}
                  teams={teams}
                  photographers={photographers}
                  eventTypes={eventTypes}
                  availabilityMsg={availabilityMsg}
                  availabilitySeverity={availabilitySeverity}
                />
                <Box display="flex" mt={2} justifyContent="space-between">
                  <Button variant="contained" color="error" onClick={handleClose} size="small">
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="contained"
                    size="small"
                    onClick={async () => {
                      formik.setStatus({ showErrors: true });
                      const ok = await validateReservationForm(formik, {
                        includeMobile: true,
                        includeHandover: true,
                        collectExtraMessages: (values) => {
                          const messages = [];
                          const events = values.Events || [];
                          if (!events.length) {
                            messages.push("At least one event is required");
                          } else if (!events.some((event) => event.IsMainEvent)) {
                            messages.push("Select one event as the main event");
                          }
                          events.forEach((event, index) => {
                            const prefix = events.length > 1 ? `Event ${index + 1}: ` : "";
                            const clash = sameDaySessionError(event, events);
                            if (clash) messages.push(`${prefix}${clash}`);
                          });
                          return messages;
                        },
                      });
                      if (ok) formik.handleSubmit();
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