import React, { useCallback, useEffect, useState } from "react";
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
  Pagination,
  FormControl,
  Typography,
  InputLabel,
  MenuItem,
  Select,
  Chip,
  Box,
  TextField,
  InputAdornment,
  Avatar,
  Stack,
  IconButton,
  Tooltip,
  Button,
  LinearProgress,
  Divider,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import ClearIcon from "@mui/icons-material/Clear";
import SearchIcon from "@mui/icons-material/Search";
import PhoneIcon from "@mui/icons-material/Phone";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import EventIcon from "@mui/icons-material/Event";
import PlaceIcon from "@mui/icons-material/Place";
import GroupsIcon from "@mui/icons-material/Groups";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import ViewModuleIcon from "@mui/icons-material/ViewModule";
import ViewListIcon from "@mui/icons-material/ViewList";
import { ToastContainer } from "react-toastify";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import useApi from "@/components/utils/useApi";
import { formatDate } from "@/components/utils/formatHelper";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import IsAppSettingEnabled from "@/components/utils/IsAppSettingEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import { hexToRgba, resolveStatusColor } from "@/utils/photography/boardTheme";
import BASE_URL from "Base/api";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import AddPostWeddingReservation from "./create";
import SendPortalLink from "../reservations/send-portal-link";
import AssignTeam from "../reservations/assign-team";
import EditReservation from "../reservations/edit";
import ChangeStatus from "../reservations/change-status";
import photographyReservationNoteService from "@/Services/photographyReservationNoteService";

const CATEGORY_ID = 347;
const RESERVATION_CATEGORY_ID = 232;
const POST_WEDDING_AGENT_TYPE = 3;

const initialsOf = (name) =>
  (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

const statusIdOf = (s) => s?.id ?? s?.Id;
const statusNameOf = (s) => s?.name ?? s?.Name ?? "";
const statusDotColor = (s, index = 0) => resolveStatusColor(s, index);

const statusColor = (name) => {
  const s = String(name || "").toLowerCase();
  if (s.includes("confirm") || s.includes("complete") || s.includes("approv")) return "success";
  if (s.includes("cancel") || s.includes("reject")) return "error";
  if (s.includes("pending") || s.includes("tentative")) return "warning";
  return "default";
};

const fieldOf = (item, camel, pascal) => item?.[camel] ?? item?.[pascal];

const isGoogleCalendarSynced = (item) =>
  Boolean(fieldOf(item, "isGoogleCalendarSynced", "IsGoogleCalendarSynced")) ||
  /\[GCal:/i.test(fieldOf(item, "remark", "Remark") || "");

const CREATED_KEY = "postWeddingReservationIds";
const rowId = (item) => Number(item?.id ?? item?.Id);

const readCreatedIds = () => {
  if (typeof window === "undefined") return [];
  try {
    const ids = JSON.parse(localStorage.getItem(CREATED_KEY) || "[]");
    return [...new Set((Array.isArray(ids) ? ids : []).map(Number).filter((id) => Number.isFinite(id) && id > 0))];
  } catch {
    return [];
  }
};

const rememberCreatedId = (id) => {
  const n = Number(id);
  if (!Number.isFinite(n) || n <= 0 || typeof window === "undefined") return;
  const ids = readCreatedIds();
  if (!ids.includes(n)) localStorage.setItem(CREATED_KEY, JSON.stringify([n, ...ids]));
};

export default function PostWeddingReservations() {
  const sessionCategory =
    typeof window !== "undefined" ? sessionStorage.getItem("category") : null;
  const cId = sessionCategory ? parseInt(sessionCategory, 10) : CATEGORY_ID;
  const pagePerms = IsPermissionEnabled(Number.isFinite(cId) ? cId : CATEGORY_ID);
  const reservationPerms = IsPermissionEnabled(RESERVATION_CATEGORY_ID);
  const navigate = pagePerms.navigate;
  const update = pagePerms.update || reservationPerms.update;
  const remove = pagePerms.remove || reservationPerms.remove;
  const photoAssignTeam = pagePerms.photoAssignTeam || reservationPerms.photoAssignTeam;
  const photoChangeStatus = pagePerms.photoChangeStatus || reservationPerms.photoChangeStatus;

  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [firstMeetingFilter, setFirstMeetingFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [allOverride, setAllOverride] = useState(false);
  const [createdRows, setCreatedRows] = useState([]);
  const [view, setView] = useState("card");
  const [selectedItem, setSelectedItem] = useState(null);
  const [userAgentType, setUserAgentType] = useState(null);
  const [agentTypeLoaded, setAgentTypeLoaded] = useState(false);
  const { data: coordinatorPostWeddingAccess } = IsAppSettingEnabled(
    "CustomerCoordinatorPostWeddingAccess"
  );
  // Customer Coordinator may open post-wedding details only when the setting is enabled.
  const settingLoaded = coordinatorPostWeddingAccess !== null && coordinatorPostWeddingAccess !== undefined;
  const coordinatorBlockedFromPostWedding =
    agentTypeLoaded &&
    settingLoaded &&
    userAgentType === 1 &&
    coordinatorPostWeddingAccess !== true;
  const waitingForCoordinatorGate =
    userAgentType === 1 && (!agentTypeLoaded || !settingLoaded);

  useEffect(() => {
    const saved = localStorage.getItem("postWeddingResvView");
    if (saved === "card" || saved === "table") setView(saved);
  }, []);

  useEffect(() => {
    let cancelled = false;
    photographyReservationNoteService
      .getCurrentUserAgentType()
      .then((response) => {
        if (cancelled) return;
        const type = response?.result?.agentType ?? response?.result?.AgentType ?? null;
        const n = type === null || type === undefined || type === "" ? NaN : Number(type);
        setUserAgentType(n === 1 || n === 2 || n === 3 ? n : null);
      })
      .catch(() => {
        if (!cancelled) setUserAgentType(null);
      })
      .finally(() => {
        if (!cancelled) setAgentTypeLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleViewChange = (_event, next) => {
    if (!next) return;
    setView(next);
    localStorage.setItem("postWeddingResvView", next);
  };

  const { data: statusData } = useApi("/PhotographyEventStatus/GetActiveStatuses");
  const { data: eventTypesRaw } = useApi("/PhotographyEventType/GetActiveEventTypes");
  const { data: companiesRaw } = useApi("/Company/GetAllCompanies");
  const orderedStatuses = Array.isArray(statusData) ? statusData : [];
  const eventTypes = Array.isArray(eventTypesRaw) ? eventTypesRaw : [];
  const companies = Array.isArray(companiesRaw) ? companiesRaw : [];
  const totalSteps = orderedStatuses.length;
  const stepOf = (statusId) => {
    const idx = orderedStatuses.findIndex((s) => Number(statusIdOf(s)) === Number(statusId));
    return idx >= 0 ? idx + 1 : 0;
  };
  const findStatus = (item) => {
    const statusId = fieldOf(item, "currentStatusId", "CurrentStatusId");
    const byId = orderedStatuses.find((s) => Number(statusIdOf(s)) === Number(statusId));
    if (byId) return byId;
    const name = String(fieldOf(item, "currentStatusName", "CurrentStatusName") || "").trim().toLowerCase();
    if (!name) return null;
    return orderedStatuses.find((s) => String(statusNameOf(s)).trim().toLowerCase() === name) || null;
  };
  const colorForItem = (item) => {
    const status = findStatus(item);
    const statusId = fieldOf(item, "currentStatusId", "CurrentStatusId");
    const idx = Math.max(0, stepOf(statusId) - 1);
    return statusDotColor(status || { name: fieldOf(item, "currentStatusName", "CurrentStatusName") }, idx);
  };

  useEffect(() => {
    const ids = readCreatedIds();
    if (!ids.length) return undefined;
    let cancelled = false;
    const token = localStorage.getItem("token");
    Promise.all(
      ids.map((id) =>
        fetch(`${BASE_URL}/PhotographyReservation/GetReservationById?id=${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => res.json())
          .then((json) => json?.result ?? json?.Result ?? null)
          .catch(() => null)
      )
    ).then((rows) => {
      if (!cancelled) setCreatedRows(rows.filter(Boolean));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const buildFilter = useCallback(
    (
      type = typeFilter,
      status = statusFilter,
      date = dateFilter,
      firstMeeting = firstMeetingFilter,
      company = companyFilter
    ) => {
      const parts = [`AgentType:${POST_WEDDING_AGENT_TYPE}`];
      if (type) parts.push(`EventType:${type}`);
      if (status) parts.push(`Status:${status}`);
      if (date) parts.push(`Date:${date}`);
      if (firstMeeting !== "") parts.push(`FirstMeetingComplete:${firstMeeting}`);
      if (company) parts.push(`CompanyId:${company}`);
      return parts.join("|");
    },
    [typeFilter, statusFilter, dateFilter, firstMeetingFilter, companyFilter]
  );

  const {
    data: items,
    totalCount,
    loading,
    page,
    pageSize,
    search,
    setPage,
    setPageSize,
    setSearch,
    fetchData,
  } = usePaginatedFetch(
    "PhotographyReservation/GetAllReservationPaged",
    "",
    10,
    false,
    false,
    `AgentType:${POST_WEDDING_AGENT_TYPE}`
  );

  const pageCount = totalCount > 0 ? Math.ceil((totalCount || 0) / (pageSize || 10)) : 0;

  const apiRows = Array.isArray(items) ? items : [];
  const apiIds = new Set(apiRows.map(rowId));
  const matchesFirstMeeting = (row) => {
    if (firstMeetingFilter === "") return true;
    const done = !!(row.firstMeetingComplete ?? row.FirstMeetingComplete);
    return firstMeetingFilter === "true" ? done : !done;
  };
  const visibleItems = [
    ...createdRows.filter(
      (row) => !apiIds.has(rowId(row)) && matchesFirstMeeting(row)
    ),
    ...apiRows,
  ];
  const showPagination = pageCount > 0 && visibleItems.length > 0;

  const showSavedReservation = (payload) => {
    const created = payload?.result ?? payload?.Result ?? payload;
    const id = rowId(created);
    if (id) {
      rememberCreatedId(id);
      setCreatedRows((prev) => [created, ...prev.filter((row) => rowId(row) !== id)]);
    }
    setSearch("");
    setPage(1);
    fetchData(1, "", pageSize, false, buildFilter(typeFilter, statusFilter, dateFilter, firstMeetingFilter));
  };

  const reloadCreatedRows = () => {
    const ids = readCreatedIds();
    if (!ids.length) {
      setCreatedRows([]);
      return;
    }
    const token = localStorage.getItem("token");
    Promise.all(
      ids.map((id) =>
        fetch(`${BASE_URL}/PhotographyReservation/GetReservationById?id=${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => res.json())
          .then((json) => json?.result ?? json?.Result ?? null)
          .catch(() => null)
      )
    ).then((rows) => {
      const keptIds = [];
      const keptRows = [];
      ids.forEach((id, index) => {
        if (rows[index]) {
          keptIds.push(id);
          keptRows.push(rows[index]);
        }
      });
      if (keptIds.length !== ids.length) {
        localStorage.setItem(CREATED_KEY, JSON.stringify(keptIds));
      }
      setCreatedRows(keptRows);
    });
  };

  const refresh = () => {
    fetchData(
      page,
      search,
      pageSize,
      false,
      buildFilter(typeFilter, statusFilter, dateFilter, firstMeetingFilter)
    );
    reloadCreatedRows();
  };

  const actionButtons = (item) => (
    <>
      <SendPortalLink item={item} />
      {photoAssignTeam ? <AssignTeam item={item} fetchItems={refresh} /> : null}
      {photoChangeStatus ? <ChangeStatus item={item} fetchItems={refresh} /> : null}
      {update ? <EditReservation item={item} fetchItems={refresh} postWedding /> : null}
      {remove ? (
        <DeleteConfirmationById
          id={rowId(item)}
          controller="PhotographyReservation/DeleteReservation"
          fetchItems={refresh}
        />
      ) : null}
    </>
  );

  const handleSearchChange = (event) => {
    const value = event.target.value;
    setAllOverride(false);
    setSearch(value);
    setPage(1);
    fetchData(1, value, pageSize, false, buildFilter(typeFilter, statusFilter, dateFilter, firstMeetingFilter));
  };

  const handleTypeFilterChange = (event) => {
    const value = event.target.value;
    setAllOverride(false);
    setTypeFilter(value);
    setPage(1);
    fetchData(1, search, pageSize, false, buildFilter(value, statusFilter, dateFilter, firstMeetingFilter));
  };

  const handleStatusFilterChange = (event) => {
    const value = event.target.value;
    setAllOverride(false);
    setStatusFilter(value);
    setPage(1);
    fetchData(1, search, pageSize, false, buildFilter(typeFilter, value, dateFilter, firstMeetingFilter));
  };

  const handleDateFilterChange = (event) => {
    const value = event.target.value || "";
    setAllOverride(false);
    setDateFilter(value);
    setPage(1);
    fetchData(1, search, pageSize, false, buildFilter(typeFilter, statusFilter, value, firstMeetingFilter));
  };

  const clearDateFilter = () => {
    setAllOverride(false);
    setDateFilter("");
    setPage(1);
    fetchData(1, search, pageSize, false, buildFilter(typeFilter, statusFilter, "", firstMeetingFilter));
  };

  const handleFirstMeetingFilterChange = (event) => {
    const value = event.target.value;
    setAllOverride(false);
    setFirstMeetingFilter(value);
    setPage(1);
    fetchData(1, search, pageSize, false, buildFilter(typeFilter, statusFilter, dateFilter, value));
  };

  const handleCompanyFilterChange = (event) => {
    const value = event.target.value;
    setAllOverride(false);
    setCompanyFilter(value);
    setPage(1);
    fetchData(
      1,
      search,
      pageSize,
      false,
      buildFilter(typeFilter, statusFilter, dateFilter, firstMeetingFilter, value)
    );
  };

  const handleAllClick = () => {
    if (allOverride) {
      setAllOverride(false);
      setPage(1);
      fetchData(1, search, pageSize, false, buildFilter(typeFilter, statusFilter, dateFilter, firstMeetingFilter));
      return;
    }
    setAllOverride(true);
    setSearch("");
    setTypeFilter("");
    setStatusFilter("");
    setDateFilter("");
    setFirstMeetingFilter("");
    setCompanyFilter("");
    setPage(1);
    fetchData(1, "", pageSize, false, `AgentType:${POST_WEDDING_AGENT_TYPE}`);
  };

  const handlePageChange = (_, value) => {
    setPage(value);
    fetchData(value, search, pageSize, false, buildFilter(typeFilter, statusFilter, dateFilter, firstMeetingFilter));
  };

  const handlePageSizeChange = (event) => {
    const size = Number(event.target.value);
    setPageSize(size);
    setPage(1);
    fetchData(1, search, size, false, buildFilter(typeFilter, statusFilter, dateFilter, firstMeetingFilter));
  };

  const StatusProgress = ({ item }) => {
    const step = stepOf(fieldOf(item, "currentStatusId", "CurrentStatusId"));
    const pct = totalSteps ? Math.round((step / totalSteps) * 100) : 0;
    const barColor = colorForItem(item);
    const isDone = step > 0 && step === totalSteps;
    const statusName = fieldOf(item, "currentStatusName", "CurrentStatusName") || "No status";
    return (
      <Box>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
          <Stack direction="row" spacing={0.5} alignItems="center">
            {isDone && <CheckCircleIcon sx={{ fontSize: 15, color: barColor }} />}
            <Typography
              variant="caption"
              sx={{
                fontWeight: 700,
                color: barColor,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                maxWidth: 180,
              }}
            >
              {statusName}
            </Typography>
          </Stack>
          {totalSteps > 0 && (
            <Typography variant="caption" sx={{ color: "text.disabled" }}>
              Step {step} / {totalSteps}
            </Typography>
          )}
        </Box>
        <LinearProgress
          variant="determinate"
          value={pct}
          sx={{
            height: 8,
            borderRadius: 5,
            backgroundColor: hexToRgba(barColor, 0.15),
            "& .MuiLinearProgress-bar": { backgroundColor: barColor, borderRadius: 5 },
          }}
        />
      </Box>
    );
  };

  const renderCards = () => {
    if (loading && visibleItems.length === 0) {
      return (
        <Grid item xs={12}>
          <Paper sx={{ p: 4, textAlign: "center", borderRadius: 3 }}>
            <Typography color="text.secondary">Loading...</Typography>
          </Paper>
        </Grid>
      );
    }
    if (visibleItems.length === 0) {
      return (
        <Grid item xs={12}>
          <Paper sx={{ p: 4, textAlign: "center", borderRadius: 3 }}>
            <Typography color="error">No post wedding reservations found</Typography>
          </Paper>
        </Grid>
      );
    }
    return visibleItems.map((item) => {
      const statusHex = colorForItem(item);
      const headerBg = `linear-gradient(135deg, ${statusHex} 0%, ${hexToRgba(statusHex, 0.82)} 100%)`;
      const coupleNames = fieldOf(item, "coupleNames", "CoupleNames") || "-";
      const cardNo = fieldOf(item, "cardNo", "CardNo") || fieldOf(item, "id", "Id");
      const eventDate = fieldOf(item, "eventDate", "EventDate");
      const eventTime = fieldOf(item, "eventTime", "EventTime");
      const location =
        fieldOf(item, "receptionLocation", "ReceptionLocation") ||
        fieldOf(item, "clientLocalAddress", "ClientLocalAddress");
      const teamName = fieldOf(item, "assignedTeamName", "AssignedTeamName");
      return (
        <Grid item xs={12} sm={6} md={4} lg={3} key={fieldOf(item, "id", "Id")}>
          <Paper
            elevation={0}
            onClick={() => update && setSelectedItem(item)}
            sx={{
              borderRadius: 3,
              overflow: "hidden",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              border: `1px solid ${hexToRgba(statusHex, 0.35)}`,
              borderLeft: `5px solid ${statusHex}`,
              transition: "transform .15s, box-shadow .15s",
              cursor: update ? "pointer" : "default",
              "&:hover": {
                transform: "translateY(-3px)",
                boxShadow: `0 10px 26px ${hexToRgba(statusHex, 0.28)}`,
              },
            }}
          >
            <Box sx={{ p: 2, color: "#fff", background: headerBg }}>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                <Avatar
                  sx={{
                    bgcolor: "rgba(255,255,255,0.3)",
                    fontWeight: 700,
                    width: 44,
                    height: 44,
                    flexShrink: 0,
                  }}
                >
                  {initialsOf(coupleNames)}
                </Avatar>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    variant="subtitle1"
                    sx={{
                      fontWeight: 800,
                      lineHeight: 1.15,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {coupleNames}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.9 }}>
                    {cardNo}
                  </Typography>
                </Box>
                {isGoogleCalendarSynced(item) && (
                  <Tooltip title="Synced to Google Calendar">
                    <Box
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        bgcolor: "rgba(255,255,255,0.22)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <EventAvailableIcon sx={{ fontSize: 18, color: "#fff" }} />
                    </Box>
                  </Tooltip>
                )}
              </Stack>
            </Box>

            <Box sx={{ p: 2, flex: 1, display: "flex", flexDirection: "column", gap: 1 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <EventIcon sx={{ fontSize: 18, color: "text.disabled", flexShrink: 0 }} />
                <Typography variant="body2">
                  {formatDate(eventDate)}
                  {eventTime ? ` · ${eventTime}` : ""}
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <EventAvailableIcon sx={{ fontSize: 18, color: "text.disabled", flexShrink: 0 }} />
                <Typography
                  variant="body2"
                  color={
                    fieldOf(item, "handoverDate", "HandoverDate") ||
                    fieldOf(item, "handoverDay", "HandoverDay")
                      ? "text.primary"
                      : "text.disabled"
                  }
                >
                  Handover:{" "}
                  {fieldOf(item, "handoverDate", "HandoverDate") ||
                  fieldOf(item, "handoverDay", "HandoverDay")
                    ? formatDate(
                        fieldOf(item, "handoverDate", "HandoverDate") ||
                          fieldOf(item, "handoverDay", "HandoverDay")
                      )
                    : "Not set"}
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <PlaceIcon sx={{ fontSize: 18, color: "text.disabled", flexShrink: 0 }} />
                <Typography
                  variant="body2"
                  color={location ? "text.primary" : "text.disabled"}
                  sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                >
                  {location || "No location"}
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <GroupsIcon sx={{ fontSize: 18, color: "text.disabled", flexShrink: 0 }} />
                {teamName ? (
                  <Chip size="small" label={teamName} color="info" variant="outlined" />
                ) : (
                  <Chip size="small" label="Unassigned" color="error" variant="outlined" />
                )}
              </Stack>
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                <Chip
                  size="small"
                  label={
                    fieldOf(item, "currentAgentTypeName", "CurrentAgentTypeName") ||
                    "After Wedding Manager"
                  }
                  variant="outlined"
                  sx={{ fontWeight: 600 }}
                />
                <Chip
                  size="small"
                  label={
                    fieldOf(item, "firstMeetingComplete", "FirstMeetingComplete")
                      ? "Meeting: Complete"
                      : "Meeting: Pending"
                  }
                  color={
                    fieldOf(item, "firstMeetingComplete", "FirstMeetingComplete")
                      ? "success"
                      : "warning"
                  }
                  variant="outlined"
                  sx={{ fontWeight: 600 }}
                />
              </Stack>
              <Box sx={{ mt: "auto", pt: 1.5 }}>
                <StatusProgress item={item} />
              </Box>
            </Box>

            <Divider />
            <Box
              sx={{
                px: 1,
                py: 0.5,
                display: "flex",
                justifyContent: "flex-end",
                alignItems: "center",
                flexWrap: "wrap",
              }}
              onClick={(event) => event.stopPropagation()}
              onMouseDown={(event) => event.stopPropagation()}
            >
              {actionButtons(item)}
            </Box>
          </Paper>
        </Grid>
      );
    });
  };

  if (navigate === false || coordinatorBlockedFromPostWedding) {
    return <AccessDenied />;
  }

  if (waitingForCoordinatorGate) {
    return null;
  }

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Post Wedding Reservation</h1>
        <ul>
          <li>
            <Link href="/photography/dashboard/">Photography</Link>
          </li>
          <li>Post Wedding</li>
          <li>Post Wedding Reservation</li>
        </ul>
      </div>

      <Box sx={{ mb: 2, width: "100%", maxWidth: "100%", minWidth: 0 }}>
        <Box
          sx={{
            display: "grid",
            width: "100%",
            gap: 1,
            alignItems: "center",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr) auto",
              sm: "minmax(0, 1fr) auto auto auto",
            },
          }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder="Search…"
            value={search}
            onChange={handleSearchChange}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />
          <Button
            variant={allOverride ? "contained" : "outlined"}
            size="small"
            onClick={handleAllClick}
            sx={{ height: 40, minWidth: 56, textTransform: "none" }}
          >
            All
          </Button>
          <ToggleButtonGroup
            size="small"
            value={view}
            exclusive
            onChange={handleViewChange}
            sx={{ height: 40, justifySelf: "start" }}
          >
            <ToggleButton value="card" aria-label="card view">
              <Tooltip title="Card view">
                <ViewModuleIcon fontSize="small" />
              </Tooltip>
            </ToggleButton>
            <ToggleButton value="table" aria-label="table view">
              <Tooltip title="Row view">
                <ViewListIcon fontSize="small" />
              </Tooltip>
            </ToggleButton>
          </ToggleButtonGroup>
          <Box sx={{ justifySelf: "end", "& > button": { height: 40, whiteSpace: "nowrap" } }}>
            <AddPostWeddingReservation fetchItems={showSavedReservation} />
          </Box>
        </Box>
        <Box
          sx={{
            mt: 1,
            display: "grid",
            width: "100%",
            gap: 1,
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              md: "repeat(3, minmax(0, 1fr))",
              lg: "repeat(5, minmax(0, 1fr))",
            },
          }}
        >
          <TextField
            type="date"
            size="small"
            fullWidth
            label="Event date"
            value={dateFilter}
            onChange={handleDateFilterChange}
            InputLabelProps={{ shrink: true }}
            InputProps={{
              endAdornment: dateFilter ? (
                <Tooltip title="Clear date">
                  <IconButton size="small" onClick={clearDateFilter} edge="end" aria-label="clear date">
                    <ClearIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              ) : null,
            }}
          />
          <FormControl size="small" fullWidth>
            <InputLabel>Event Type</InputLabel>
            <Select value={typeFilter} label="Event Type" onChange={handleTypeFilterChange}>
              <MenuItem value="">All</MenuItem>
              {eventTypes.map((t) => (
                <MenuItem key={t.id || t.Id} value={t.id || t.Id}>
                  {t.name || t.Name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth>
            <InputLabel>Status</InputLabel>
            <Select value={statusFilter} label="Status" onChange={handleStatusFilterChange}>
              <MenuItem value="">All</MenuItem>
              {orderedStatuses.map((s, idx) => {
                const color = statusDotColor(s, idx);
                return (
                  <MenuItem key={statusIdOf(s)} value={statusIdOf(s)}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                      <Box
                        sx={{
                          width: 12,
                          height: 12,
                          borderRadius: "50%",
                          bgcolor: color,
                          border: "1px solid rgba(0,0,0,0.12)",
                          flexShrink: 0,
                        }}
                      />
                      <span>{statusNameOf(s)}</span>
                    </Stack>
                  </MenuItem>
                );
              })}
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth>
            <InputLabel>First Meeting</InputLabel>
            <Select value={firstMeetingFilter} label="First Meeting" onChange={handleFirstMeetingFilterChange}>
              <MenuItem value="">All</MenuItem>
              <MenuItem value="true">Complete</MenuItem>
              <MenuItem value="false">Pending</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth>
            <InputLabel>Select Company</InputLabel>
            <Select value={companyFilter} label="Select Company" onChange={handleCompanyFilterChange}>
              <MenuItem value="">All</MenuItem>
              {companies.map((company) => (
                <MenuItem key={company.id ?? company.Id} value={company.id ?? company.Id}>
                  {company.name ?? company.Name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </Box>

      {view === "card" ? (
        <Grid container spacing={2}>
          {renderCards()}
        </Grid>
      ) : (
      <Paper sx={{ boxShadow: "none", borderRadius: "10px", mb: 2 }}>
        <TableContainer>
          <Table>
            <TableHead sx={{ background: "#f5f5f5" }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Client</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Contact</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Event</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Handover Day</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Location</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 600 }} align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && visibleItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">Loading...</Typography>
                  </TableCell>
                </TableRow>
              ) : visibleItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No post wedding reservations found</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                visibleItems.map((item) => (
                  <TableRow key={item.id || item.Id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar sx={{ bgcolor: "#4F46E5", width: 36, height: 36, fontSize: 14 }}>
                          {initialsOf(item.coupleNames || item.CoupleNames)}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight={600}>
                            {item.coupleNames || item.CoupleNames || "-"}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            #{item.cardNo || item.CardNo || item.id || item.Id}
                          </Typography>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <PhoneIcon sx={{ fontSize: 14, color: "text.secondary" }} />
                        <Typography variant="body2">
                          {item.customerMobileNo || item.CustomerMobileNo || "-"}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={item.eventTypeName || item.EventTypeName || "-"}
                        sx={{ fontSize: 12 }}
                      />
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <EventIcon sx={{ fontSize: 14, color: "text.secondary" }} />
                        <Typography variant="body2">
                          {formatDate(item.eventDate || item.EventDate)}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <EventAvailableIcon sx={{ fontSize: 14, color: "text.secondary" }} />
                        <Typography variant="body2">
                          {item.handoverDate ||
                          item.HandoverDate ||
                          item.handoverDay ||
                          item.HandoverDay
                            ? formatDate(
                                item.handoverDate ||
                                  item.HandoverDate ||
                                  item.handoverDay ||
                                  item.HandoverDay
                              )
                            : "-"}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <LocationOnIcon sx={{ fontSize: 14, color: "text.secondary" }} />
                        <Typography
                          variant="body2"
                          sx={{
                            maxWidth: 180,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {item.receptionLocation ||
                            item.ReceptionLocation ||
                            item.clientLocalAddress ||
                            item.ClientLocalAddress ||
                            "-"}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={item.currentStatusName || item.CurrentStatusName || "-"}
                        color={statusColor(item.currentStatusName || item.CurrentStatusName)}
                        sx={{ fontSize: 11 }}
                      />
                    </TableCell>
                    <TableCell align="right" onClick={(event) => event.stopPropagation()}>
                      {actionButtons(item)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      )}

        {showPagination ? (
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mt: 2,
              mb: 2,
              gap: 1,
            }}
          >
            <Pagination
              count={pageCount}
              page={Math.min(page, pageCount) || 1}
              onChange={handlePageChange}
              shape="rounded"
              color="primary"
              siblingCount={0}
              boundaryCount={1}
            />
            <FormControl size="small" sx={{ minWidth: 100 }}>
              <InputLabel>Page Size</InputLabel>
              <Select value={pageSize} label="Page Size" onChange={handlePageSizeChange}>
                <MenuItem value={10}>10</MenuItem>
                <MenuItem value={25}>25</MenuItem>
                <MenuItem value={50}>50</MenuItem>
                <MenuItem value={100}>100</MenuItem>
              </Select>
            </FormControl>
          </Box>
        ) : null}

      {selectedItem && update && (
        <EditReservation
          item={selectedItem}
          fetchItems={refresh}
          isOpen
          hideButton
          postWedding
          onClose={() => setSelectedItem(null)}
        />
      )}
    </>
  );
}
