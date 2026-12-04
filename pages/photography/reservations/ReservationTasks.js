import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Autocomplete,
  Avatar,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  LinearProgress,
  Popover,
  Stack,
  TextField,
  Tooltip,
  Typography,
  Fade,
  Slide,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CheckIcon from "@mui/icons-material/Check";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import WarningIcon from "@mui/icons-material/Warning";
import AssignmentIcon from "@mui/icons-material/Assignment";
import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import PlaylistAddCheckIcon from "@mui/icons-material/PlaylistAddCheck";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PersonAddAltIcon from "@mui/icons-material/PersonAddAlt";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import SearchIcon from "@mui/icons-material/Search";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";
import { formatDate } from "@/components/utils/formatHelper";

const AVATAR_COLORS = ["#5c6bc0", "#26a69a", "#ef5350", "#ab47bc", "#42a5f5", "#66bb6a", "#ffa726", "#8d6e63"];
// Flexible columns so the Tasks grid keeps its PC layout without overlapping when the panel shrinks.
// First column fits checkbox + expand (both ~44px touch targets).
const COL_GRID = `minmax(88px, auto) minmax(0, 1.6fr) minmax(0, 1.1fr) minmax(0, 0.95fr) minmax(0, 0.75fr)`;

function initialsFromName(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
}

function colorFromName(name) {
  const s = String(name || "");
  let hash = 0;
  for (let i = 0; i < s.length; i += 1) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function resolvePhotoUrl(photo) {
  if (!photo || !String(photo).trim()) return null;
  const value = String(photo).trim();
  if (/^https?:\/\//i.test(value) || value.startsWith("data:")) return value;
  if (value.startsWith("/")) {
    try {
      const origin = new URL(BASE_URL).origin;
      return `${origin}${value}`;
    } catch {
      return value;
    }
  }
  return value;
}

function getTechnicianName(task) {
  return (
    task?.technicianName ||
    task?.TechnicianName ||
    task?.assignment?.technicianName ||
    task?.assignment?.TechnicianName ||
    task?.Assignment?.technicianName ||
    task?.Assignment?.TechnicianName ||
    (Array.isArray(task?.assignedTechnicians) && task.assignedTechnicians[0]) ||
    (Array.isArray(task?.AssignedTechnicians) && task.AssignedTechnicians[0]) ||
    ""
  );
}

function getTechnicianId(task) {
  return (
    task?.technicianId ??
    task?.TechnicianId ??
    task?.assignment?.technicianId ??
    task?.assignment?.TechnicianId ??
    task?.Assignment?.technicianId ??
    task?.Assignment?.TechnicianId ??
    null
  );
}

function hasTechnician(task) {
  const flag = task?.hasTechnicianAssigned ?? task?.HasTechnicianAssigned;
  if (typeof flag === "boolean") return flag || !!getTechnicianName(task) || !!getTechnicianId(task);
  return !!(getTechnicianName(task) || getTechnicianId(task));
}

function getAssignmentUiStatus(task) {
  const statusCode = task?.assignmentStatus ?? task?.AssignmentStatus;
  const raw = String(
    task?.assignmentStatusName ??
      task?.AssignmentStatusName ??
      task?.assignment?.statusName ??
      task?.assignment?.StatusName ??
      task?.Assignment?.statusName ??
      task?.Assignment?.StatusName ??
      ""
  )
    .toLowerCase()
    .replace(/\s+/g, "");
  const isCompleted = !!(task?.isCompleted ?? task?.IsCompleted) || raw === "completed" || statusCode === 4;
  if (isCompleted) return "completed";
  if (raw === "inprogress" || statusCode === 2 || !!(task?.isAssignmentLocked ?? task?.IsAssignmentLocked)) {
    return "inProgress";
  }
  if (hasTechnician(task) || raw === "pending" || raw === "hold" || statusCode === 1 || statusCode === 3) {
    return "pending";
  }
  return "notAssigned";
}

function pickAssignmentFromBoardTask(boardTask) {
  if (!boardTask) return null;
  const parentAssignment = boardTask.assignment || boardTask.Assignment || null;
  if (parentAssignment) return parentAssignment;
  const subs = boardTask.subTasks || boardTask.SubTasks || [];
  for (const sub of subs) {
    const assignment = sub.assignment || sub.Assignment;
    if (assignment) return assignment;
  }
  const names = boardTask.assignedTechnicians || boardTask.AssignedTechnicians || [];
  if (names.length) {
    return { technicianName: names[0], TechnicianName: names[0], statusName: "Pending", StatusName: "Pending" };
  }
  return null;
}

function mergeAssignmentOntoTask(task, boardTask) {
  const assignment = pickAssignmentFromBoardTask(boardTask);
  if (!assignment) return task;
  const techName =
    assignment.technicianName ||
    assignment.TechnicianName ||
    (Array.isArray(boardTask.assignedTechnicians) && boardTask.assignedTechnicians[0]) ||
    (Array.isArray(boardTask.AssignedTechnicians) && boardTask.AssignedTechnicians[0]) ||
    task.technicianName ||
    task.TechnicianName ||
    null;
  const techId = assignment.technicianId ?? assignment.TechnicianId ?? task.technicianId ?? task.TechnicianId ?? null;
  const statusName =
    assignment.statusName ||
    assignment.StatusName ||
    task.assignmentStatusName ||
    task.AssignmentStatusName ||
    null;
  const statusCode = assignment.status ?? assignment.Status ?? task.assignmentStatus ?? task.AssignmentStatus ?? null;
  const startedOn = assignment.startedOn ?? assignment.StartedOn;
  const completedOn =
    assignment.completedOn ?? assignment.CompletedOn ?? task.assignmentCompletedOn ?? task.AssignmentCompletedOn;
  const assignedOn = assignment.assignedOn ?? assignment.AssignedOn ?? task.assignedOn ?? task.AssignedOn;
  const locked =
    !!startedOn ||
    String(statusName || "").toLowerCase().replace(/\s+/g, "") === "inprogress" ||
    statusCode === 2;

  return {
    ...task,
    technicianId: techId,
    TechnicianId: techId,
    technicianName: techName,
    TechnicianName: techName,
    hasTechnicianAssigned: !!(techId || techName),
    HasTechnicianAssigned: !!(techId || techName),
    assignmentStatus: statusCode,
    AssignmentStatus: statusCode,
    assignmentStatusName: statusName,
    AssignmentStatusName: statusName,
    assignedOn,
    AssignedOn: assignedOn,
    assignmentCompletedOn: completedOn,
    AssignmentCompletedOn: completedOn,
    isAssignmentLocked: locked || !!(task.isAssignmentLocked ?? task.IsAssignmentLocked),
    IsAssignmentLocked: locked || !!(task.isAssignmentLocked ?? task.IsAssignmentLocked),
    canDelete: locked ? false : task.canDelete ?? task.CanDelete ?? true,
    CanDelete: locked ? false : task.canDelete ?? task.CanDelete ?? true,
    assignment,
    Assignment: assignment,
  };
}

function isSuccess(data) {
  const code = data?.statusCode ?? data?.StatusCode;
  return code === 200 || code === "SUCCESS" || code === "Success" || String(code).toUpperCase() === "SUCCESS";
}

function taskCanDelete(task) {
  if (typeof task?.canDelete === "boolean") return task.canDelete;
  if (typeof task?.CanDelete === "boolean") return task.CanDelete;
  const locked = task?.isAssignmentLocked ?? task?.IsAssignmentLocked;
  if (typeof locked === "boolean") return !locked;
  const status = String(task?.assignmentStatusName ?? task?.AssignmentStatusName ?? "").toLowerCase();
  const started = status === "inprogress" || status === "in progress";
  return !started;
}

/**
 * @param {{ reservationId: number, embedded?: boolean, enabled?: boolean, onChanged?: () => void }} props
 * embedded=true: always visible/expanded inside Tasks tab (no blank hide)
 * enabled=false: view-only until After Wedding Manager
 */
export default function ReservationTasks({
  reservationId,
  embedded = false,
  enabled = true,
  onChanged,
  chooseTasks = false,
  selectedTaskIds = [],
  onSelectTasks,
}) {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [pickedIds, setPickedIds] = useState([]);
  const [addingSelected, setAddingSelected] = useState(false);
  const [taskGroups, setTaskGroups] = useState([]);
  const [expandedGroup, setExpandedGroup] = useState(null);
  const [updating, setUpdating] = useState({});
  const [expanded, setExpanded] = useState(embedded);
  const [technicians, setTechnicians] = useState([]);
  const [assignOpen, setAssignOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedTechnician, setSelectedTechnician] = useState(null);
  const [assignNotes, setAssignNotes] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newlyAddedTaskIds, setNewlyAddedTaskIds] = useState([]);
  const [removeSubTaskTarget, setRemoveSubTaskTarget] = useState(null);
  const [removingSubTask, setRemovingSubTask] = useState(false);
  /** @type {[{ reservationTaskId: number, reservationSubTaskId: number|null }]} */
  const [assignTargets, setAssignTargets] = useState([]);
  /** Event type ids (EventTypeMaster) to add selected tasks into. */
  const [pickedEventTypeIds, setPickedEventTypeIds] = useState([]);
  const [addPanelOpen, setAddPanelOpen] = useState(false);
  const [templateSearch, setTemplateSearch] = useState("");
  const [showAlreadyAdded, setShowAlreadyAdded] = useState(false);
  const [listFilter, setListFilter] = useState("all"); // all | overdue | unassigned | completed

  const selectedIds = Array.isArray(selectedTaskIds) ? selectedTaskIds : [];

  const fetchTasks = useCallback(async () => {
    if (!reservationId) return;
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const [tasksRes, boardRes] = await Promise.all([
        fetch(`${BASE_URL}/PhotographyTask/GetReservationTasks/${reservationId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${BASE_URL}/PhotographyTaskBoard/GetUnassignedTasks?reservationId=${reservationId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => null),
      ]);
      const data = await tasksRes.json();
      let boardTasks = [];
      if (boardRes) {
        try {
          const boardData = await boardRes.json();
          boardTasks = boardData.result || boardData.Result || [];
        } catch {
          boardTasks = [];
        }
      }
      const boardById = new Map(
        (Array.isArray(boardTasks) ? boardTasks : []).map((row) => [Number(row.id ?? row.Id), row])
      );

      if (isSuccess(data)) {
        const result = data.result ?? data.Result ?? {};
        const groups = result.taskGroups ?? result.TaskGroups ?? [];
        const list = (Array.isArray(groups) ? groups : []).map((group) => {
          const rows = group.tasks || group.Tasks || [];
          const mergedTasks = rows.map((task) => {
            const id = Number(task.id ?? task.Id);
            return mergeAssignmentOntoTask(task, boardById.get(id));
          });
          return { ...group, tasks: mergedTasks, Tasks: mergedTasks };
        });
        setTaskGroups(list);
        if (list.length > 0) {
          const preferred =
            list.find((group) => {
              const rows = group.tasks || group.Tasks || [];
              return rows.some((t) => {
                const overdue = !!(t.isOverdue ?? t.IsOverdue);
                const completed = !!(t.isCompleted ?? t.IsCompleted);
                const status = getAssignmentUiStatus(t);
                return overdue || (!completed && status !== "completed");
              });
            }) || list[0];
          setExpandedGroup(preferred.eventType ?? preferred.EventType);
          if (embedded) setExpanded(true);
        }
        return list;
      }
      setTaskGroups([]);
      return [];
    } catch (error) {
      console.error("Failed to load tasks", error);
      setTaskGroups([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, [reservationId, embedded]);

  const loadTemplates = useCallback(async () => {
    if (!chooseTasks) return;
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BASE_URL}/PhotographyTask/GetAllTasks`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      const rows = data.result || data.Result || [];
      setTemplates(Array.isArray(rows) ? rows.filter((task) => task.isActive ?? task.IsActive ?? true) : []);
    } catch {
      setTemplates([]);
    }
  }, [chooseTasks]);

  const loadTechnicians = useCallback(async () => {
    if (!chooseTasks) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${BASE_URL}/PhotographyTechnician/GetActive`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setTechnicians(data.result || data.Result || []);
    } catch {
      setTechnicians([]);
    }
  }, [chooseTasks]);

  useEffect(() => {
    fetchTasks();
    loadTemplates();
    loadTechnicians();
  }, [fetchTasks, loadTemplates, loadTechnicians]);

  const reservationEventOptions = useMemo(
    () =>
      taskGroups.map((group) => ({
        eventType: Number(group.eventType ?? group.EventType),
        eventTypeName: group.eventTypeName ?? group.EventTypeName ?? "Event",
        eventDate: group.eventDate ?? group.EventDate,
        taskIds: new Set(
          (group.tasks || group.Tasks || []).map((task) => Number(task.taskId ?? task.TaskId))
        ),
      })),
    [taskGroups]
  );

  // Keep event picker in sync when groups load (default: all events selected).
  useEffect(() => {
    const ids = reservationEventOptions.map((e) => e.eventType).filter((id) => id > 0);
    setPickedEventTypeIds((prev) => {
      if (!ids.length) return [];
      if (!prev.length) return ids;
      const stillValid = prev.filter((id) => ids.includes(Number(id)));
      return stillValid.length ? stillValid : ids;
    });
  }, [reservationEventOptions]);

  // Template is "already added" for the currently selected target event(s).
  const addedTemplateIds = useMemo(() => {
    const targets =
      pickedEventTypeIds.length > 0
        ? reservationEventOptions.filter((e) => pickedEventTypeIds.map(Number).includes(e.eventType))
        : reservationEventOptions;
    if (!targets.length) return new Set();

    const allTaskIds = new Set(targets.flatMap((e) => [...e.taskIds]));
    const fullyAdded = new Set();
    allTaskIds.forEach((taskId) => {
      if (targets.every((e) => e.taskIds.has(taskId))) fullyAdded.add(taskId);
    });
    return fullyAdded;
  }, [reservationEventOptions, pickedEventTypeIds]);

  const flatTasks = useMemo(
    () => taskGroups.flatMap((group) => group.tasks || group.Tasks || []),
    [taskGroups]
  );

  const selectedTasks = useMemo(
    () => flatTasks.filter((task) => selectedIds.map(Number).includes(Number(task.id ?? task.Id))),
    [flatTasks, selectedIds]
  );

  const blockedDeleteTasks = useMemo(
    () => selectedTasks.filter((task) => !taskCanDelete(task)),
    [selectedTasks]
  );

  const deletableSelectedIds = useMemo(
    () => selectedTasks.filter((task) => taskCanDelete(task)).map((task) => task.id ?? task.Id),
    [selectedTasks]
  );

  const togglePickedId = (id) => {
    if (addedTemplateIds.has(Number(id))) return;
    const numId = Number(id);
    setPickedIds((prev) => {
      const has = prev.map(Number).includes(numId);
      return has ? prev.filter((x) => Number(x) !== numId) : [...prev, id];
    });
  };

  const availableTemplateIds = templates
    .map((task) => task.id ?? task.Id)
    .filter((id) => !addedTemplateIds.has(Number(id)));

  const allAvailablePicked =
    availableTemplateIds.length > 0 &&
    availableTemplateIds.every((id) => pickedIds.map(Number).includes(Number(id)));
  const someAvailablePicked =
    availableTemplateIds.some((id) => pickedIds.map(Number).includes(Number(id))) && !allAvailablePicked;

  const toggleSelectAllTemplates = () => {
    if (allAvailablePicked) setPickedIds([]);
    else setPickedIds(availableTemplateIds);
  };

  const setSelected = (ids) => onSelectTasks?.(ids);

  const toggleSelectedTaskId = (id) => {
    const numId = Number(id);
    const has = selectedIds.map(Number).includes(numId);
    setSelected(has ? selectedIds.filter((x) => Number(x) !== numId) : [...selectedIds, id]);
  };

  const clearSelection = () => setSelected([]);

  const togglePickedEventType = (eventType) => {
    const num = Number(eventType);
    setPickedEventTypeIds((prev) => {
      const has = prev.map(Number).includes(num);
      return has ? prev.filter((x) => Number(x) !== num) : [...prev, num];
    });
  };

  const allEventsPicked =
    reservationEventOptions.length > 0 &&
    reservationEventOptions.every((e) => pickedEventTypeIds.map(Number).includes(e.eventType));

  const targetEventsForAdd = useMemo(() => {
    if (!reservationEventOptions.length) return [];
    if (!pickedEventTypeIds.length) return reservationEventOptions;
    return reservationEventOptions.filter((e) => pickedEventTypeIds.map(Number).includes(e.eventType));
  }, [reservationEventOptions, pickedEventTypeIds]);

  const missingEventsForTemplate = useCallback(
    (taskId) =>
      targetEventsForAdd.filter((e) => !e.taskIds.has(Number(taskId))).map((e) => e.eventTypeName),
    [targetEventsForAdd]
  );

  const closeAddPanel = useCallback(() => {
    setAddPanelOpen(false);
    setPickedIds([]);
    setTemplateSearch("");
    setShowAlreadyAdded(false);
  }, []);

  const openAddPanel = () => {
    if (!enabled) {
      toast.info("Task work unlocks after handover to After Wedding Manager");
      return;
    }
    setAddPanelOpen(true);
  };

  const handleAddSelected = async () => {
    const idsToAdd = pickedIds.filter((id) => !addedTemplateIds.has(Number(id)));
    if (!idsToAdd.length) {
      toast.error("Select at least one task");
      return;
    }
    if (reservationEventOptions.length > 0 && pickedEventTypeIds.length === 0) {
      toast.error("Select at least one event to add the task to");
      return;
    }
    setAddingSelected(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BASE_URL}/PhotographyTask/AddSelectedTasks/${reservationId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          taskIds: idsToAdd,
          eventTypeIds: pickedEventTypeIds.map(Number),
        }),
      });
      const data = await response.json();
      if (isSuccess(data)) {
        const result = data.result ?? data.Result ?? {};
        const addedIds = (result.addedTaskIds ?? result.AddedTaskIds ?? []).map(Number).filter((id) => id > 0);
        const count = addedIds.length || idsToAdd.length;
        toast.success(
          count === 1
            ? "Selected task added — choose sub-tasks next"
            : `${count} selected tasks added — choose sub-tasks next`
        );
        setNewlyAddedTaskIds(addedIds);
        await fetchTasks();
        clearSelection();
        closeAddPanel();
        onChanged?.();
      } else {
        toast.error(data.message || data.Message || "Failed to add the selected tasks");
      }
    } catch {
      toast.error("Failed to add the selected tasks");
    } finally {
      setAddingSelected(false);
    }
  };

  const taskMatchesListFilter = (task) => {
    if (listFilter === "all") return true;
    const subs = task.subTasks || task.SubTasks || [];
    const overdue =
      !!(task.isOverdue ?? task.IsOverdue) || subs.some((s) => s.isOverdue || s.IsOverdue);
    const status = getAssignmentUiStatus(task);
    if (listFilter === "overdue") return overdue;
    if (listFilter === "unassigned") return status === "notAssigned";
    if (listFilter === "completed") return status === "completed" || !!(task.isCompleted ?? task.IsCompleted);
    return true;
  };

  const handleAddSubTasks = async (reservationTaskId, subTaskIds) => {
    const ids = (subTaskIds || []).map(Number).filter((id) => id > 0);
    if (!reservationTaskId || !ids.length) {
      toast.error("Select at least one sub-task");
      return false;
    }
    setUpdating((prev) => ({ ...prev, [`add-subs-${reservationTaskId}`]: true }));
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BASE_URL}/PhotographyTask/AddSelectedSubTasks/${reservationId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reservationTaskId: Number(reservationTaskId), subTaskIds: ids }),
      });
      const data = await response.json();
      if (isSuccess(data)) {
        toast.success(data.message || data.Message || "Sub-tasks added");
        setNewlyAddedTaskIds((prev) => prev.filter((id) => Number(id) !== Number(reservationTaskId)));
        await fetchTasks();
        onChanged?.();
        return true;
      }
      toast.error(data.message || data.Message || "Failed to add sub-tasks");
      return false;
    } catch {
      toast.error("Failed to add sub-tasks");
      return false;
    } finally {
      setUpdating((prev) => ({ ...prev, [`add-subs-${reservationTaskId}`]: false }));
    }
  };

  const handleRemoveSubTask = async () => {
    const id = removeSubTaskTarget?.id ?? removeSubTaskTarget?.Id;
    if (!id) return;
    setRemovingSubTask(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BASE_URL}/PhotographyTask/RemoveReservationSubTask/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (isSuccess(data)) {
        toast.success(data.message || data.Message || "Sub-task removed");
        setRemoveSubTaskTarget(null);
        await fetchTasks();
        onChanged?.();
      } else {
        toast.error(data.message || data.Message || "Failed to remove sub-task");
      }
    } catch {
      toast.error("Failed to remove sub-task");
    } finally {
      setRemovingSubTask(false);
    }
  };

  const openAssignForTargets = (targets) => {
    if (!enabled) {
      toast.info("Task assignment unlocks after handover to After Wedding Manager");
      return;
    }
    const list = (targets || []).filter((t) => t?.reservationTaskId);
    if (!list.length) return;
    setAssignTargets(list);
    setSelectedTechnician(null);
    setAssignNotes("");
    setAssignOpen(true);
  };

  const handleGenerate = async () => {
    if (!enabled) {
      toast.info("Task work unlocks after handover to After Wedding Manager");
      return;
    }
    setGenerating(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${BASE_URL}/PhotographyTask/GenerateTasksForReservation/${reservationId}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await response.json();
      if (isSuccess(data)) {
        toast.success(data.message || data.Message || "Tasks generated");
        await fetchTasks();
        onChanged?.();
      } else {
        toast.error(data.message || data.Message || "Failed to generate tasks");
      }
    } catch {
      toast.error("Failed to generate tasks");
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleTask = async (taskId, isCompleted) => {
    if (!enabled) {
      toast.info("Task work unlocks after handover to After Wedding Manager");
      return;
    }
    setUpdating((prev) => ({ ...prev, [`task-${taskId}`]: true }));
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BASE_URL}/PhotographyTask/ToggleTaskCompletion`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reservationTaskId: taskId, isCompleted }),
      });
      const data = await response.json();
      if (isSuccess(data)) {
        fetchTasks();
      } else {
        toast.error(data.message || "Failed to update task");
      }
    } catch {
      toast.error("Failed to update task");
    } finally {
      setUpdating((prev) => ({ ...prev, [`task-${taskId}`]: false }));
    }
  };

  const handleToggleSubTask = async (subTaskId, isCompleted) => {
    if (!enabled) {
      toast.info("Task work unlocks after handover to After Wedding Manager");
      return;
    }
    setUpdating((prev) => ({ ...prev, [`subtask-${subTaskId}`]: true }));
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BASE_URL}/PhotographyTask/ToggleSubTaskCompletion`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reservationSubTaskId: subTaskId, isCompleted }),
      });
      const data = await response.json();
      if (isSuccess(data)) {
        fetchTasks();
      } else {
        toast.error(data.message || "Failed to update sub-task");
      }
    } catch {
      toast.error("Failed to update sub-task");
    } finally {
      setUpdating((prev) => ({ ...prev, [`subtask-${subTaskId}`]: false }));
    }
  };

  const openBulkAssign = (idsOverride) => {
    if (!enabled) {
      toast.info("Task assignment unlocks after handover to After Wedding Manager");
      return;
    }
    const ids = Array.isArray(idsOverride) && idsOverride.length ? idsOverride : selectedIds;
    if (!ids.length) return;
    if (Array.isArray(idsOverride) && idsOverride.length) setSelected(idsOverride);
    openAssignForTargets(
      ids.map((id) => ({ reservationTaskId: Number(id), reservationSubTaskId: null }))
    );
  };

  const openBulkDelete = () => {
    if (!enabled) {
      toast.info("Task work unlocks after handover to After Wedding Manager");
      return;
    }
    if (!selectedIds.length) return;
    if (deletableSelectedIds.length === 0) {
      toast.error(
        blockedDeleteTasks.length === 1
          ? "Task could not be deleted because work has already started."
          : "None of the selected tasks could be deleted because work has already started."
      );
      return;
    }
    setDeleteOpen(true);
  };

  const resolveAssignTargets = () => {
    if (assignTargets.length) return assignTargets;
    return selectedIds.map((id) => ({ reservationTaskId: Number(id), reservationSubTaskId: null }));
  };

  const assignViaLegacyLoop = async (token, technicianId) => {
    let successCount = 0;
    let lastError = "";
    const targets = resolveAssignTargets();
    for (const target of targets) {
      const res = await fetch(`${BASE_URL}/PhotographyTaskBoard/AssignTask`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reservationTaskId: Number(target.reservationTaskId),
          reservationSubTaskId: target.reservationSubTaskId != null ? Number(target.reservationSubTaskId) : null,
          technicianId: Number(technicianId),
          notes: assignNotes || null,
        }),
      });
      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (res.ok && isSuccess(data)) successCount += 1;
      else lastError = data?.message || data?.Message || `Assign failed (${res.status})`;
    }
    return { successCount, lastError, total: targets.length };
  };

  const handleBulkAssign = async () => {
    const technicianId = selectedTechnician?.id ?? selectedTechnician?.Id;
    if (!technicianId) {
      toast.error("Please select a technician");
      return;
    }
    const targets = resolveAssignTargets();
    if (!targets.length) {
      toast.error("Select at least one task");
      return;
    }
    const parentOnlyIds = targets
      .filter((t) => t.reservationSubTaskId == null)
      .map((t) => Number(t.reservationTaskId));
    const hasSubTargets = targets.some((t) => t.reservationSubTaskId != null);
    setAssigning(true);
    try {
      const token = localStorage.getItem("token");

      // BulkAssign only supports parent tasks; sub-task assigns always use AssignTask loop.
      if (hasSubTargets || parentOnlyIds.length !== targets.length) {
        const { successCount, lastError, total } = await assignViaLegacyLoop(token, technicianId);
        if (successCount === total) {
          toast.success(
            successCount === 1
              ? "Assigned successfully"
              : `${successCount} items assigned to the same technician`
          );
          setAssignOpen(false);
          setAssignTargets([]);
          clearSelection();
          await fetchTasks();
          onChanged?.();
        } else if (successCount > 0) {
          toast.warning(`Assigned ${successCount} of ${total}. ${lastError}`);
          setAssignOpen(false);
          setAssignTargets([]);
          await fetchTasks();
          onChanged?.();
        } else {
          toast.error(lastError || "Failed to assign");
        }
        return;
      }

      const response = await fetch(`${BASE_URL}/PhotographyTaskBoard/BulkAssign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reservationId: Number(reservationId),
          taskIds: parentOnlyIds,
          technicianId: Number(technicianId),
          notes: assignNotes || null,
        }),
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      // New endpoint not deployed yet (404) — fall back to existing AssignTask.
      if (response.status === 404) {
        const { successCount, lastError, total } = await assignViaLegacyLoop(token, technicianId);
        if (successCount === total) {
          toast.success(
            successCount === 1
              ? "Task assigned successfully"
              : `${successCount} tasks assigned to the same technician`
          );
          setAssignOpen(false);
          setAssignTargets([]);
          clearSelection();
          await fetchTasks();
          onChanged?.();
        } else if (successCount > 0) {
          toast.warning(`Assigned ${successCount} of ${total}. ${lastError}`);
          setAssignOpen(false);
          setAssignTargets([]);
          clearSelection();
          await fetchTasks();
          onChanged?.();
        } else {
          toast.error(lastError || "Failed to assign tasks");
        }
        return;
      }

      if (response.ok && isSuccess(data)) {
        toast.success(data.message || data.Message || "Tasks assigned successfully");
        setAssignOpen(false);
        setAssignTargets([]);
        clearSelection();
        await fetchTasks();
        onChanged?.();
      } else {
        toast.error(
          data?.message ||
            data?.Message ||
            (!response.ok ? `Failed to assign tasks (${response.status})` : "Failed to assign tasks")
        );
      }
    } catch (err) {
      console.error("Bulk assign failed", err);
      toast.error("Failed to assign tasks");
    } finally {
      setAssigning(false);
    }
  };

  const handleBulkDelete = async () => {
    setDeleting(true);
    try {
      const token = localStorage.getItem("token");
      const idsToDelete = deletableSelectedIds.map(Number);
      const response = await fetch(`${BASE_URL}/PhotographyTask/BulkDelete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reservationId: Number(reservationId),
          taskIds: selectedIds.map(Number),
        }),
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (response.status === 404) {
        let deleted = 0;
        let lastError = "";
        for (const taskId of idsToDelete) {
          const res = await fetch(`${BASE_URL}/PhotographyTask/RemoveReservationTask/${taskId}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          });
          let row = null;
          try {
            row = await res.json();
          } catch {
            row = null;
          }
          if (res.ok && isSuccess(row)) deleted += 1;
          else lastError = row?.message || row?.Message || `Delete failed (${res.status})`;
        }
        const skipped = blockedDeleteTasks.length;
        if (deleted === 0) {
          toast.error(lastError || "Failed to delete tasks");
        } else {
          const msg =
            skipped > 0
              ? `${deleted} task${deleted === 1 ? "" : "s"} deleted. ${skipped} task${skipped === 1 ? "" : "s"} could not be deleted because work has already started.`
              : deleted === 1
                ? "1 task deleted."
                : `${deleted} tasks deleted.`;
          toast.success(msg);
          setDeleteOpen(false);
          clearSelection();
          await fetchTasks();
          onChanged?.();
        }
        return;
      }

      if (response.ok && isSuccess(data)) {
        toast.success(data.message || data.Message || "Tasks deleted");
        setDeleteOpen(false);
        clearSelection();
        await fetchTasks();
        onChanged?.();
      } else {
        toast.error(
          data?.message ||
            data?.Message ||
            (!response.ok ? `Failed to delete tasks (${response.status})` : "Failed to delete tasks")
        );
      }
    } catch (err) {
      console.error("Bulk delete failed", err);
      toast.error("Failed to delete tasks");
    } finally {
      setDeleting(false);
    }
  };

  // Progress / counters use only added sub-tasks; parent alone counts when no sub-tasks were added.
  const countTaskUnits = (task) => {
    const subs = task?.subTasks || task?.SubTasks || [];
    if (subs.length > 0) return { total: subs.length, completed: subs.filter((s) => s.isCompleted || s.IsCompleted).length };
    return { total: 1, completed: task?.isCompleted || task?.IsCompleted ? 1 : 0 };
  };

  const getProgress = (tasks) => {
    const list = tasks || [];
    const totals = list.reduce(
      (acc, t) => {
        const u = countTaskUnits(t);
        return { total: acc.total + u.total, completed: acc.completed + u.completed };
      },
      { total: 0, completed: 0 }
    );
    return totals.total > 0 ? Math.round((totals.completed / totals.total) * 100) : 0;
  };

  const workUnits = useMemo(() => {
    return flatTasks.reduce(
      (acc, t) => {
        const u = countTaskUnits(t);
        const subs = t.subTasks || t.SubTasks || [];
        const overdue =
          subs.length > 0
            ? subs.filter((s) => s.isOverdue || s.IsOverdue).length
            : t.isOverdue || t.IsOverdue
              ? 1
              : 0;
        return {
          total: acc.total + u.total,
          completed: acc.completed + u.completed,
          overdue: acc.overdue + overdue,
        };
      },
      { total: 0, completed: 0, overdue: 0 }
    );
  }, [flatTasks]);

  const totalTasks = workUnits.total;
  const completedTasks = workUnits.completed;
  const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const totalOverdue = workUnits.overdue;

  const selectionCount = selectedIds.length;

  const emptyState = (
    <Box sx={{ p: 3, textAlign: "center" }}>
      <Typography variant="body2" color="text.secondary" mb={1.5}>
        {!enabled
          ? "Tasks will be available after handover to After Wedding Manager."
          : chooseTasks
            ? "No tasks yet. Click + Add tasks"
            : "No tasks for this reservation yet."}
      </Typography>
      {enabled && !chooseTasks && (
        <>
          <Button
            size="small"
            variant="contained"
            startIcon={generating ? <CircularProgress size={14} color="inherit" /> : <PlaylistAddCheckIcon />}
            onClick={handleGenerate}
            disabled={generating}
            sx={{ textTransform: "none", minHeight: 44 }}
          >
            {generating ? "Generating…" : "Generate Tasks"}
          </Button>
          <Typography variant="caption" color="text.secondary" display="block" mt={1}>
            Uses active task templates for this event type.
          </Typography>
        </>
      )}
      {enabled && chooseTasks && (
        <Button
          size="small"
          variant="contained"
          startIcon={<AddIcon />}
          onClick={openAddPanel}
          sx={{ textTransform: "none", minHeight: 44 }}
        >
          + Add tasks
        </Button>
      )}
    </Box>
  );

  const searchableTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return templates.filter((task) => {
      const name = String(task.name ?? task.Name ?? "").toLowerCase();
      return !q || name.includes(q);
    });
  }, [templates, templateSearch]);

  const availableTemplates = searchableTemplates.filter(
    (task) => !addedTemplateIds.has(Number(task.id ?? task.Id))
  );
  const alreadyAddedTemplates = searchableTemplates.filter((task) =>
    addedTemplateIds.has(Number(task.id ?? task.Id))
  );
  const visibleAvailableIds = availableTemplates.map((task) => task.id ?? task.Id);
  const allVisibleAvailablePicked =
    visibleAvailableIds.length > 0 &&
    visibleAvailableIds.every((id) => pickedIds.map(Number).includes(Number(id)));
  const someVisibleAvailablePicked =
    visibleAvailableIds.some((id) => pickedIds.map(Number).includes(Number(id))) &&
    !allVisibleAvailablePicked;
  const toggleSelectVisibleTemplates = () => {
    if (allVisibleAvailablePicked) {
      setPickedIds((prev) =>
        prev.filter((id) => !visibleAvailableIds.map(Number).includes(Number(id)))
      );
    } else {
      setPickedIds((prev) => {
        const merged = [...prev];
        visibleAvailableIds.forEach((id) => {
          if (!merged.map(Number).includes(Number(id))) merged.push(id);
        });
        return merged;
      });
    }
  };

  const templatePicker =
    chooseTasks && enabled ? (
      <Collapse in={addPanelOpen} timeout={220} unmountOnExit>
        <Box
          role="region"
          aria-label="Add tasks panel"
          onKeyDown={(e) => {
            if (e.key === "Escape" && !addingSelected) {
              e.stopPropagation();
              closeAddPanel();
            }
          }}
          sx={{
            mb: 1.5,
            border: "1px solid #e0e0e0",
            borderRadius: 1.5,
            bgcolor: "#fff",
            overflow: "hidden",
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ px: 1.5, py: 1, borderBottom: "1px solid #eee", bgcolor: "#fafafa" }}
          >
            <Typography variant="caption" fontWeight={700}>
              Add tasks
            </Typography>
            <IconButton
              size="small"
              onClick={closeAddPanel}
              disabled={addingSelected}
              aria-label="Close add tasks panel"
              sx={{ minWidth: 44, minHeight: 44 }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>

          <Box sx={{ p: 1.5 }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.75}>
              Step 1 · Add to events
            </Typography>
            {reservationEventOptions.length === 0 ? (
              <Typography variant="caption" color="text.secondary">
                No events on this reservation yet.
              </Typography>
            ) : (
              <Stack direction="row" flexWrap="wrap" useFlexGap spacing={0.75} sx={{ mb: 1.5 }}>
                <Chip
                  size="small"
                  clickable
                  icon={allEventsPicked ? <CheckIcon sx={{ fontSize: "16px !important" }} /> : undefined}
                  label="All events"
                  color={allEventsPicked ? "primary" : "default"}
                  variant={allEventsPicked ? "filled" : "outlined"}
                  onClick={() =>
                    setPickedEventTypeIds(
                      allEventsPicked ? [] : reservationEventOptions.map((e) => e.eventType)
                    )
                  }
                  sx={{ height: 32, fontWeight: 600 }}
                />
                {reservationEventOptions.map((evt) => {
                  const checked = pickedEventTypeIds.map(Number).includes(evt.eventType);
                  return (
                    <Chip
                      key={evt.eventType}
                      size="small"
                      clickable
                      icon={checked ? <CheckIcon sx={{ fontSize: "16px !important" }} /> : undefined}
                      label={`${evt.eventTypeName}${evt.eventDate ? ` · ${formatDate(evt.eventDate)}` : ""}`}
                      color={checked ? "primary" : "default"}
                      variant={checked ? "filled" : "outlined"}
                      onClick={() => togglePickedEventType(evt.eventType)}
                      sx={{ height: 32, maxWidth: "100%" }}
                    />
                  );
                })}
              </Stack>
            )}

            <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.75}>
              Step 2 · Choose tasks
            </Typography>
            {templates.length === 0 ? (
              <Typography variant="caption" color="text.secondary">
                No active Post Wedding Task templates available.
              </Typography>
            ) : (
              <>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1}
                  alignItems={{ xs: "stretch", sm: "center" }}
                  mb={1}
                >
                  <TextField
                    size="small"
                    placeholder="Search tasks"
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    InputProps={{
                      startAdornment: <SearchIcon sx={{ fontSize: 18, color: "text.secondary", mr: 0.75 }} />,
                    }}
                    sx={{ flex: 1, minWidth: 0 }}
                    inputProps={{ "aria-label": "Search tasks" }}
                  />
                  <FormControlLabel
                    sx={{ ml: 0, mr: 0, "& .MuiFormControlLabel-label": { fontSize: 12 } }}
                    control={
                      <Checkbox
                        size="small"
                        checked={allVisibleAvailablePicked}
                        indeterminate={someVisibleAvailablePicked}
                        onChange={toggleSelectVisibleTemplates}
                        disabled={visibleAvailableIds.length === 0}
                        sx={{ p: 0.5, minWidth: 44, minHeight: 44 }}
                        inputProps={{ "aria-label": "Select all available tasks" }}
                      />
                    }
                    label="Select all"
                  />
                </Stack>

                <Box
                  sx={{
                    maxHeight: 220,
                    overflowY: "auto",
                    border: "1px solid #eee",
                    borderRadius: 1,
                    bgcolor: "#fff",
                  }}
                >
                  {availableTemplates.length === 0 && !showAlreadyAdded ? (
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", p: 1.5 }}>
                      {templateSearch.trim()
                        ? "No tasks match your search."
                        : "All matching tasks are already added on the selected events."}
                    </Typography>
                  ) : (
                    availableTemplates.map((task) => {
                      const id = task.id ?? task.Id;
                      const name = task.name ?? task.Name;
                      const days = task.daysAfterEvent ?? task.DaysAfterEvent;
                      const missing = missingEventsForTemplate(id);
                      const partial = missing.length > 0 && missing.length < targetEventsForAdd.length;
                      return (
                        <Stack
                          key={id}
                          direction="row"
                          alignItems="center"
                          spacing={0.75}
                          sx={{
                            px: 1,
                            py: 0.25,
                            minHeight: 44,
                            borderBottom: "1px solid #f3f3f3",
                            "&:last-child": { borderBottom: 0 },
                          }}
                        >
                          <Checkbox
                            size="small"
                            checked={pickedIds.map(Number).includes(Number(id))}
                            onChange={() => togglePickedId(id)}
                            sx={{ p: 0.5, minWidth: 44, minHeight: 44 }}
                            inputProps={{ "aria-label": `Select ${name}` }}
                          />
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography variant="caption" fontWeight={600} noWrap display="block">
                              {name}
                            </Typography>
                            {partial && (
                              <Typography variant="caption" color="warning.main" sx={{ fontSize: 10 }}>
                                Missing on: {missing.join(", ")}
                              </Typography>
                            )}
                          </Box>
                          {days != null && (
                            <Chip
                              size="small"
                              label={`+${days} day${Number(days) === 1 ? "" : "s"}`}
                              variant="outlined"
                              sx={{ height: 22, fontSize: 10, color: "text.secondary" }}
                            />
                          )}
                        </Stack>
                      );
                    })
                  )}

                  {alreadyAddedTemplates.length > 0 && (
                    <Box sx={{ borderTop: "1px solid #eee" }}>
                      <Button
                        size="small"
                        onClick={() => setShowAlreadyAdded((v) => !v)}
                        sx={{ textTransform: "none", px: 1.25, minHeight: 40, justify: "block", width: "100%" }}
                      >
                        {showAlreadyAdded ? "Hide" : "Show"} already added ({alreadyAddedTemplates.length})
                      </Button>
                      <Collapse in={showAlreadyAdded}>
                        {alreadyAddedTemplates.map((task) => {
                          const id = task.id ?? task.Id;
                          const name = task.name ?? task.Name;
                          const days = task.daysAfterEvent ?? task.DaysAfterEvent;
                          return (
                            <Stack
                              key={`added-${id}`}
                              direction="row"
                              alignItems="center"
                              spacing={0.75}
                              sx={{ px: 1, py: 0.25, minHeight: 44, opacity: 0.55 }}
                            >
                              <Checkbox size="small" disabled checked sx={{ p: 0.5, minWidth: 44, minHeight: 44 }} />
                              <Typography variant="caption" sx={{ flex: 1 }} noWrap>
                                {name}
                              </Typography>
                              <Chip size="small" label="Added" sx={{ height: 20, fontSize: 10 }} />
                              {days != null && (
                                <Chip
                                  size="small"
                                  label={`+${days}d`}
                                  variant="outlined"
                                  sx={{ height: 20, fontSize: 10 }}
                                />
                              )}
                            </Stack>
                          );
                        })}
                      </Collapse>
                    </Box>
                  )}
                </Box>
              </>
            )}
          </Box>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 1,
              px: 1.5,
              py: 1,
              borderTop: "1px solid #eee",
              bgcolor: "#fafafa",
              position: "sticky",
              bottom: 0,
            }}
          >
            <Typography variant="caption" color="text.secondary">
              {pickedIds.length} task{pickedIds.length === 1 ? "" : "s"} to{" "}
              {pickedEventTypeIds.length || reservationEventOptions.length} event
              {(pickedEventTypeIds.length || reservationEventOptions.length) === 1 ? "" : "s"} selected
            </Typography>
            <Stack direction="row" spacing={1} sx={{ width: { xs: "100%", sm: "auto" } }}>
              <Button
                size="small"
                onClick={closeAddPanel}
                disabled={addingSelected}
                sx={{ textTransform: "none", minHeight: 44, flex: { xs: 1, sm: "none" } }}
              >
                Cancel
              </Button>
              <Button
                size="small"
                variant="contained"
                onClick={handleAddSelected}
                disabled={
                  addingSelected ||
                  pickedIds.length === 0 ||
                  (reservationEventOptions.length > 0 && pickedEventTypeIds.length === 0)
                }
                sx={{ textTransform: "none", minHeight: 44, flex: { xs: 1, sm: "none" } }}
              >
                {addingSelected ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  "Add selected tasks"
                )}
              </Button>
            </Stack>
          </Box>
        </Box>
      </Collapse>
    ) : null;

  const bulkBar = chooseTasks && selectionCount > 0 && (
    <Slide direction="down" in={selectionCount > 0} mountOnEnter unmountOnExit>
      <Box
        sx={{
          mb: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
          px: 1,
          py: 0.75,
          border: "1px solid #bbdefb",
          borderRadius: 1,
          bgcolor: "#e3f2fd",
        }}
      >
        <Typography variant="caption" fontWeight={700} color="#1565c0">
          {selectionCount} selected
        </Typography>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <Tooltip title="Assign technician">
            <span>
              <IconButton
                size="small"
                color="primary"
                onClick={openBulkAssign}
                disabled={!enabled || assigning}
                aria-label="Assign technician"
                sx={{ minWidth: 44, minHeight: 44 }}
              >
                <AssignmentIndIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Delete selected tasks">
            <span>
              <IconButton
                size="small"
                color="error"
                onClick={openBulkDelete}
                disabled={!enabled || deleting}
                aria-label="Delete selected tasks"
                sx={{ minWidth: 44, minHeight: 44 }}
              >
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Button size="small" onClick={clearSelection} sx={{ textTransform: "none", minHeight: 44 }}>
            Clear
          </Button>
        </Stack>
      </Box>
    </Slide>
  );

  const listFilterBar = chooseTasks && taskGroups.length > 0 && (
    <Stack direction="row" flexWrap="wrap" useFlexGap spacing={0.75} sx={{ mb: 1, px: 0.25 }}>
      {[
        { id: "all", label: "All" },
        { id: "overdue", label: "Overdue" },
        { id: "unassigned", label: "Unassigned" },
        { id: "completed", label: "Completed" },
      ].map((f) => (
        <Chip
          key={f.id}
          size="small"
          clickable
          label={f.label}
          color={listFilter === f.id ? "primary" : "default"}
          variant={listFilter === f.id ? "filled" : "outlined"}
          onClick={() => setListFilter(f.id)}
          sx={{ height: 28, fontWeight: listFilter === f.id ? 700 : 500 }}
        />
      ))}
    </Stack>
  );

  const listBody =
    taskGroups.length === 0 ? (
      emptyState
    ) : (
      taskGroups.map((group) => {
        const eventType = group.eventType ?? group.EventType;
        const eventTypeName = group.eventTypeName ?? group.EventTypeName;
        const eventDate = group.eventDate ?? group.EventDate;
        const allTasks = group.tasks || group.Tasks || [];
        const tasks = allTasks.filter(taskMatchesListFilter);
        const progress = getProgress(allTasks);
        const overdueCount = allTasks.filter((t) => {
          const subs = t.subTasks || t.SubTasks || [];
          return !!(t.isOverdue || t.IsOverdue) || subs.some((s) => s.isOverdue || s.IsOverdue);
        }).length;
        const groupIds = tasks.map((t) => t.id ?? t.Id);
        const selectedInGroup = groupIds.filter((id) => selectedIds.map(Number).includes(Number(id)));
        const allGroupSelected = groupIds.length > 0 && selectedInGroup.length === groupIds.length;
        const someGroupSelected = selectedInGroup.length > 0 && !allGroupSelected;
        const isOpen = expandedGroup === eventType;

        const toggleGroupSelect = (e) => {
          e.stopPropagation();
          if (!chooseTasks) return;
          if (allGroupSelected) {
            setSelected(selectedIds.filter((id) => !groupIds.map(Number).includes(Number(id))));
          } else {
            const merged = [...selectedIds];
            groupIds.forEach((id) => {
              if (!merged.map(Number).includes(Number(id))) merged.push(id);
            });
            setSelected(merged);
          }
        };

        return (
          <Box
            key={eventType}
            sx={{
              borderBottom: "1px solid #e0e0e0",
              "&:last-child": { borderBottom: 0 },
            }}
          >
            <Box
              onClick={() => setExpandedGroup(isOpen ? null : eventType)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setExpandedGroup(isOpen ? null : eventType);
                }
              }}
              role="button"
              tabIndex={0}
              aria-expanded={isOpen}
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1,
                p: 1.25,
                bgcolor: "#fafafa",
                cursor: "pointer",
                "&:hover": { bgcolor: "#f5f5f5" },
                "&:focus-visible": { outline: "2px solid #1976d2", outlineOffset: -2 },
              }}
            >
              <Stack direction="row" alignItems="center" spacing={0.75} sx={{ minWidth: 0 }}>
                {chooseTasks && (
                  <Checkbox
                    size="small"
                    checked={allGroupSelected}
                    indeterminate={someGroupSelected}
                    onClick={toggleGroupSelect}
                    onChange={toggleGroupSelect}
                    disabled={!enabled || groupIds.length === 0}
                    sx={{ p: 0.5, minWidth: 44, minHeight: 44 }}
                    inputProps={{ "aria-label": `Select all tasks in ${eventTypeName}` }}
                  />
                )}
                <Typography variant="caption" fontWeight={700} noWrap>
                  {eventTypeName}
                </Typography>
                <Chip size="small" label={formatDate(eventDate)} variant="outlined" sx={{ height: 20, fontSize: 10 }} />
              </Stack>
              <Stack direction="row" alignItems="center" spacing={0.5}>
                {overdueCount > 0 && (
                  <Tooltip title={`${overdueCount} overdue`}>
                    <WarningIcon sx={{ fontSize: 16, color: "error.main" }} />
                  </Tooltip>
                )}
                <Chip
                  size="small"
                  label={`${progress}%`}
                  sx={{ height: 20, fontSize: 10 }}
                  color={progress === 100 ? "success" : "default"}
                />
                {isOpen ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
              </Stack>
            </Box>
            <Collapse in={isOpen} timeout={220}>
              <LinearProgress
                variant="determinate"
                value={progress}
                sx={{ height: 3 }}
                color={progress === 100 ? "success" : "primary"}
              />
              {chooseTasks && (
                <Box
                  sx={{
                    display: { xs: "none", sm: "grid" },
                    gridTemplateColumns: COL_GRID,
                    columnGap: 1,
                    alignItems: "center",
                    px: 1.5,
                    py: 0.75,
                    bgcolor: "#fafafa",
                    borderBottom: "1px solid #eee",
                  }}
                >
                  <Box />
                  <Typography variant="caption" fontWeight={700} color="text.secondary" noWrap>
                    Task
                  </Typography>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" noWrap>
                    Technician
                  </Typography>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" noWrap>
                    Status
                  </Typography>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" textAlign="right" noWrap>
                    Due
                  </Typography>
                </Box>
              )}
              {tasks.length === 0 ? (
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", px: 1.5, py: 1.5 }}>
                  {listFilter === "all" ? "No tasks in this event yet." : "No tasks match this filter."}
                </Typography>
              ) : (
                tasks.map((task, idx) => (
                  <Box key={task.id || task.Id}>
                    {idx > 0 && <Divider />}
                    <TaskItem
                      task={task}
                      onToggle={handleToggleTask}
                      onToggleSubTask={handleToggleSubTask}
                      updating={updating}
                      disabled={!enabled}
                      selectable={chooseTasks}
                      selectionOnly={chooseTasks}
                      selected={selectedIds.map(Number).includes(Number(task.id ?? task.Id))}
                      onSelect={toggleSelectedTaskId}
                      onAssignClick={(taskId) => openBulkAssign([taskId])}
                      autoExpand={newlyAddedTaskIds.map(Number).includes(Number(task.id ?? task.Id))}
                      showSubTaskPicker={chooseTasks}
                      onAddSubTasks={handleAddSubTasks}
                      onRemoveSubTask={(sub) => setRemoveSubTaskTarget(sub)}
                      onAssignSubTasks={(targets) => openAssignForTargets(targets)}
                    />
                  </Box>
                ))
              )}
            </Collapse>
          </Box>
        );
      })
    );

  const header = (
    <Box
      display="flex"
      alignItems="center"
      justifyContent="space-between"
      flexWrap="wrap"
      gap={1}
      mb={embedded ? 1 : 0}
    >
      <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
        <AssignmentIcon sx={{ color: "#9c27b0", fontSize: embedded ? 18 : 20 }} />
        <Typography
          variant="subtitle2"
          sx={{ fontWeight: 700, color: embedded ? "inherit" : "#9c27b0" }}
        >
          Tasks {`(${completedTasks}/${totalTasks})`}
        </Typography>
        {totalOverdue > 0 && (
          <Chip size="small" color="error" label={`${totalOverdue} overdue`} sx={{ height: 20, fontSize: 10 }} />
        )}
        {totalTasks > 0 && (
          <Chip
            size="small"
            label={`${overallProgress}%`}
            color={overallProgress === 100 ? "success" : overallProgress > 50 ? "primary" : "default"}
            sx={{ height: 20, fontSize: 10 }}
          />
        )}
      </Stack>
      {chooseTasks && enabled && (
        <Button
          size="small"
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => (addPanelOpen ? closeAddPanel() : openAddPanel())}
          aria-expanded={addPanelOpen}
          aria-controls="reservation-add-tasks-panel"
          sx={{ textTransform: "none", minHeight: 44, whiteSpace: "nowrap" }}
        >
          {addPanelOpen ? "Close" : "+ Add tasks"}
        </Button>
      )}
    </Box>
  );

  const dialogs = (
    <>
      <Dialog
        open={assignOpen}
        onClose={() => {
          if (!assigning) {
            setAssignOpen(false);
            setAssignTargets([]);
          }
        }}
        maxWidth="xs"
        fullWidth
        onKeyDown={(e) => {
          if (e.key === "Escape" && !assigning) {
            setAssignOpen(false);
            setAssignTargets([]);
          }
        }}
      >
        <DialogTitle>Assign technician</DialogTitle>
        <DialogContent>
          <Typography variant="body2" gutterBottom>
            <strong>{resolveAssignTargets().length || selectionCount}</strong> item
            {(resolveAssignTargets().length || selectionCount) === 1 ? "" : "s"} will get the same technician.
          </Typography>
          <Autocomplete
            options={technicians}
            value={selectedTechnician}
            onChange={(_, value) => setSelectedTechnician(value)}
            getOptionLabel={(option) => {
              if (!option) return "";
              const name = option.userName || option.UserName || "";
              const spec = option.specialization || option.Specialization;
              return spec ? `${name} (${spec})` : name;
            }}
            isOptionEqualToValue={(a, b) => Number(a?.id ?? a?.Id) === Number(b?.id ?? b?.Id)}
            renderOption={(props, option) => (
              <li {...props} key={option.id ?? option.Id}>
                {option.userName || option.UserName}
                {option.specialization || option.Specialization
                  ? ` (${option.specialization || option.Specialization})`
                  : ""}
              </li>
            )}
            renderInput={(params) => (
              <TextField {...params} label="Technician" size="small" sx={{ mt: 1.5 }} autoFocus />
            )}
          />
          <TextField
            fullWidth
            size="small"
            label="Notes (optional)"
            value={assignNotes}
            onChange={(e) => setAssignNotes(e.target.value)}
            multiline
            rows={2}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setAssignOpen(false);
              setAssignTargets([]);
            }}
            disabled={assigning}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleBulkAssign}
            disabled={assigning || !selectedTechnician}
          >
            {assigning ? <CircularProgress size={18} color="inherit" /> : "Assign"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={!!removeSubTaskTarget}
        onClose={() => !removingSubTask && setRemoveSubTaskTarget(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Remove sub-task</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Remove &quot;{removeSubTaskTarget?.subTaskName || removeSubTaskTarget?.SubTaskName}&quot; from this
            task? The parent task will stay.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRemoveSubTaskTarget(null)} disabled={removingSubTask}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleRemoveSubTask}
            disabled={removingSubTask}
          >
            {removingSubTask ? <CircularProgress size={18} color="inherit" /> : "Remove"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={deleteOpen}
        onClose={() => !deleting && setDeleteOpen(false)}
        maxWidth="xs"
        fullWidth
        onKeyDown={(e) => {
          if (e.key === "Escape" && !deleting) setDeleteOpen(false);
        }}
      >
        <DialogTitle>Delete tasks</DialogTitle>
        <DialogContent>
          <Typography variant="body2" gutterBottom>
            Are you sure you want to delete {deletableSelectedIds.length}{" "}
            {deletableSelectedIds.length === 1 ? "task" : "tasks"}?
          </Typography>
          {blockedDeleteTasks.length > 0 && (
            <Box sx={{ mt: 1.5, p: 1, bgcolor: "warning.50", borderRadius: 1, border: "1px solid", borderColor: "warning.light" }}>
              <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>
                {blockedDeleteTasks.length} task{blockedDeleteTasks.length === 1 ? "" : "s"} cannot be deleted:
              </Typography>
              {blockedDeleteTasks.map((task) => (
                <Typography key={task.id ?? task.Id} variant="caption" display="block" color="text.secondary">
                  {task.taskName ?? task.TaskName} — Technician has started work
                </Typography>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)} disabled={deleting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleBulkDelete}
            disabled={deleting || deletableSelectedIds.length === 0}
          >
            {deleting ? <CircularProgress size={18} color="inherit" /> : "Yes, delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );

  if (embedded) {
    return (
      <Box sx={{ mb: 1 }}>
        {header}
        <Box id="reservation-add-tasks-panel">{templatePicker}</Box>
        {chooseTasks && taskGroups.length > 0 && (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.75, px: 0.25 }}>
            Select one or more tasks to assign a technician or delete them.
          </Typography>
        )}
        {listFilterBar}
        {bulkBar}
        {loading ? (
          <Box display="flex" justifyContent="center" py={2}>
            <CircularProgress size={22} />
          </Box>
        ) : (
          <Box sx={{ maxHeight: 420, overflowY: "auto", border: "1px solid #e0e0e0", borderRadius: 1.5 }}>
            {listBody}
          </Box>
        )}
        {dialogs}
      </Box>
    );
  }

  return (
    <Box sx={{ mb: 2 }}>
      <Box
        onClick={() => !loading && setExpanded(!expanded)}
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          cursor: loading ? "default" : "pointer",
          p: 1,
          borderRadius: 1,
          bgcolor: "#f3e5f5",
          "&:hover": { bgcolor: loading ? "#f3e5f5" : "#e1bee7" },
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          <AssignmentIcon sx={{ color: "#9c27b0", fontSize: 20 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#9c27b0" }}>
            Tasks ({completedTasks}/{totalTasks})
          </Typography>
          {totalOverdue > 0 && (
            <Chip size="small" color="error" label={`${totalOverdue} overdue`} sx={{ height: 20, fontSize: 10 }} />
          )}
        </Stack>
        <Stack direction="row" alignItems="center" spacing={1}>
          {loading ? (
            <CircularProgress size={16} />
          ) : (
            <>
              <Chip
                size="small"
                label={`${overallProgress}%`}
                color={overallProgress === 100 ? "success" : overallProgress > 50 ? "primary" : "default"}
                sx={{ height: 20, fontSize: 10 }}
              />
              {expanded ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
            </>
          )}
        </Stack>
      </Box>

      <Collapse in={expanded && !loading}>
        <Box
          sx={{
            maxHeight: 480,
            overflowY: "auto",
            border: "1px solid #e0e0e0",
            borderTop: 0,
            borderRadius: "0 0 4px 4px",
            p: 1,
          }}
        >
          {chooseTasks && enabled && (
            <Box sx={{ mb: 1, display: "flex", justifyContent: "flex-end" }}>
              <Button
                size="small"
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => (addPanelOpen ? closeAddPanel() : openAddPanel())}
                aria-expanded={addPanelOpen}
                sx={{ textTransform: "none", minHeight: 44 }}
              >
                {addPanelOpen ? "Close" : "+ Add tasks"}
              </Button>
            </Box>
          )}
          <Box id="reservation-add-tasks-panel">{templatePicker}</Box>
          {chooseTasks && taskGroups.length > 0 && (
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.75, px: 0.25 }}>
              Select one or more tasks to assign a technician or delete them.
            </Typography>
          )}
          {listFilterBar}
          {bulkBar}
          {listBody}
        </Box>
      </Collapse>
      {dialogs}
    </Box>
  );
}

function StatusBadge({ status }) {
  const config = {
    notAssigned: { label: "Not assigned", color: "#757575", bg: "#f5f5f5", border: "#e0e0e0" },
    pending: { label: "Pending", color: "#b45309", bg: "#fff8e1", border: "#ffe082" },
    inProgress: { label: "In Progress", color: "#1565c0", bg: "#e3f2fd", border: "#90caf9" },
    completed: { label: "Completed", color: "#2e7d32", bg: "#e8f5e9", border: "#a5d6a7" },
  }[status] || { label: "Not assigned", color: "#757575", bg: "#f5f5f5", border: "#e0e0e0" };

  return (
    <Box
      component="span"
      aria-label={`Status: ${config.label}`}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.5,
        px: 1,
        py: 0.25,
        borderRadius: 999,
        bgcolor: config.bg,
        border: `1px solid ${config.border}`,
        color: config.color,
        fontSize: 11,
        fontWeight: 600,
        lineHeight: 1.4,
        maxWidth: "100%",
      }}
    >
      {status === "completed" ? (
        <CheckCircleIcon sx={{ fontSize: 12 }} />
      ) : (
        <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: config.color, flexShrink: 0 }} />
      )}
      <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {config.label}
      </Box>
    </Box>
  );
}

function TechnicianChip({ task, disabled, onAssignClick }) {
  const techName = getTechnicianName(task);
  const hasTech = hasTechnician(task);
  const photo = resolvePhotoUrl(task.technicianPhoto ?? task.TechnicianPhoto);

  if (!hasTech) {
    return (
      <Chip
        size="small"
        variant="outlined"
        icon={<PersonAddAltIcon sx={{ fontSize: "14px !important" }} />}
        label="Unassigned"
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) onAssignClick?.();
        }}
        disabled={disabled}
        aria-label="Unassigned – assign technician"
        sx={{
          height: 26,
          maxWidth: "100%",
          borderStyle: "dashed",
          borderColor: "#bdbdbd",
          color: "#757575",
          bgcolor: "transparent",
          "& .MuiChip-label": { px: 0.75, fontSize: 11 },
          "& .MuiChip-icon": { color: "#9e9e9e", ml: 0.5 },
        }}
      />
    );
  }

  return (
    <Tooltip title={techName || ""}>
      <Chip
        size="small"
        avatar={
          <Avatar
            src={photo || undefined}
            alt={techName || "Technician"}
            sx={{
              width: 22,
              height: 22,
              fontSize: 10,
              bgcolor: photo ? undefined : colorFromName(techName),
              color: "#fff",
            }}
          >
            {initialsFromName(techName)}
          </Avatar>
        }
        label={techName}
        aria-label={`Technician: ${techName}`}
        sx={{
          height: 26,
          maxWidth: "100%",
          bgcolor: "#f3f6fb",
          border: "1px solid #e3e8f0",
          "& .MuiChip-label": {
            px: 0.75,
            fontSize: 11,
            fontWeight: 600,
            overflow: "hidden",
            textOverflow: "ellipsis",
          },
          "& .MuiChip-avatar": { ml: "3px" },
        }}
      />
    </Tooltip>
  );
}

function TaskItem({
  task,
  onToggle,
  onToggleSubTask,
  updating,
  disabled = false,
  selectable = false,
  selectionOnly = false,
  selected = false,
  onSelect,
  onAssignClick,
  autoExpand = false,
  showSubTaskPicker = false,
  onAddSubTasks,
  onRemoveSubTask,
  onAssignSubTasks,
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const id = task.id ?? task.Id;
  const isCompleted = task.isCompleted ?? task.IsCompleted;
  const isOverdue = !!(task.isOverdue ?? task.IsOverdue) && !isCompleted;
  const taskName = task.taskName ?? task.TaskName;
  const dueDate = task.dueDate ?? task.DueDate;
  const subTasks = task.subTasks || task.SubTasks || [];
  const availableSubTasks = task.availableSubTasks || task.AvailableSubTasks || [];
  const templateSubTaskCount = Number(
    task.templateSubTaskCount ?? task.TemplateSubTaskCount ?? availableSubTasks.length ?? 0
  );
  const isUpdating = updating[`task-${id}`];
  const addingSubs = !!updating[`add-subs-${id}`];
  // Assigned sub-tasks stay collapsed until the user opens the dropdown arrow.
  const [showAssignedSubs, setShowAssignedSubs] = useState(false);
  const [pickedSubIds, setPickedSubIds] = useState([]);
  const [selectedAddedSubIds, setSelectedAddedSubIds] = useState([]);
  const [pickerAnchor, setPickerAnchor] = useState(null);
  const pickerOpen = Boolean(pickerAnchor);
  const locked = !taskCanDelete(task);
  const uiStatus = getAssignmentUiStatus(task);
  const assignedOn = task.assignedOn ?? task.AssignedOn;
  const completedOn = task.assignmentCompletedOn ?? task.AssignmentCompletedOn ?? task.completedOn ?? task.CompletedOn;
  const subLine =
    uiStatus === "completed" && completedOn
      ? `Completed on ${formatDate(completedOn)}`
      : (uiStatus === "pending" || uiStatus === "inProgress") && assignedOn
        ? `Assigned on ${formatDate(assignedOn)}`
        : null;

  useEffect(() => {
    // Newly added parent task: keep assigned list closed; only hint to use + Add sub-tasks.
    if (autoExpand) setShowAssignedSubs(false);
  }, [autoExpand]);

  const addedTemplateSubIds = useMemo(
    () => new Set(subTasks.map((s) => Number(s.subTaskId ?? s.SubTaskId))),
    [subTasks]
  );

  const availablePickerIds = availableSubTasks
    .map((s) => s.id ?? s.Id)
    .filter((sid) => !addedTemplateSubIds.has(Number(sid)));

  const allPickerSelected =
    availablePickerIds.length > 0 &&
    availablePickerIds.every((sid) => pickedSubIds.map(Number).includes(Number(sid)));
  const somePickerSelected =
    availablePickerIds.some((sid) => pickedSubIds.map(Number).includes(Number(sid))) && !allPickerSelected;

  const togglePickedSub = (sid) => {
    if (addedTemplateSubIds.has(Number(sid))) return;
    setPickedSubIds((prev) => {
      const has = prev.map(Number).includes(Number(sid));
      return has ? prev.filter((x) => Number(x) !== Number(sid)) : [...prev, sid];
    });
  };

  const toggleSelectAllSubs = () => {
    if (allPickerSelected) setPickedSubIds([]);
    else setPickedSubIds(availablePickerIds);
  };

  const closeSubTaskPicker = () => {
    setPickerAnchor(null);
    setPickedSubIds([]);
  };

  const openSubTaskPicker = (event) => {
    if (disabled || availableSubTasks.length === 0) return;
    setPickerAnchor(event.currentTarget);
  };

  const handleAddPickedSubs = async () => {
    const ok = await onAddSubTasks?.(id, pickedSubIds.filter((sid) => !addedTemplateSubIds.has(Number(sid))));
    if (ok) {
      closeSubTaskPicker();
      setShowAssignedSubs(false);
      setSelectedAddedSubIds([]);
    }
  };

  const toggleAddedSubSelect = (reservationSubId) => {
    setSelectedAddedSubIds((prev) => {
      const has = prev.map(Number).includes(Number(reservationSubId));
      return has ? prev.filter((x) => Number(x) !== Number(reservationSubId)) : [...prev, reservationSubId];
    });
  };

  const rowBg = selected
    ? "rgba(25,118,210,0.08)"
    : isOverdue
      ? "rgba(211,47,47,0.05)"
      : "transparent";

  const expandToggle = (
    <IconButton
      size="small"
      onClick={() => setShowAssignedSubs((v) => !v)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setShowAssignedSubs((v) => !v);
        }
      }}
      aria-expanded={showAssignedSubs}
      aria-label={showAssignedSubs ? `Hide sub-tasks for ${taskName}` : `Show sub-tasks for ${taskName}`}
      sx={{ p: 0.5, minWidth: 44, minHeight: 44 }}
    >
      {showAssignedSubs ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
    </IconButton>
  );

  const subCountChip = (
    <Chip
      size="small"
      label={
        templateSubTaskCount > 0
          ? `${subTasks.length} of ${templateSubTaskCount} sub-tasks added`
          : `${subTasks.length} sub-task${subTasks.length === 1 ? "" : "s"}`
      }
      variant="outlined"
      sx={{ height: 20, fontSize: 10 }}
    />
  );

  const addSubTasksControl =
    showSubTaskPicker && availableSubTasks.length > 0 ? (
            <Box
              sx={{
                display: "block",
                width: "100%",
                maxWidth: "100%",
                mt: 1,
                pl: { xs: 0.5, sm: "88px" },
                boxSizing: "border-box",
                position: "relative",
                zIndex: 1,
              }}
            >
              {autoExpand && subTasks.length === 0 && (
                <Typography variant="caption" color="primary.main" fontWeight={600} display="block" mb={0.75}>
                  Select sub-tasks to add
                </Typography>
              )}
              <Button
                size="small"
                variant="outlined"
                fullWidth
                disabled={disabled || availablePickerIds.length === 0}
                onClick={openSubTaskPicker}
                endIcon={pickerOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                aria-haspopup="dialog"
                aria-expanded={pickerOpen}
                aria-controls={pickerOpen ? `subtask-picker-${id}` : undefined}
                sx={{
                  display: "flex",
                  textTransform: "none",
                  minHeight: 44,
                  width: "100%",
                  maxWidth: 360,
                  borderColor: "#e0e0e0",
                  color: "text.primary",
                  bgcolor: "#fff",
                  justifyContent: "space-between",
                  px: 1.25,
                  "&:hover": { borderColor: "#bdbdbd", bgcolor: "#fafafa" },
                }}
              >
                + Add sub-tasks
                {availablePickerIds.length > 0 ? ` (${availablePickerIds.length})` : ""}
              </Button>
              <Popover
                id={pickerOpen ? `subtask-picker-${id}` : undefined}
                open={pickerOpen}
                anchorEl={pickerAnchor}
                onClose={closeSubTaskPicker}
                anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
                transformOrigin={{ vertical: "top", horizontal: "left" }}
                disableScrollLock
                slotProps={{
                  paper: {
                    sx: {
                      mt: 0.5,
                      width: isMobile
                        ? "calc(100vw - 32px)"
                        : Math.max(pickerAnchor?.offsetWidth || 280, 280),
                      maxWidth: isMobile ? "calc(100vw - 32px)" : 360,
                      border: "1px solid #e0e0e0",
                      borderRadius: 1,
                      boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
                      overflow: "hidden",
                    },
                  },
                }}
              >
                <Box
                  sx={{
                    maxHeight: 240,
                    overflowY: "auto",
                    p: 1,
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.stopPropagation();
                      closeSubTaskPicker();
                    }
                  }}
                >
                  <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>
                    Available sub-tasks
                  </Typography>
                  <FormControlLabel
                    sx={{ ml: 0, mb: 0.25, "& .MuiFormControlLabel-label": { fontSize: 12 } }}
                    control={
                      <Checkbox
                        size="small"
                        checked={allPickerSelected}
                        indeterminate={somePickerSelected}
                        onChange={toggleSelectAllSubs}
                        disabled={disabled || availablePickerIds.length === 0}
                        sx={{ p: 0.5, mr: 0.5, minWidth: 44, minHeight: 44 }}
                        inputProps={{ "aria-label": "Select all available sub-tasks" }}
                      />
                    }
                    label="Select all"
                  />
                  {availableSubTasks.map((sub) => {
                    const sid = sub.id ?? sub.Id;
                    const name = sub.name ?? sub.Name;
                    const already = addedTemplateSubIds.has(Number(sid));
                    return (
                      <Stack
                        key={sid}
                        direction="row"
                        alignItems="center"
                        spacing={0.5}
                        sx={{ opacity: already ? 0.55 : 1, minHeight: 44 }}
                      >
                        <Checkbox
                          size="small"
                          checked={!already && pickedSubIds.map(Number).includes(Number(sid))}
                          disabled={disabled || already}
                          onChange={() => togglePickedSub(sid)}
                          sx={{ p: 0.5, minWidth: 44, minHeight: 44 }}
                          inputProps={{
                            "aria-label": already ? `${name} already added` : `Select ${name}`,
                          }}
                        />
                        <Typography variant="caption" color={already ? "text.disabled" : "text.primary"}>
                          {name}
                          {already ? " · Already added" : ""}
                        </Typography>
                      </Stack>
                    );
                  })}
                </Box>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 0.75,
                    px: 1,
                    py: 0.75,
                    borderTop: "1px solid #eee",
                    bgcolor: "#fafafa",
                  }}
                >
                  <Typography variant="caption" color="text.secondary">
                    {pickedSubIds.length} selected
                  </Typography>
                  <Stack direction="row" spacing={0.75} sx={{ width: { xs: "100%", sm: "auto" } }}>
                    <Button
                      size="small"
                      onClick={closeSubTaskPicker}
                      disabled={addingSubs}
                      sx={{ textTransform: "none", minHeight: 44, flex: { xs: 1, sm: "none" } }}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="small"
                      variant="contained"
                      disabled={disabled || addingSubs || pickedSubIds.length === 0}
                      onClick={handleAddPickedSubs}
                      sx={{ textTransform: "none", minHeight: 44, flex: { xs: 1, sm: "none" } }}
                    >
                      {addingSubs ? (
                        <CircularProgress size={16} color="inherit" />
                      ) : pickedSubIds.length > 0 ? (
                        `Add selected (${pickedSubIds.length})`
                      ) : (
                        "Add selected"
                      )}
                    </Button>
                  </Stack>
                </Box>
              </Popover>
            </Box>
    ) : null;

  const assignedSubsPanel = (
    <Collapse in={showAssignedSubs}>
      <Box
        sx={{
          mt: 1,
          ml: { xs: 0.5, sm: 3 },
          borderLeft: "3px solid #e0e0e0",
          pl: 1.25,
          pb: 1,
        }}
      >
        {subTasks.length === 0 ? (
          <Box
            sx={{
              mb: 1,
              p: 1,
              border: "1px dashed #bdbdbd",
              borderRadius: 1,
              bgcolor: "#fafafa",
              textAlign: "center",
            }}
          >
            <Chip size="small" label="0 sub-tasks" sx={{ height: 20, fontSize: 10, mb: 0.75 }} />
            <Typography variant="caption" color="text.secondary" display="block">
              {availableSubTasks.length > 0
                ? "No sub-tasks added yet — use + Add sub-tasks."
                : "This task has no sub-task templates. Assign the task itself."}
            </Typography>
          </Box>
        ) : (
          <Box sx={{ mb: 1 }}>
            {subTasks.map((subTask) => (
              <AddedSubTaskRow
                key={subTask.id || subTask.Id}
                subTask={subTask}
                disabled={disabled}
                selected={selectedAddedSubIds.map(Number).includes(Number(subTask.id ?? subTask.Id))}
                onSelect={() => toggleAddedSubSelect(subTask.id ?? subTask.Id)}
                onAssign={() =>
                  onAssignSubTasks?.([
                    {
                      reservationTaskId: Number(id),
                      reservationSubTaskId: Number(subTask.id ?? subTask.Id),
                    },
                  ])
                }
                onRemove={() => onRemoveSubTask?.(subTask)}
                isMobile={isMobile}
              />
            ))}
          </Box>
        )}

        {selectedAddedSubIds.length > 0 && (
          <Box
            sx={{
              mb: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 1,
              px: 1,
              py: 0.75,
              border: "1px solid #bbdefb",
              borderRadius: 1,
              bgcolor: "#e3f2fd",
            }}
          >
            <Typography variant="caption" fontWeight={700} color="#1565c0">
              {selectedAddedSubIds.length} selected
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={0.75} sx={{ width: { xs: "100%", sm: "auto" } }}>
              <Button
                size="small"
                variant="outlined"
                startIcon={<AssignmentIndIcon />}
                disabled={disabled}
                onClick={() =>
                  onAssignSubTasks?.(
                    selectedAddedSubIds.map((sid) => ({
                      reservationTaskId: Number(id),
                      reservationSubTaskId: Number(sid),
                    }))
                  )
                }
                sx={{ textTransform: "none", minHeight: 44 }}
              >
                Assign technician
              </Button>
              <Button
                size="small"
                onClick={() => setSelectedAddedSubIds([])}
                sx={{ textTransform: "none", minHeight: 44 }}
              >
                Cancel
              </Button>
            </Stack>
          </Box>
        )}
      </Box>
    </Collapse>
  );

  if (selectionOnly) {
    const nameBlock = (
      <Box minWidth={0} sx={{ overflow: "hidden" }}>
        <Stack direction="row" alignItems="center" spacing={0.5} sx={{ minWidth: 0 }}>
          <Tooltip title={taskName || ""}>
            <Typography
              variant="caption"
              sx={{
                fontWeight: 600,
                textDecoration: isCompleted ? "line-through" : "none",
                color: isCompleted ? "text.disabled" : isOverdue ? "error.main" : "text.primary",
                display: "block",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {taskName}
            </Typography>
          </Tooltip>
          {subCountChip}
        </Stack>
        {subLine && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              fontSize: 10,
              display: "block",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {subLine}
          </Typography>
        )}
      </Box>
    );

    const dueBlock = (
      <Box textAlign="right" sx={{ minWidth: 0, overflow: "hidden" }}>
        <Chip
          size="small"
          label={formatDate(dueDate)}
          color={isOverdue ? "error" : "default"}
          variant="outlined"
          sx={{ height: 22, fontSize: 10, maxWidth: "100%" }}
        />
        {isOverdue && (
          <Typography
            variant="caption"
            color="error.main"
            sx={{ fontSize: 10, display: "block", mt: 0.25, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
          >
            Overdue
          </Typography>
        )}
      </Box>
    );

    const checkbox = (
      <Checkbox
        size="small"
        checked={selected}
        onChange={() => onSelect?.(id)}
        disabled={disabled}
        color="primary"
        sx={{ p: 0.5, minWidth: 44, minHeight: 44 }}
        inputProps={{ "aria-label": `Select ${taskName}` }}
      />
    );

    const statusBlock = (
      <Stack direction="row" alignItems="center" spacing={0.5} sx={{ minWidth: 0, overflow: "hidden" }}>
        <StatusBadge status={uiStatus} />
        {locked && (
          <Tooltip title="Work in progress – cannot delete">
            <LockOutlinedIcon sx={{ fontSize: 14, color: "warning.main", flexShrink: 0 }} aria-label="Work in progress – cannot delete" />
          </Tooltip>
        )}
      </Stack>
    );

    return (
      <Box
        sx={{
          px: 1.5,
          py: 1.25,
          bgcolor: rowBg,
          opacity: disabled ? 0.7 : 1,
          transition: "background-color 120ms ease",
          position: "relative",
          overflow: "visible",
          "&:hover": { bgcolor: selected ? "rgba(25,118,210,0.12)" : isOverdue ? "rgba(211,47,47,0.08)" : "#fafafa" },
        }}
      >
        <Stack spacing={0} sx={{ width: "100%", minWidth: 0 }}>
          {isMobile ? (
            <Stack spacing={1}>
              <Stack direction="row" alignItems="center" spacing={1}>
                {checkbox}
                <Box sx={{ flex: 1, minWidth: 0 }}>{nameBlock}</Box>
                {expandToggle}
                {dueBlock}
              </Stack>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ pl: 4.5, minWidth: 0 }}>
                <Box sx={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
                  <TechnicianChip
                    task={task}
                    disabled={disabled || subTasks.length > 0}
                    onAssignClick={() => onAssignClick?.(id)}
                  />
                </Box>
                {statusBlock}
              </Stack>
            </Stack>
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: COL_GRID,
                columnGap: 1,
                alignItems: "center",
                width: "100%",
                minWidth: 0,
              }}
            >
              <Stack direction="row" alignItems="center" spacing={0} sx={{ minWidth: 0 }}>
                {checkbox}
                {expandToggle}
              </Stack>
              {nameBlock}
              <Box sx={{ minWidth: 0, overflow: "hidden" }}>
                <TechnicianChip
                  task={task}
                  disabled={disabled || subTasks.length > 0}
                  onAssignClick={() => onAssignClick?.(id)}
                />
              </Box>
              {statusBlock}
              {dueBlock}
            </Box>
          )}
          {assignedSubsPanel}
          {addSubTasksControl}
        </Stack>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        px: 1.5,
        py: 0.75,
        bgcolor: rowBg,
        opacity: disabled ? 0.7 : 1,
        "&:hover": { bgcolor: selected ? "rgba(25,118,210,0.12)" : isOverdue ? "rgba(211,47,47,0.08)" : "#fafafa" },
      }}
    >
      <Stack direction="row" alignItems="center" spacing={0.75}>
        {selectable && (
          <Checkbox
            size="small"
            checked={selected}
            onChange={() => onSelect?.(id)}
            disabled={disabled}
            color="primary"
            sx={{ p: 0.25 }}
            inputProps={{ "aria-label": `Select ${taskName}` }}
          />
        )}
        <Checkbox
          size="small"
          checked={!!isCompleted}
          onChange={(e) => onToggle(id, e.target.checked)}
          disabled={disabled || isUpdating}
          icon={<RadioButtonUncheckedIcon fontSize="small" />}
          checkedIcon={<CheckCircleIcon fontSize="small" />}
          color="success"
          sx={{ p: 0.25 }}
        />
        <Box flex={1} minWidth={0}>
          <Typography
            variant="caption"
            sx={{
              fontWeight: 600,
              textDecoration: isCompleted ? "line-through" : "none",
              color: isCompleted ? "text.disabled" : isOverdue ? "error.main" : "text.primary",
              display: "block",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {taskName}
          </Typography>
        </Box>
        {locked && (
          <Tooltip title="Work in progress – cannot delete">
            <LockOutlinedIcon sx={{ fontSize: 14, color: "warning.main" }} aria-label="Work in progress – cannot delete" />
          </Tooltip>
        )}
        <Chip
          size="small"
          label={formatDate(dueDate)}
          color={isOverdue ? "error" : "default"}
          variant="outlined"
          sx={{ height: 18, fontSize: 9, flexShrink: 0 }}
        />
        {(subTasks.length > 0 || showSubTaskPicker) && expandToggle}
      </Stack>

      {showSubTaskPicker ? (
        <>
          {assignedSubsPanel}
          {addSubTasksControl}
        </>
      ) : (
        subTasks.length > 0 && (
          <Collapse in={showAssignedSubs}>
            <Box sx={{ ml: 3, mt: 0.5, borderLeft: "2px solid #e0e0e0", pl: 1 }}>
              {subTasks.map((subTask) => (
                <SubTaskItem
                  key={subTask.id || subTask.Id}
                  subTask={subTask}
                  onToggle={onToggleSubTask}
                  updating={updating}
                  disabled={disabled}
                />
              ))}
            </Box>
          </Collapse>
        )
      )}
    </Box>
  );
}

function AddedSubTaskRow({
  subTask,
  disabled,
  selected,
  onSelect,
  onAssign,
  onRemove,
  isMobile,
}) {
  const id = subTask.id ?? subTask.Id;
  const name = subTask.subTaskName ?? subTask.SubTaskName;
  const dueDate = subTask.dueDate ?? subTask.DueDate;
  const isOverdue = !!(subTask.isOverdue ?? subTask.IsOverdue);
  const canDelete = subTask.canDelete ?? subTask.CanDelete ?? !(subTask.isAssignmentLocked ?? subTask.IsAssignmentLocked);
  const uiStatus = getAssignmentUiStatus(subTask);

  const body = (
    <>
      <Checkbox
        size="small"
        checked={selected}
        onChange={onSelect}
        disabled={disabled}
        sx={{ p: 0.5, minWidth: 44, minHeight: 44 }}
        inputProps={{ "aria-label": `Select ${name}` }}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="caption" fontWeight={600} noWrap display="block">
          {name}
        </Typography>
        <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap" useFlexGap>
          <StatusBadge status={uiStatus} />
          <Chip
            size="small"
            label={formatDate(dueDate)}
            color={isOverdue ? "error" : "default"}
            variant="outlined"
            sx={{ height: 18, fontSize: 9 }}
          />
        </Stack>
      </Box>
      <Box sx={{ minWidth: 0, maxWidth: isMobile ? "100%" : 160 }}>
        <TechnicianChip task={subTask} disabled={disabled} onAssignClick={onAssign} />
      </Box>
      <Tooltip title={canDelete ? "Remove sub-task" : "Cannot remove — work in progress"}>
        <span>
          <IconButton
            size="small"
            color="error"
            disabled={disabled || !canDelete}
            onClick={onRemove}
            aria-label={`Remove ${name}`}
            sx={{ minWidth: 44, minHeight: 44 }}
          >
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
    </>
  );

  return (
    <Box
      sx={{
        py: 0.5,
        px: 0.5,
        mb: 0.5,
        borderRadius: 1,
        bgcolor: selected ? "rgba(25,118,210,0.06)" : "transparent",
        "&:hover": { bgcolor: "#fafafa" },
      }}
    >
      {isMobile ? (
        <Stack spacing={0.75}>{body}</Stack>
      ) : (
        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ minWidth: 0 }}>
          {body}
        </Stack>
      )}
    </Box>
  );
}

function SubTaskItem({ subTask, onToggle, updating, disabled = false }) {
  const id = subTask.id ?? subTask.Id;
  const isCompleted = subTask.isCompleted ?? subTask.IsCompleted;
  const isOverdue = subTask.isOverdue ?? subTask.IsOverdue;
  const name = subTask.subTaskName ?? subTask.SubTaskName;
  const dueDate = subTask.dueDate ?? subTask.DueDate;
  const isUpdating = updating[`subtask-${id}`];

  return (
    <Stack direction="row" alignItems="center" spacing={0.5} sx={{ py: 0.25 }}>
      <Checkbox
        size="small"
        checked={!!isCompleted}
        onChange={(e) => onToggle(id, e.target.checked)}
        disabled={disabled || isUpdating}
        icon={<RadioButtonUncheckedIcon sx={{ fontSize: 14 }} />}
        checkedIcon={<CheckCircleIcon sx={{ fontSize: 14 }} />}
        color="success"
        sx={{ p: 0.25 }}
      />
      <Typography
        variant="caption"
        sx={{
          flex: 1,
          textDecoration: isCompleted ? "line-through" : "none",
          color: isCompleted ? "text.disabled" : isOverdue ? "error.main" : "text.primary",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {name}
      </Typography>
      <Chip
        size="small"
        label={formatDate(dueDate)}
        color={isOverdue ? "error" : "default"}
        variant="outlined"
        sx={{ fontSize: 8, height: 16, flexShrink: 0 }}
      />
    </Stack>
  );
}
