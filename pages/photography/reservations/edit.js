import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Alert,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Radio,
  Tooltip,
  Typography,
  FormControlLabel,
  Switch,
  Chip,
} from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import BorderColorIcon from "@mui/icons-material/BorderColor";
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
import ReservationNotes from "./ReservationNotes";
import ReservationApprovedPackages from "./ReservationApprovedPackages";
import ReservationHandover from "./ReservationHandover";
import ReservationDetailTabs from "./ReservationDetailTabs";
import photographyReservationNoteService from "@/Services/photographyReservationNoteService";
import EventCrewFields, { emptyEventDetails } from "./EventCrewFields";
import IsAppSettingEnabled from "@/components/utils/IsAppSettingEnabled";
import { validateReservationForm } from "@/utils/photography/reservationFormValidation";
import {
  CONTACT_PHONE_ERROR,
  CONTACT_PHONE_PLACEHOLDER,
  isValidContactPhone,
  sanitizeContactPhoneInput,
} from "@/components/utils/contactPhoneValidation";

const style = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: { xs: "98vw", md: "96vw" },
  maxWidth: 1600,
  bgcolor: "background.paper",
  boxShadow: 24,
  p: { xs: 1.5, md: 2 },
  maxHeight: "92vh",
  overflowY: "auto",
};

const EVENT_SESSIONS = ["Morning", "Evening"];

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

const eventRules = {
  EventDate: Yup.string().required("Date is required"),
  EventSession: Yup.string()
    .oneOf(EVENT_SESSIONS, "Session is required")
    .required("Session is required"),
};

const guestRule = Yup.number()
  .transform((value, originalValue) => (originalValue === "" || originalValue == null ? undefined : value))
  .nullable()
  .notRequired()
  .typeError("No. of guests must be a number")
  .min(1, "No. of guests must be at least 1");

const optionalPhoneRule = Yup.string().test(
  "contact-phone",
  CONTACT_PHONE_ERROR,
  (value) => isValidContactPhone(value)
);

const validationSchema = Yup.object().shape({
  CoupleNames: Yup.string().required("Couple / client name is required"),
  CustomerMobileNo: optionalPhoneRule,
  LocalContactNo: optionalPhoneRule,
  Events: Yup.array().min(1, "At least one event is required").of(Yup.object({ ...eventRules, NoOfGuests: guestRule })),
});

const postWeddingValidationSchema = Yup.object().shape({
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
    .of(Yup.object({ ...eventRules, NoOfGuests: guestRule }))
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

const toDateInput = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60 * 1000);
  return local.toISOString().slice(0, 10);
};

const todayInputValue = () => toDateInput(new Date());

const nextDayInputValue = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return toDateInput(date);
};

const isTodayOrUpcoming = (value) => {
  if (!value) return true;
  return value >= todayInputValue();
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

function EventRow({
  event,
  eventTypes,
  usedTypes,
  teams,
  photographers,
  videographers,
  withDetails,
  allowRepeatTypes,
  onUpdate,
  onPatch,
  onRemove,
  onSetMain,
  canRemove,
  sessionError = "",
  showErrors = false,
}) {
  const availableTypes = allowRepeatTypes
    ? (eventTypes || [])
    : (eventTypes || []).filter(
        (t) => t.id === event.EventType || !usedTypes.includes(t.id)
      );
  const dateMissing = !event.EventDate;
  const sessionMissing = !event.EventSession || !EVENT_SESSIONS.includes(event.EventSession);
  const dateInvalid = Boolean(showErrors && dateMissing);
  const sessionInvalid = Boolean(showErrors && sessionMissing) || Boolean(sessionError);
  const rowMessages = [
    sessionError,
    showErrors && dateMissing ? "Date is required" : "",
    showErrors && sessionMissing ? "Session is required" : "",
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
      {withDetails && (
        <EventCrewFields
          event={event}
          teams={teams}
          photographers={photographers}
          videographers={videographers}
          onUpdate={(field, value) => onUpdate(event.id, field, value)}
          onPatch={(patch) => onPatch(event.id, patch)}
          showErrors={showErrors}
        />
      )}
    </Box>
  );
}

export default function EditReservation({ item, fetchItems, isOpen, onClose, hideButton, postWedding = false }) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [userAgentType, setUserAgentType] = useState(null);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [firstMeetingComplete, setFirstMeetingComplete] = useState(item.firstMeetingComplete || false);
  const [updatingMeeting, setUpdatingMeeting] = useState(false);
  const [detail, setDetail] = useState(item);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState(
    item.companyId || item.CompanyId || ""
  );
  const { data: coordinatorPostWeddingAccess } = IsAppSettingEnabled(
    "CustomerCoordinatorPostWeddingAccess"
  );

  const open = isOpen !== undefined ? isOpen : internalOpen;
  const handleOpen = () => {
    // Customer Coordinator needs the settings toggle to open post-wedding details.
    if (
      postWedding &&
      userAgentType === 1 &&
      coordinatorPostWeddingAccess !== true
    ) {
      toast.error("Post-wedding access is disabled for Customer Coordinator. Enable it in Administrator → Settings.");
      return;
    }
    setSelectedCompanyId(item.companyId || item.CompanyId || "");
    setDetail(item);
    setInternalOpen(true);
  };
  const handleClose = () => {
    setInternalOpen(false);
    onClose?.();
  };
  const inputRef = useRef(null);
  const { data: teams } = useApi("/PhotographyTeam/GetActiveTeams");
  const { data: photographers } = useApi("/Photographer/GetActivePhotographers");
  const { data: eventTypesRaw } = useApi("/PhotographyEventType/GetActiveEventTypes");
  const eventTypes = Array.isArray(eventTypesRaw) ? eventTypesRaw : [];

  const fetchUserAgentType = useCallback(async () => {
    try {
      const response = await photographyReservationNoteService.getCurrentUserAgentType();
      if (response?.result) {
        setUserAgentType(response.result.agentType);
      }
    } catch (err) {
      console.error("Failed to fetch user agent type", err);
    }
  }, []);

  useEffect(() => {
    fetchUserAgentType();
    // UserType: SuperAdmin = 0, Admin = 1
    if (typeof window !== "undefined") {
      const t = Number(localStorage.getItem("type"));
      setIsAdminUser(t === 0 || t === 1);
    }
  }, [fetchUserAgentType]);

  useEffect(() => {
    setFirstMeetingComplete(item.firstMeetingComplete || false);
  }, [item.firstMeetingComplete]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const loadDetail = async () => {
      const id = item.id || item.Id;
      if (!id) {
        setDetail(item);
        return;
      }
      setDetailLoading(true);
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${BASE_URL}/PhotographyReservation/GetReservationById?id=${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        const result = data?.result ?? data?.Result;
        if (!cancelled && result) {
          setDetail(result);
          setSelectedCompanyId(result.companyId || result.CompanyId || "");
          setFirstMeetingComplete(!!(result.firstMeetingComplete ?? result.FirstMeetingComplete));
        } else if (!cancelled) {
          setDetail(item);
          setSelectedCompanyId(item.companyId || item.CompanyId || "");
        }
      } catch {
        if (!cancelled) {
          setDetail(item);
          setSelectedCompanyId(item.companyId || item.CompanyId || "");
        }
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    };
    loadDetail();
    return () => {
      cancelled = true;
    };
  }, [open, item]);

  const handleFirstMeetingChange = async (checked) => {
    setUpdatingMeeting(true);
    try {
      const response = await photographyReservationNoteService.updateFirstMeeting({
        reservationId: item.id,
        firstMeetingComplete: checked,
      });
      if (response?.statusCode === "SUCCESS" || response?.statusCode === 200) {
        setFirstMeetingComplete(checked);
        toast.success(checked ? "First meeting marked complete" : "First meeting marked incomplete");
        fetchItems?.();
      } else {
        toast.error(response?.message || "Failed to update first meeting status");
      }
    } catch (err) {
      toast.error(err?.message || "Failed to update first meeting status");
    } finally {
      setUpdatingMeeting(false);
    }
  };

  const isCustomerCoordinator = userAgentType === 1;

  const videographers = (photographers || []).filter((p) => p.isVideography);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const eventDetails = (e, isMain, source = detail) => {
    const ownPhotos = e?.photographers || e?.Photographers;
    const ownVideos = e?.videographers || e?.Videographers;
    const photos = Array.isArray(ownPhotos)
      ? ownPhotos.map((p) => p.photographerId ?? p.PhotographerId ?? p).filter(Boolean)
      : isMain
        ? (source.photographers || source.Photographers || []).map((p) => p.photographerId ?? p.PhotographerId)
        : [];
    const videos = Array.isArray(ownVideos)
      ? ownVideos.map((p) => p.photographerId ?? p.PhotographerId ?? p).filter(Boolean)
      : isMain
        ? (source.videographers || source.Videographers || []).map((p) => p.photographerId ?? p.PhotographerId)
        : [];
    const hasEventPayload = !!(
      e &&
      (e.ceremonyType != null ||
        e.CeremonyType != null ||
        e.noOfGuests != null ||
        e.NoOfGuests != null ||
        e.makeupArtist ||
        e.MakeupArtist ||
        e.assignedTeamId ||
        e.AssignedTeamId ||
        e.hasVideography != null ||
        e.HasVideography != null ||
        e.mobileContentCreatorRequired != null ||
        e.MobileContentCreatorRequired != null ||
        (Array.isArray(ownPhotos) && ownPhotos.length > 0) ||
        (Array.isArray(ownVideos) && ownVideos.length > 0))
    );
    const fromEvent = hasEventPayload;
    return {
      CeremonyType:
        (fromEvent ? e.ceremonyType ?? e.CeremonyType : isMain ? source.ceremonyType ?? source.CeremonyType : "") || "",
      CeremonyTypeOther:
        (fromEvent
          ? e.ceremonyTypeOther ?? e.CeremonyTypeOther
          : isMain
            ? source.ceremonyTypeOther ?? source.CeremonyTypeOther
            : "") || "",
      NoOfGuests: fromEvent
        ? e.noOfGuests ?? e.NoOfGuests ?? ""
        : isMain
          ? source.noOfGuests ?? source.NoOfGuests ?? ""
          : "",
      MakeupArtist:
        (fromEvent ? e.makeupArtist ?? e.MakeupArtist : isMain ? source.makeupArtist ?? source.MakeupArtist : "") || "",
      AssignedTeamId:
        (fromEvent
          ? e.assignedTeamId ?? e.AssignedTeamId
          : isMain
            ? source.assignedTeamId ?? source.AssignedTeamId
            : "") || "",
      PhotographerIds: photos,
      HasVideography: fromEvent
        ? !!(e.hasVideography ?? e.HasVideography)
        : isMain
          ? !!(source.hasVideography ?? source.HasVideography)
          : false,
      AssignedVideographyTeamId:
        (fromEvent
          ? e.assignedVideographyTeamId ?? e.AssignedVideographyTeamId
          : isMain
            ? source.assignedVideographyTeamId ?? source.AssignedVideographyTeamId
            : "") || "",
      VideographerIds: videos,
      MobileContentCreatorRequired: fromEvent
        ? !!(e.mobileContentCreatorRequired ?? e.MobileContentCreatorRequired)
        : isMain
          ? !!(source.mobileContentCreatorRequired ?? source.MobileContentCreatorRequired)
          : false,
      MobileContentCreatorId:
        (fromEvent
          ? e.mobileContentCreatorId ?? e.MobileContentCreatorId
          : isMain
            ? source.mobileContentCreatorId ?? source.MobileContentCreatorId
            : "") || "",
    };
  };

  const getInitialEvents = (source = detail) => {
    const events = source.events || source.Events || [];
    if (events.length > 0) {
      return events.map((e) => {
        const eventTime = normalizeEventTime((e.eventTime ?? e.EventTime) || "");
        return {
          id: e.id ?? e.Id ?? Date.now() + Math.random(),
          EventType: e.eventType ?? e.EventType,
          EventDate: toDateInput(e.eventDate ?? e.EventDate),
          EventTime: eventTime,
          EventSession:
            sessionFromEventTime(eventTime) || e.eventSession || e.EventSession || "",
          Location: e.location || e.Location || "",
          IsMainEvent: !!(e.isMainEvent ?? e.IsMainEvent),
          ...eventDetails(e, !!(e.isMainEvent ?? e.IsMainEvent), source),
        };
      });
    }
    const fallbackTime = normalizeEventTime((source.eventTime || source.EventTime) || "");
    return [{
      id: Date.now(),
      EventType: source.eventType || source.EventType || 1,
      EventDate: toDateInput(source.eventDate || source.EventDate),
      EventTime: fallbackTime,
      EventSession: sessionFromEventTime(fallbackTime) || "",
      Location: source.receptionLocation || source.ReceptionLocation || "",
      IsMainEvent: true,
      ...eventDetails(null, true, source),
    }];
  };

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
        const typeName = eventTypes.find((t) => t.id === evt.EventType)?.name || "Event";
        toast.error(`${typeName} date is required`);
        return;
      }
      if (!evt.EventSession || !EVENT_SESSIONS.includes(evt.EventSession)) {
        toast.error("Session (Morning or Evening) is required for each event");
        return;
      }
      if (postWedding) {
        const clash = sameDaySessionError(evt, values.Events);
        if (clash) {
          toast.error(clash);
          return;
        }
      }
    }
    if (postWedding) {
      const handoverMessage = handoverDayError(values.HandoverDay, values.Events);
      if (handoverMessage) {
        toast.error(handoverMessage);
        return;
      }
    }

    const token = localStorage.getItem("token");
    const crewIds = (teamId, selectedIds, crew) => {
      const defaults = !teamId
        ? []
        : (crew || []).filter((p) => Number(p.defaultTeamId) === Number(teamId)).map((p) => p.id);
      return Array.from(new Set([...defaults, ...(selectedIds || [])]));
    };
    const mappedEvents = values.Events.map((e) => {
      const base = {
        Id: typeof e.id === "number" && e.id > 1000000 ? null : e.id,
        EventType: Number(e.EventType),
        EventDate: e.EventDate,
        EventTime: e.EventTime || null,
        EventSession: e.EventSession || null,
        Location: e.Location || null,
        IsMainEvent: e.IsMainEvent,
      };
      return {
        ...base,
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
      };
    });
    const mainMapped = mappedEvents.find((e) => e.IsMainEvent) || mappedEvents[0];

    const payload = {
      Id: values.Id,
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
      AssignedVideographyTeamId: mainMapped.HasVideography
        ? mainMapped.AssignedVideographyTeamId
        : null,
      MobileContentCreatorRequired: !!mainMapped.MobileContentCreatorRequired,
      MobileContentCreatorId: mainMapped.MobileContentCreatorRequired
        ? mainMapped.MobileContentCreatorId
        : null,
      Remark: values.Remark,
      HandoverDate: values.HandoverDay || null,
      HandoverDay: values.HandoverDay || null,
      CompanyId: selectedCompanyId
        ? Number(selectedCompanyId)
        : values.CompanyId
          ? Number(values.CompanyId)
          : null,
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

    fetch(`${BASE_URL}/PhotographyReservation/UpdateReservation`, {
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
          toast.success(msg || "Updated");
          handleClose();
          fetchItems?.();
        } else {
          toast.error(msg || "Failed to update");
        }
      })
      .catch((error) => {
        toast.error(error.message || "");
      });
  };

  return (
    <>
      {!hideButton && (
        <Tooltip title="Edit" placement="top">
          <IconButton onClick={handleOpen} aria-label="edit" size="small">
            <BorderColorIcon color="primary" fontSize="inherit" />
          </IconButton>
        </Tooltip>
      )}
      <Modal open={open} onClose={handleClose}>
        <Box sx={style} className="bg-black">
          <Grid container spacing={2}>
            <Grid item xs={12} lg={7}>
              {detailLoading ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
                  Loading reservation details…
                </Typography>
              ) : (
              <Formik
                key={`${detail.id || detail.Id || item.id}-${(detail.events || detail.Events || []).length}`}
                enableReinitialize
                initialValues={{
                  Id: detail.id || detail.Id || item.id,
                  CoupleNames: detail.coupleNames || detail.CoupleNames || "",
                  CustomerMobileNo: detail.customerMobileNo || detail.CustomerMobileNo || "",
                  LocalContactName: detail.localContactName || detail.LocalContactName || "",
                  LocalContactNo: detail.localContactNo || detail.LocalContactNo || "",
                  ClientLocalAddress: detail.clientLocalAddress || detail.ClientLocalAddress || "",
                  Events: getInitialEvents(detail),
                  CeremonyType: detail.ceremonyType || detail.CeremonyType || "",
                  CeremonyTypeOther: detail.ceremonyTypeOther || detail.CeremonyTypeOther || "",
                  NoOfGuests: detail.noOfGuests ?? detail.NoOfGuests ?? "",
                  MakeupArtist: detail.makeupArtist || detail.MakeupArtist || "",
                  AssignedTeamId: detail.assignedTeamId || detail.AssignedTeamId || "",
                  PhotographerIds: (detail.photographers || detail.Photographers || []).map(
                    (p) => p.photographerId ?? p.PhotographerId
                  ),
                  HasVideography: !!(detail.hasVideography ?? detail.HasVideography),
                  AssignedVideographyTeamId:
                    detail.assignedVideographyTeamId || detail.AssignedVideographyTeamId || "",
                  VideographerIds: (detail.videographers || detail.Videographers || []).map(
                    (p) => p.photographerId ?? p.PhotographerId
                  ),
                  MobileContentCreatorRequired: !!(
                    detail.mobileContentCreatorRequired ?? detail.MobileContentCreatorRequired
                  ),
                  MobileContentCreatorId:
                    detail.mobileContentCreatorId || detail.MobileContentCreatorId || "",
                  Remark: detail.remark || detail.Remark || "",
                  CompanyId: detail.companyId || detail.CompanyId || "",
                  HandoverDay: toDateInput(
                    detail.handoverDate ||
                      detail.HandoverDate ||
                      detail.handoverDay ||
                      detail.HandoverDay
                  ),
                }}
                validationSchema={postWedding ? postWeddingValidationSchema : validationSchema}
                onSubmit={handleSubmit}
              >
                {(formik) => {
                  const {
                    errors,
                    touched,
                    values,
                    setFieldValue,
                    submitCount,
                    status,
                    handleSubmit: formikSubmit,
                    setStatus,
                  } = formik;
                  const usedTypes = values.Events.map((e) => e.EventType);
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
                    const nextType = (eventTypes || [])[0];
                    if (!nextType) return;
                    setFieldValue("Events", [
                      ...values.Events,
                      {
                        id: Date.now() + Math.random(),
                        EventType: nextType.id,
                        EventDate: "",
                        EventTime: "",
                        EventSession: "",
                        Location: "",
                        IsMainEvent: false,
                        ...emptyEventDetails(),
                      },
                    ]);
                  };

                  return (
                    <Form>
                      <Grid spacing={1} container>
                        <Grid item xs={12}>
                          <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                            <Typography variant="h5" sx={{ fontWeight: "500" }}>
                              Edit Reservation
                            </Typography>
                            {!postWedding && (
                            <Box display="flex" alignItems="center" gap={1}>
                              <FormControlLabel
                                control={
                                  <Switch
                                    checked={firstMeetingComplete}
                                    onChange={(e) => handleFirstMeetingChange(e.target.checked)}
                                    disabled={!isCustomerCoordinator || updatingMeeting}
                                    size="small"
                                  />
                                }
                                label={
                                  <Typography variant="body2">
                                    First Meeting {firstMeetingComplete ? "✅" : ""}
                                  </Typography>
                                }
                              />
                              {!isCustomerCoordinator && (
                                <Chip label="Only Customer Coordinator can edit" size="small" variant="outlined" />
                              )}
                            </Box>
                            )}
                          </Box>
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
                        helperText={
                          showFieldErrors && errors.CoupleNames ? errors.CoupleNames : undefined
                        }
                      />
                    </Grid>

                    <Grid item xs={12} md={6} mt={1}>
                      <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "5px" }}>
                        Customer Mobile / WhatsApp No{postWedding ? " *" : ""}
                      </Typography>
                      <TextField
                        fullWidth
                        name="CustomerMobileNo"
                        size="small"
                        placeholder={CONTACT_PHONE_PLACEHOLDER}
                        value={values.CustomerMobileNo || ""}
                        onChange={(e) =>
                          setFieldValue(
                            "CustomerMobileNo",
                            sanitizeContactPhoneInput(e.target.value)
                          )
                        }
                        inputProps={{ inputMode: "tel", autoComplete: "tel" }}
                        error={showFieldErrors && Boolean(errors.CustomerMobileNo)}
                        helperText={
                          showFieldErrors && errors.CustomerMobileNo
                            ? errors.CustomerMobileNo
                            : undefined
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
                          setFieldValue(
                            "LocalContactNo",
                            sanitizeContactPhoneInput(e.target.value)
                          )
                        }
                        inputProps={{ inputMode: "tel", autoComplete: "tel" }}
                        error={showFieldErrors && Boolean(errors.LocalContactNo)}
                        helperText={
                          showFieldErrors && errors.LocalContactNo
                            ? errors.LocalContactNo
                            : undefined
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
                          eventTypes={eventTypes}
                          usedTypes={usedTypes}
                          teams={teams}
                          photographers={photographers}
                          videographers={videographers}
                          withDetails
                          allowRepeatTypes
                          showErrors={showFieldErrors}
                          sessionError={
                            showFieldErrors || postWedding
                              ? sameDaySessionError(event, values.Events)
                              : ""
                          }
                          onUpdate={handleEventUpdate}
                          onPatch={handleEventPatch}
                          onRemove={handleEventRemove}
                          onSetMain={handleSetMain}
                          canRemove={values.Events.length > 1}
                        />
                      ))}
                    </Grid>

                    {postWedding && (
                      <Grid item xs={12} md={6} mt={1}>
                        <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "5px" }}>
                          Handover Day
                        </Typography>
                        <TextField
                          fullWidth
                          type="date"
                          size="small"
                          name="HandoverDay"
                          value={values.HandoverDay || ""}
                          onChange={(e) => setFieldValue("HandoverDay", e.target.value)}
                          InputLabelProps={{ shrink: true }}
                          inputProps={{
                            min: hasEventOnToday(values.Events)
                              ? nextDayInputValue()
                              : todayInputValue(),
                          }}
                          error={
                            showFieldErrors &&
                            Boolean(handoverDayError(values.HandoverDay, values.Events))
                          }
                          helperText={
                            showFieldErrors
                              ? handoverDayError(values.HandoverDay, values.Events) || undefined
                              : undefined
                          }
                        />
                      </Grid>
                    )}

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

                  <Box display="flex" mt={2} justifyContent="space-between">
                        <Button variant="contained" color="error" onClick={handleClose} size="small">
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          variant="contained"
                          size="small"
                          onClick={async () => {
                            setStatus({ showErrors: true });
                            const ok = await validateReservationForm(formik, {
                              includeMobile: !!postWedding,
                              includeHandover: !!postWedding,
                              collectExtraMessages: (vals) => {
                                const messages = [];
                                const events = vals.Events || [];
                                if (!events.length) {
                                  messages.push("At least one event is required");
                                } else if (!events.some((e) => e.IsMainEvent)) {
                                  messages.push("One event must be marked as the main event");
                                }
                                events.forEach((event, index) => {
                                  const prefix =
                                    events.length > 1 ? `Event ${index + 1}: ` : "";
                                  const clash = sameDaySessionError(event, events);
                                  if (clash) messages.push(`${prefix}${clash}`);
                                });
                                return messages;
                              },
                            });
                            if (ok) formikSubmit();
                          }}
                        >
                          Update
                        </Button>
                      </Box>
                    </Form>
                  );
                }}
              </Formik>
              )}
            </Grid>
            
            <Grid item xs={12} lg={5} sx={{ minWidth: 0 }}>
              <Box sx={{ position: "sticky", top: 0, maxHeight: "80vh", overflowY: "auto", minWidth: 0, width: "100%" }}>
                {!postWedding && (
                  <ReservationHandover
                    reservation={detail}
                    onHandoverComplete={() => {
                      fetchItems?.();
                      handleClose();
                    }}
                    userAgentType={userAgentType}
                  />
                )}
                <ReservationDetailTabs
                  reservationId={detail.id || detail.Id || item.id}
                  currentAgentType={postWedding ? 3 : detail.currentAgentType ?? item.currentAgentType}
                  tasksAlwaysEnabled={postWedding}
                  postWedding={!!postWedding}
                  userAgentType={userAgentType}
                  isAdminUser={isAdminUser}
                  companyId={selectedCompanyId || detail.companyId || detail.CompanyId || ""}
                  onCompanyChange={setSelectedCompanyId}
                />
                <ReservationNotes reservationId={detail.id || detail.Id || item.id} hideQuotations />
                {postWedding ? (
                  <ReservationApprovedPackages
                    reservationId={detail.id || detail.Id || item.id}
                  />
                ) : null}
              </Box>
            </Grid>
          </Grid>
        </Box>
      </Modal>
    </>
  );
}
