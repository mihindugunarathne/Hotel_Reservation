import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import PaymentIcon from "@mui/icons-material/Payment";
import PhotoAlbumIcon from "@mui/icons-material/PhotoAlbum";
import { useTheme } from "@mui/material/styles";
import FullscreenIcon from "@mui/icons-material/Fullscreen";
import FullscreenExitIcon from "@mui/icons-material/FullscreenExit";
import SettingsIcon from "@mui/icons-material/Settings";
import RefreshIcon from "@mui/icons-material/Refresh";
import DashboardCustomizeIcon from "@mui/icons-material/DashboardCustomize";
import SearchIcon from "@mui/icons-material/Search";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import TvIcon from "@mui/icons-material/Tv";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import BASE_URL from "Base/api";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import useApi from "@/components/utils/useApi";
import { getAgentTypes, isApiSuccess } from "@/Services/photographyAgentService";
import BoardColumn from "./BoardColumn";
import BoardSettingsDrawer from "./BoardSettingsDrawer";
import { resolveStatusColor } from "../../../utils/photography/boardTheme";

// PhotographyKanbanBoard (Status Board) permission category.
const BOARD_CATEGORY = 344;
const RESERVATION_CATEGORY = 225;
const STORAGE_KEY = "photoKanbanDisplay";

const boardStorageKey = () => {
  if (typeof window === "undefined") return STORAGE_KEY;
  const userId = localStorage.getItem("userid");
  return userId ? `${STORAGE_KEY}:${userId}` : STORAGE_KEY;
};

const ALL_AGENTS_OPTION = { value: 0, label: "All", icon: null };

/** Used until the agent types load, and if that request fails. */
const FALLBACK_AGENT_TYPES = [
  { value: 1, label: "Coordinator" },
  { value: 2, label: "Payment" },
  { value: 3, label: "After Wedding" },
];

const agentIconFor = (id) => {
  if (id === 2) return <PaymentIcon sx={{ fontSize: 16 }} />;
  if (id === 3) return <PhotoAlbumIcon sx={{ fontSize: 16 }} />;
  return <PersonIcon sx={{ fontSize: 16 }} />;
};

const SCALES = {
  normal: {
    name: 17,
    meta: 13,
    column: 16,
    cardPad: 1.5,
    colWidth: 300,
    icon: 16,
    metaIconBox: 28,
    chipH: 24,
    actionBtn: 34,
    actionIcon: 18,
  },
  large: {
    name: 22,
    meta: 15,
    column: 20,
    cardPad: 1.75,
    colWidth: 340,
    icon: 18,
    metaIconBox: 32,
    chipH: 28,
    actionBtn: 40,
    actionIcon: 22,
  },
  xl: {
    name: 28,
    meta: 18,
    column: 24,
    cardPad: 2.25,
    colWidth: 400,
    icon: 22,
    metaIconBox: 38,
    chipH: 32,
    actionBtn: 46,
    actionIcon: 26,
  },
};

const DEFAULT_SETTINGS = {
  scale: "large",
  refreshSec: 30,
  visibleStatusIds: null,
  hideEmpty: false,
  dateWindow: -1,
  eventTypeId: "",
  teamId: "",
  search: "",
  displayMode: false,
};

const toDateInput = (d) => {
  const dt = d instanceof Date ? d : new Date(d);
  const pad = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
};

/** Accepts a list, a `$values` wrapper, or a `{ [statusId]: count }` map. */
const normalizeStatusCounts = (raw) => {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.$values)) return raw.$values;
  if (raw && typeof raw === "object") {
    return Object.entries(raw).map(([statusId, count]) => ({ statusId, count }));
  }
  return [];
};

const loadSettings = () => {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const key = boardStorageKey();
    const raw = localStorage.getItem(key) || (key !== STORAGE_KEY ? localStorage.getItem(STORAGE_KEY) : null);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    const merged = { ...DEFAULT_SETTINGS, ...parsed };
    // Old default was "today + 90 days", which hid wedding dates 6–18 months out
    // (and any past events). Keep an explicit later choice of 90 days.
    if (!parsed.dateWindowV2 && parsed.dateWindow === 90) {
      merged.dateWindow = -1;
    }
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
};

/**
 * @param {'manage' | 'display'} mode
 * manage = in-app board with ERP chrome
 * display = separate full-bleed TV wallboard (no sidebar layout)
 */
export default function BoardWorkspace({ mode = "manage" }) {
  const isDisplay = mode === "display";
  const theme = useTheme();
  const isMdUp = useMediaQuery(theme.breakpoints.up("md"));
  const isLgUp = useMediaQuery(theme.breakpoints.up("lg"));

  // Board access comes from the Approval Level permissions and is enforced by the API,
  // which returns the user's access level with the board data.
  const { update, photoChangeStatus } = IsPermissionEnabled(RESERVATION_CATEGORY);

  const [settings, setSettingsState] = useState(DEFAULT_SETTINGS);
  const [settingsReady, setSettingsReady] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statuses, setStatuses] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchDraft, setSearchDraft] = useState("");
  const [agentFilter, setAgentFilter] = useState(0); // 0 = All, otherwise an agent type id
  const [userAgentType, setUserAgentType] = useState(null);
  const [agentTypeReady, setAgentTypeReady] = useState(false);
  const [isFullBoard, setIsFullBoard] = useState(false);
  const [scopeMessage, setScopeMessage] = useState("");
  // Approval Level 1 = overview (counts only), Level 2 = overview + reservations.
  const [accessDenied, setAccessDenied] = useState(false);
  const [canViewReservations, setCanViewReservations] = useState(false);
  const [statusCounts, setStatusCounts] = useState([]);
  const [agentTypeOptions, setAgentTypeOptions] = useState(FALLBACK_AGENT_TYPES);

  const { data: eventTypesRaw } = useApi("/PhotographyEventType/GetActiveEventTypes");
  const { data: teamsRaw } = useApi("/PhotographyTeam/GetActiveTeams");
  const eventTypes = Array.isArray(eventTypesRaw) ? eventTypesRaw : [];
  const teams = Array.isArray(teamsRaw) ? teamsRaw : [];

  useEffect(() => {
    const loaded = loadSettings();
    // Display view defaults to XL + display mode for wallboards
    const next = isDisplay
      ? { ...loaded, displayMode: true, scale: loaded.scale === "normal" ? "large" : loaded.scale }
      : loaded;
    setSettingsState(next);
    setSearchDraft(next.search || "");
    setSettingsReady(true);
  }, [isDisplay]);

  const setSettings = useCallback((next) => {
    setSettingsState(next);
    try {
      localStorage.setItem(boardStorageKey(), JSON.stringify({ ...next, dateWindowV2: true }));
    } catch {
      /* ignore */
    }
  }, []);

  const fetchBoard = useCallback(async () => {
    const params = new URLSearchParams();
    const windowDays = Number(settings.dateWindow);
    // -1 = all reservations (same as the list). 0 = today onward. >0 = today + N days.
    if (windowDays >= 0) {
      params.set("fromDate", toDateInput(new Date()));
    }
    if (windowDays > 0) {
      const to = new Date();
      to.setDate(to.getDate() + windowDays);
      params.set("toDate", toDateInput(to));
    }

    if (settings.eventTypeId) params.set("eventTypeId", settings.eventTypeId);
    if (settings.teamId) params.set("teamId", settings.teamId);
    if (settings.search?.trim()) params.set("search", settings.search.trim());
    // Only admins may ask for another stage. The API ignores this for everyone else.
    if (isFullBoard && agentFilter) params.set("agentType", String(agentFilter));

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${BASE_URL}/PhotographyReservation/GetKanbanBoard?${params.toString()}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const json = await res.json();
      const payload = json.result ?? json.Result ?? null;
      const message = String(json.message ?? json.Message ?? "");
      if (res.ok && !payload && /do not have access/i.test(message)) {
        setAccessDenied(true);
        setStatuses([]);
        setReservations([]);
        setStatusCounts([]);
        setCanViewReservations(false);
        setError(null);
        return;
      }
      if (!res.ok || !payload) {
        setError("Could not load board");
        return;
      }
      // Access level 0 = no Approval Level granted on the Status Board.
      const level = Number(payload.accessLevel ?? payload.AccessLevel);
      if (level === 0) {
        setAccessDenied(true);
        setStatuses([]);
        setReservations([]);
        setStatusCounts([]);
        setCanViewReservations(false);
        setError(null);
        return;
      }
      setAccessDenied(false);
      setCanViewReservations(Boolean(payload.canViewReservations ?? payload.CanViewReservations));
      setStatusCounts(normalizeStatusCounts(payload.statusCounts ?? payload.StatusCounts));
      setStatuses(payload.statuses || payload.Statuses || []);
      setReservations(payload.reservations || payload.Reservations || []);
      const full = Boolean(payload.isFullBoard ?? payload.IsFullBoard);
      setIsFullBoard(full);
      const scoped = Number(payload.scopedAgentType ?? payload.ScopedAgentType);
      if (!full && Number.isFinite(scoped) && scoped > 0) {
        setUserAgentType(scoped);
        setAgentFilter(scoped);
      }
      setScopeMessage(payload.scopeMessage || payload.ScopeMessage || "");
      setLastUpdated(new Date());
      setError(null);
    } catch {
      setError("Could not load board");
    } finally {
      setLoading(false);
    }
  }, [settings.dateWindow, settings.eventTypeId, settings.teamId, settings.search, agentFilter, isFullBoard]);

  useEffect(() => {
    getAgentTypes()
      .then((data) => {
        if (!isApiSuccess(data)) return;
        const rows = data.result || data.Result || [];
        const mapped = rows
          .map((t) => ({
            value: Number(t.id ?? t.Id),
            label: t.name ?? t.Name ?? "",
          }))
          .filter((t) => Number.isFinite(t.value) && t.value > 0);
        if (mapped.length) setAgentTypeOptions(mapped);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setAgentTypeReady(true);
      return;
    }
    fetch(`${BASE_URL}/PhotographyReservationNote/GetCurrentUserAgentType`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        const userType = Number(localStorage.getItem("type"));
        // SuperAdmin = 0, Admin = 1. They keep the full board.
        if (userType === 0 || userType === 1) {
          setIsFullBoard(true);
          setUserAgentType(null);
          setAgentFilter(0);
          return;
        }
        const type = data?.result?.agentType ?? data?.result?.AgentType ?? null;
        const parsed = Number(type);
        if (Number.isFinite(parsed) && parsed > 0) {
          setUserAgentType(parsed);
          setAgentFilter(parsed);
          setIsFullBoard(false);
        } else {
          setUserAgentType(null);
          setAgentFilter(0);
          setIsFullBoard(false);
        }
      })
      .catch(() => {
        setUserAgentType(null);
        setAgentFilter(0);
      })
      .finally(() => setAgentTypeReady(true));
  }, []);

  // An agent type that was renumbered or removed would filter an admin board
  // down to nothing, so fall back to showing every stage. Scoped users stay locked.
  useEffect(() => {
    if (!isFullBoard) return;
    if (!agentFilter) return;
    if (agentTypeOptions.some((t) => t.value === agentFilter)) return;
    setAgentFilter(0);
  }, [agentFilter, agentTypeOptions, isFullBoard]);

  useEffect(() => {
    if (!settingsReady || !agentTypeReady) return;
    setLoading(true);
    fetchBoard();
  }, [settingsReady, agentTypeReady, fetchBoard]);

  useEffect(() => {
    if (!settingsReady || !agentTypeReady || !settings.refreshSec) return undefined;
    const id = setInterval(() => fetchBoard(), settings.refreshSec * 1000);
    return () => clearInterval(id);
  }, [settingsReady, agentTypeReady, settings.refreshSec, fetchBoard]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    if (!isDisplay || typeof window === "undefined") return;
    sessionStorage.setItem("category", String(BOARD_CATEGORY));
  }, [isDisplay]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      /* blocked */
    }
  };

  const applySearch = () => setSettings({ ...settings, search: searchDraft });

  const scaleKey = !isMdUp && settings.scale === "xl" ? "large" : settings.scale;
  const scale = SCALES[scaleKey] || SCALES.large;

  const columns = useMemo(() => {
    const visibleIds = Array.isArray(settings.visibleStatusIds)
      ? new Set(settings.visibleStatusIds.map(Number).filter(Number.isFinite))
      : null;

    const statusIdOf = (s) => Number(s?.id ?? s?.Id);
    const cardStatusId = (r) => {
      const raw = r.currentStatusId ?? r.CurrentStatusId;
      if (raw == null || raw === "") return NaN;
      return Number(raw);
    };

    const countByStatus = new Map(
      statusCounts.map((c) => [
        Number(c.statusId ?? c.StatusId),
        Number(c.count ?? c.Count) || 0,
      ])
    );

    const byStatus = new Map();
    reservations.forEach((r) => {
      const sid = cardStatusId(r);
      if (!Number.isFinite(sid)) return;
      if (!byStatus.has(sid)) byStatus.set(sid, []);
      byStatus.get(sid).push(r);
    });

    const agentTypesOf = (s) =>
      (s.agentTypes ?? s.AgentTypes ?? []).map(Number).filter(Number.isFinite);
    const hasAnyMapping = statuses.some((s) => agentTypesOf(s).length > 0);

    let cols = statuses
      .filter((s) => {
        const id = statusIdOf(s);
        if (!Number.isFinite(id)) return false;
        if (visibleIds && !visibleIds.has(id)) return false;
        if (!agentFilter || !hasAnyMapping) return true;
        return agentTypesOf(s).includes(Number(agentFilter));
      })
      .map((s, index) => {
        const id = statusIdOf(s);
        const cards = byStatus.get(id) || [];
        return {
          status: s,
          accent: resolveStatusColor(s, index),
          cards,
          // Overview only (Level 1) has no cards, so the count comes from the API.
          count: canViewReservations ? cards.length : countByStatus.get(id) || 0,
        };
      });

    const shownIds = new Set(cols.map((c) => statusIdOf(c.status)).filter(Number.isFinite));
    const knownIds = new Set(statuses.map(statusIdOf).filter(Number.isFinite));
    // Only park cards here when their status is unknown. Agent-filtered
    // statuses must not dump their bookings into "Other status".
    const orphans = !agentFilter
      ? reservations.filter((r) => {
          const sid = cardStatusId(r);
          return Number.isFinite(sid) && !knownIds.has(sid) && !shownIds.has(sid);
        })
      : [];
    if (orphans.length) {
      cols.push({
        status: { id: -1, name: "Other status", colorCode: "#64748B" },
        accent: "#64748B",
        cards: orphans,
        count: orphans.length,
      });
    }

    if (settings.hideEmpty) cols = cols.filter((c) => c.count > 0);
    return cols;
  }, [
    statuses,
    reservations,
    statusCounts,
    canViewReservations,
    settings.visibleStatusIds,
    settings.hideEmpty,
    agentFilter,
  ]);

  const filteredCount = columns.reduce((sum, col) => sum + col.count, 0);
  const totalCards = canViewReservations
    ? reservations.length
    : statusCounts.reduce((sum, c) => sum + (Number(c.count ?? c.Count) || 0), 0);
  const fillWidth = isLgUp && columns.length > 0 && columns.length <= 6;

  // No Approval Level granted on the Status Board (the API returned no data).
  if (accessDenied) return <AccessDenied />;

  return (
    <Box
      sx={{
        minHeight: isDisplay ? "100vh" : "auto",
        px: isDisplay ? { xs: 1.25, md: 2 } : { xs: 0, md: 0 },
        py: isDisplay ? { xs: 1.25, md: 1.75 } : 0,
        background: isDisplay
          ? "linear-gradient(160deg, #F1F5F9 0%, #E2E8F0 45%, #F8FAFC 100%)"
          : "transparent",
      }}
    >
      <Box
        sx={{
          p: { xs: 1.5, md: 2.25 },
          mb: 2,
          borderRadius: 2.5,
          bgcolor: "#fff",
          border: "1px solid #E2E8F0",
          boxShadow: isDisplay
            ? "0 8px 24px rgba(15,23,42,0.08)"
            : "0 2px 8px rgba(15,23,42,0.04)",
        }}
      >
        <Stack
          direction={{ xs: "column", lg: "row" }}
          spacing={1.75}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", lg: "center" }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            {isDisplay && (
              <Tooltip title="Back to board">
                <IconButton
                  component={Link}
                  href="/photography/board/"
                  sx={{ bgcolor: "#EEF2FF", borderRadius: 2 }}
                >
                  <ArrowBackIcon />
                </IconButton>
              </Tooltip>
            )}
            <Box
              sx={{
                width: { xs: 44, md: 52 },
                height: { xs: 44, md: 52 },
                borderRadius: 2,
                bgcolor: "#0F172A",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {isDisplay ? (
                <TvIcon sx={{ fontSize: { xs: 24, md: 28 } }} />
              ) : (
                <DashboardCustomizeIcon sx={{ fontSize: { xs: 24, md: 28 } }} />
              )}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  fontWeight: 800,
                  fontSize: { xs: 20, md: isDisplay ? 28 : 22 },
                  color: "#0F172A",
                  letterSpacing: "-0.02em",
                  lineHeight: 1.15,
                }}
              >
                {isDisplay ? "Live Status Display" : "Photography Status Board"}
              </Typography>
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                flexWrap="wrap"
                useFlexGap
                mt={0.75}
              >
                <Chip
                  size="small"
                  label={
                    !isFullBoard || agentFilter === 0
                      ? `${totalCards} booking${totalCards === 1 ? "" : "s"}`
                      : `${filteredCount} of ${totalCards} bookings`
                  }
                  sx={{ fontWeight: 800, bgcolor: "#F1F5F9", color: "#334155" }}
                />
                <Chip
                  size="small"
                  icon={
                    <FiberManualRecordIcon
                      sx={{
                        fontSize: "10px !important",
                        color: settings.refreshSec ? "#0F766E !important" : "#94A3B8 !important",
                      }}
                    />
                  }
                  label={
                    settings.refreshSec ? `Live · ${settings.refreshSec}s` : "Auto-refresh off"
                  }
                  sx={{ fontWeight: 700, bgcolor: "#F0FDFA", color: "#0F766E" }}
                />
                {lastUpdated && (
                  <Typography variant="caption" sx={{ fontWeight: 700, color: "#64748B" }}>
                    Updated {lastUpdated.toLocaleTimeString()}
                  </Typography>
                )}
              </Stack>
            </Box>
          </Stack>

          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
            justifyContent={{ xs: "stretch", lg: "flex-end" }}
          >
            {!isDisplay && (
              <Button
                component={Link}
                href="/photography/board/display"
                variant="outlined"
                startIcon={<TvIcon />}
                size="small"
                sx={{
                  borderRadius: 2,
                  fontWeight: 800,
                  px: 2,
                  borderColor: "#CBD5E1",
                  color: "#0F172A",
                  bgcolor: "#F8FAFC",
                }}
              >
                Open display view
              </Button>
            )}
            {isFullBoard ? (
              <ToggleButtonGroup
                value={agentFilter}
                exclusive
                onChange={(e, val) => val !== null && setAgentFilter(val)}
                size="small"
                sx={{
                  bgcolor: "#F8FAFC",
                  "& .MuiToggleButton-root": {
                    border: "1px solid #E2E8F0",
                    px: 1.5,
                    py: 0.5,
                    fontWeight: 600,
                    fontSize: 12,
                    textTransform: "none",
                    "&.Mui-selected": {
                      bgcolor: "#4F46E5",
                      color: "#fff",
                      "&:hover": { bgcolor: "#4338CA" },
                    },
                  },
                }}
              >
                {[ALL_AGENTS_OPTION, ...agentTypeOptions].map((agent) => (
                  <ToggleButton key={agent.value} value={agent.value}>
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      {agent.value === 0 ? null : agentIconFor(agent.value)}
                      <span>{agent.label}</span>
                    </Stack>
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            ) : (
              <Chip
                size="small"
                icon={userAgentType ? agentIconFor(userAgentType) : undefined}
                label={
                  agentTypeOptions.find((t) => t.value === userAgentType)?.label ||
                  "Your board"
                }
                sx={{ fontWeight: 800, bgcolor: "#EEF2FF", color: "#3730A3" }}
              />
            )}

            {canViewReservations ? (
              <>
                <TextField
                  size="small"
                  placeholder="Search name, card no, location…"
                  value={searchDraft}
                  onChange={(e) => setSearchDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") applySearch();
                  }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ color: "#94A3B8" }} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    flex: { xs: "1 1 100%", sm: "1 1 220px" },
                    minWidth: { xs: "100%", sm: 200 },
                    maxWidth: { lg: 300 },
                    bgcolor: "#F8FAFC",
                    "& .MuiOutlinedInput-root": { borderRadius: 2 },
                  }}
                />
                <Button
                  variant="contained"
                  size="small"
                  onClick={applySearch}
                  sx={{
                    borderRadius: 2,
                    fontWeight: 800,
                    px: 2,
                    bgcolor: "#0F172A",
                    "&:hover": { bgcolor: "#1E293B" },
                  }}
                >
                  Search
                </Button>
              </>
            ) : (
              <Chip
                size="small"
                label="Overview only"
                sx={{ fontWeight: 800, bgcolor: "#FEF3C7", color: "#92400E" }}
              />
            )}
            <Tooltip title="Refresh now">
              <span>
                <IconButton
                  onClick={() => fetchBoard()}
                  disabled={loading}
                  sx={{ bgcolor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 2 }}
                >
                  {loading ? <CircularProgress size={20} /> : <RefreshIcon />}
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Display settings">
              <IconButton
                onClick={() => setSettingsOpen(true)}
                sx={{ bgcolor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 2 }}
              >
                <SettingsIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}>
              <IconButton
                onClick={toggleFullscreen}
                sx={{ bgcolor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 2 }}
              >
                {isFullscreen ? <FullscreenExitIcon /> : <FullscreenIcon />}
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </Box>

      {scopeMessage && (
        <Box
          sx={{
            mb: 2,
            p: 1.5,
            borderRadius: 2,
            bgcolor: "#EFF6FF",
            border: "1px solid #BFDBFE",
          }}
        >
          <Typography sx={{ fontWeight: 700, color: "#1E3A8A" }}>{scopeMessage}</Typography>
        </Box>
      )}

      {error && (
        <Box
          sx={{
            mb: 2,
            p: 1.5,
            borderRadius: 2,
            bgcolor: "#FEF2F2",
            border: "1px solid #FECACA",
          }}
        >
          <Typography color="error" sx={{ fontWeight: 700 }}>
            {error}
          </Typography>
        </Box>
      )}

      <Box
        sx={{
          height: isDisplay
            ? { xs: "calc(100vh - 150px)", md: "calc(100vh - 130px)" }
            : { xs: "calc(100vh - 280px)", md: "calc(100vh - 240px)" },
          minHeight: { xs: 360, md: 460 },
          overflowX: "auto",
          overflowY: "hidden",
          pb: 0.5,
          scrollSnapType: { xs: "x mandatory", lg: "none" },
          WebkitOverflowScrolling: "touch",
        }}
      >
        {loading && statuses.length === 0 ? (
          <Box
            sx={{
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 3,
              bgcolor: "rgba(255,255,255,0.85)",
            }}
          >
            <CircularProgress />
            <Typography sx={{ mt: 2, color: "#64748B", fontWeight: 700 }}>
              Loading board…
            </Typography>
          </Box>
        ) : columns.length === 0 ? (
          <Box
            sx={{
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 3,
              bgcolor: "rgba(255,255,255,0.9)",
              px: 3,
              textAlign: "center",
            }}
          >
            <Typography sx={{ fontWeight: 800, fontSize: 22, color: "#334155" }}>
              {scopeMessage ? "Nothing on your board" : "No status columns to show"}
            </Typography>
            {!scopeMessage && (
              <Button
                variant="contained"
                onClick={() => setSettingsOpen(true)}
                sx={{ mt: 2, borderRadius: 2, fontWeight: 800 }}
              >
                Open settings
              </Button>
            )}
          </Box>
        ) : (
          <Stack
            direction="row"
            spacing={{ xs: 1.5, md: 2 }}
            alignItems="stretch"
            sx={{
              height: "100%",
              minWidth: fillWidth ? "100%" : "min-content",
              width: fillWidth ? "100%" : "auto",
            }}
          >
            {columns.map(({ status, accent, cards, count }) => {
              const statusId = status.id ?? status.Id;
              const stepIndex = statuses.findIndex((s) => (s.id ?? s.Id) === statusId) + 1;
              const totalSteps = statuses.length;
              return (
                <Box
                  key={statusId}
                  sx={{
                    height: "100%",
                    scrollSnapAlign: "start",
                    display: "flex",
                    flex: fillWidth ? "1 1 0" : "0 0 auto",
                    minWidth: scale.colWidth,
                  }}
                >
                  <BoardColumn
                    status={status}
                    accent={accent}
                    cards={cards}
                    count={count}
                    overviewOnly={!canViewReservations}
                    scale={scale}
                    canEdit={!!update}
                    canChangeStatus={!!photoChangeStatus}
                    onRefresh={fetchBoard}
                    eventTypes={eventTypes}
                    fillWidth={fillWidth}
                    stepIndex={stepIndex}
                    totalSteps={totalSteps}
                  />
                </Box>
              );
            })}
          </Stack>
        )}
      </Box>

      <BoardSettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onChange={setSettings}
        statuses={statuses}
        eventTypes={eventTypes}
        teams={teams}
        agentTypes={agentTypeOptions}
      />
    </Box>
  );
}
