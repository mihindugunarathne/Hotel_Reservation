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
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import WarningIcon from "@mui/icons-material/Warning";
import AssignmentIcon from "@mui/icons-material/Assignment";
import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import PlaylistAddCheckIcon from "@mui/icons-material/PlaylistAddCheck";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PersonAddAltIcon from "@mui/icons-material/PersonAddAlt";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";
import { formatDate } from "@/components/utils/formatHelper";

const AVATAR_COLORS = ["#5c6bc0", "#26a69a", "#ef5350", "#ab47bc", "#42a5f5", "#66bb6a", "#ffa726", "#8d6e63"];
// Flexible columns so the Tasks grid keeps its PC layout without overlapping when the panel shrinks.
const COL_GRID = `28px minmax(0, 1.6fr) minmax(0, 1.1fr) minmax(0, 0.95fr) minmax(0, 0.75fr)`;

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
          setExpandedGroup(list[0].eventType ?? list[0].EventType);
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

  const addedTemplateIds = useMemo(
    () =>
      new Set(
        taskGroups.flatMap((group) =>
          (group.tasks || group.Tasks || []).map((task) => Number(task.taskId ?? task.TaskId))
        )
      ),
    [taskGroups]
  );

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

  const handleAddSelected = async () => {
    const idsToAdd = pickedIds.filter((id) => !addedTemplateIds.has(Number(id)));
    if (!idsToAdd.length) {
      toast.error("Select at least one task");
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
        body: JSON.stringify({ taskIds: idsToAdd }),
      });
      const data = await response.json();
      if (isSuccess(data)) {
        const count = idsToAdd.length;
        toast.success(count === 1 ? "Selected task added" : `${count} selected tasks added`);
        await fetchTasks();
        setPickedIds([]);
        clearSelection();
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
    setSelectedTechnician(null);
    setAssignNotes("");
    setAssignOpen(true);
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

  const assignViaLegacyLoop = async (token, technicianId) => {
    let successCount = 0;
    let lastError = "";
    for (const taskId of selectedIds) {
      const res = await fetch(`${BASE_URL}/PhotographyTaskBoard/AssignTask`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reservationTaskId: Number(taskId),
          reservationSubTaskId: null,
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
    return { successCount, lastError };
  };

  const handleBulkAssign = async () => {
    const technicianId = selectedTechnician?.id ?? selectedTechnician?.Id;
    if (!technicianId) {
      toast.error("Please select a technician");
      return;
    }
    if (!selectedIds.length) {
      toast.error("Select at least one task");
      return;
    }
    setAssigning(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BASE_URL}/PhotographyTaskBoard/BulkAssign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reservationId: Number(reservationId),
          taskIds: selectedIds.map(Number),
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
        const { successCount, lastError } = await assignViaLegacyLoop(token, technicianId);
        if (successCount === selectedIds.length) {
          toast.success(
            successCount === 1
              ? "Task assigned successfully"
              : `${successCount} tasks assigned to the same technician`
          );
          setAssignOpen(false);
          clearSelection();
          await fetchTasks();
          onChanged?.();
        } else if (successCount > 0) {
          toast.warning(`Assigned ${successCount} of ${selectedIds.length}. ${lastError}`);
          setAssignOpen(false);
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

  const getProgress = (tasks) => {
    const list = tasks || [];
    const total = list.reduce((acc, t) => acc + 1 + (t.subTasks?.length || t.SubTasks?.length || 0), 0);
    const completed = list.reduce((acc, t) => {
      const subs = t.subTasks || t.SubTasks || [];
      return acc + (t.isCompleted || t.IsCompleted ? 1 : 0) + subs.filter((s) => s.isCompleted || s.IsCompleted).length;
    }, 0);
    return total > 0 ? Math.round((completed / total) * 100) : 0;
  };

  const totalTasks = taskGroups.reduce((acc, g) => acc + (g.tasks || g.Tasks || []).length, 0);
  const completedTasks = taskGroups.reduce(
    (acc, g) => acc + (g.tasks || g.Tasks || []).filter((t) => t.isCompleted || t.IsCompleted).length,
    0
  );
  const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const totalOverdue = taskGroups.reduce(
    (acc, g) => acc + (g.tasks || g.Tasks || []).filter((t) => t.isOverdue || t.IsOverdue).length,
    0
  );

  const selectionCount = selectedIds.length;

  const emptyState = (
    <Box sx={{ p: 2, textAlign: "center" }}>
      <Typography variant="body2" color="text.secondary" mb={1.5}>
        {enabled
          ? "No tasks for this reservation yet."
          : "Tasks will be available after handover to After Wedding Manager."}
      </Typography>
      {enabled && !chooseTasks && (
        <>
          <Button
            size="small"
            variant="contained"
            startIcon={generating ? <CircularProgress size={14} color="inherit" /> : <PlaylistAddCheckIcon />}
            onClick={handleGenerate}
            disabled={generating}
            sx={{ textTransform: "none" }}
          >
            {generating ? "Generating…" : "Generate Tasks"}
          </Button>
          <Typography variant="caption" color="text.secondary" display="block" mt={1}>
            Uses active task templates for this event type.
          </Typography>
        </>
      )}
      {enabled && chooseTasks && (
        <Typography variant="caption" color="text.secondary" display="block">
          Choose one or more tasks from Post Wedding Task above to add them here.
        </Typography>
      )}
    </Box>
  );

  const templatePicker = chooseTasks && enabled && (
    <Box sx={{ mb: 1, p: 1, border: "1px solid #e0e0e0", borderRadius: 1 }}>
      <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>
        Choose tasks from Post Wedding Task
      </Typography>
      {templates.length === 0 ? (
        <Typography variant="caption" color="text.secondary">
          No active Post Wedding Task templates available.
        </Typography>
      ) : (
        <>
          <FormControlLabel
            sx={{ ml: 0, mb: 0.25, "& .MuiFormControlLabel-label": { fontSize: 12 } }}
            control={
              <Checkbox
                size="small"
                checked={allAvailablePicked}
                indeterminate={someAvailablePicked}
                onChange={toggleSelectAllTemplates}
                disabled={availableTemplateIds.length === 0}
                sx={{ p: 0.25, mr: 0.5 }}
                inputProps={{ "aria-label": "Select all available tasks" }}
              />
            }
            label="Select all"
          />
          {templates.map((task) => {
            const id = task.id ?? task.Id;
            const name = task.name ?? task.Name;
            const eventName = task.eventTypeName ?? task.EventTypeName;
            const days = task.daysAfterEvent ?? task.DaysAfterEvent;
            const alreadyAdded = addedTemplateIds.has(Number(id));
            return (
              <Stack
                key={id}
                direction="row"
                alignItems="center"
                spacing={0.5}
                sx={{ opacity: alreadyAdded ? 0.55 : 1 }}
              >
                <Checkbox
                  size="small"
                  checked={!alreadyAdded && pickedIds.map(Number).includes(Number(id))}
                  disabled={alreadyAdded}
                  onChange={() => togglePickedId(id)}
                  sx={{ p: 0.25 }}
                  inputProps={{ "aria-label": alreadyAdded ? `${name} already added` : `Select ${name}` }}
                />
                <Typography variant="caption" color={alreadyAdded ? "text.disabled" : "text.primary"}>
                  {name}
                  {eventName ? ` · ${eventName}` : ""}
                  {days != null ? ` · ${days} day${Number(days) === 1 ? "" : "s"} after event` : ""}
                  {alreadyAdded ? " · Already added" : ""}
                </Typography>
              </Stack>
            );
          })}
          <Button
            size="small"
            variant="contained"
            onClick={handleAddSelected}
            disabled={addingSelected || pickedIds.length === 0}
            sx={{ mt: 0.75, textTransform: "none" }}
          >
            {addingSelected ? (
              <CircularProgress size={16} color="inherit" />
            ) : pickedIds.length > 1 ? (
              `Add selected tasks (${pickedIds.length})`
            ) : (
              "Add selected task"
            )}
          </Button>
        </>
      )}
    </Box>
  );

  const bulkBar = chooseTasks && (
    <Box sx={{ mb: 1, minHeight: selectionCount > 0 ? 40 : 28 }}>
      <Slide direction="down" in={selectionCount > 0} mountOnEnter unmountOnExit>
        <Box
          sx={{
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
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
            <Button size="small" onClick={clearSelection} sx={{ textTransform: "none", minWidth: 0 }}>
              Clear selection
            </Button>
          </Stack>
        </Box>
      </Slide>
      <Fade in={selectionCount === 0}>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: selectionCount === 0 ? "block" : "none", px: 0.5 }}
        >
          Select one or more tasks below to assign a technician or delete them.
        </Typography>
      </Fade>
    </Box>
  );

  const listBody =
    taskGroups.length === 0 ? (
      emptyState
    ) : (
      taskGroups.map((group) => {
        const eventType = group.eventType ?? group.EventType;
        const eventTypeName = group.eventTypeName ?? group.EventTypeName;
        const eventDate = group.eventDate ?? group.EventDate;
        const tasks = group.tasks || group.Tasks || [];
        const progress = getProgress(tasks);
        const overdueCount = tasks.filter((t) => t.isOverdue || t.IsOverdue).length;
        const groupIds = tasks.map((t) => t.id ?? t.Id);
        const selectedInGroup = groupIds.filter((id) => selectedIds.map(Number).includes(Number(id)));
        const allGroupSelected = groupIds.length > 0 && selectedInGroup.length === groupIds.length;
        const someGroupSelected = selectedInGroup.length > 0 && !allGroupSelected;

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
          <Box key={eventType}>
            <Box
              onClick={() => setExpandedGroup(expandedGroup === eventType ? null : eventType)}
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                p: 1,
                bgcolor: "#fafafa",
                borderBottom: "1px solid #e0e0e0",
                cursor: "pointer",
                "&:hover": { bgcolor: "#f5f5f5" },
              }}
            >
              <Stack direction="row" alignItems="center" spacing={0.5}>
                {chooseTasks && (
                  <Checkbox
                    size="small"
                    checked={allGroupSelected}
                    indeterminate={someGroupSelected}
                    onClick={toggleGroupSelect}
                    onChange={toggleGroupSelect}
                    disabled={!enabled || groupIds.length === 0}
                    sx={{ p: 0.25 }}
                    inputProps={{ "aria-label": `Select all tasks in ${eventTypeName}` }}
                  />
                )}
                <Typography variant="caption" fontWeight={600}>
                  {eventTypeName}
                </Typography>
                <Chip size="small" label={formatDate(eventDate)} variant="outlined" sx={{ height: 18, fontSize: 9 }} />
              </Stack>
              <Stack direction="row" alignItems="center" spacing={0.5}>
                {overdueCount > 0 && <WarningIcon sx={{ fontSize: 14, color: "error.main" }} />}
                <Chip
                  size="small"
                  label={`${progress}%`}
                  sx={{ height: 18, fontSize: 9 }}
                  color={progress === 100 ? "success" : "default"}
                />
                {expandedGroup === eventType ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
              </Stack>
            </Box>
            <Collapse in={expandedGroup === eventType}>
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
              {tasks.map((task, idx) => (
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
                  />
                </Box>
              ))}
            </Collapse>
          </Box>
        );
      })
    );

  const header = (
    <Box display="flex" alignItems="center" justifyContent="space-between" mb={embedded ? 1 : 0}>
      <Stack direction="row" alignItems="center" spacing={1}>
        <AssignmentIcon sx={{ color: "#9c27b0", fontSize: embedded ? 18 : 20 }} />
        <Typography
          variant="subtitle2"
          sx={{ fontWeight: 700, color: embedded ? "inherit" : "#9c27b0" }}
        >
          Tasks {totalTasks > 0 ? `(${completedTasks}/${totalTasks})` : ""}
        </Typography>
        {totalOverdue > 0 && (
          <Chip size="small" color="error" label={`${totalOverdue} overdue`} sx={{ height: 20, fontSize: 10 }} />
        )}
      </Stack>
      {totalTasks > 0 && (
        <Chip
          size="small"
          label={`${overallProgress}%`}
          color={overallProgress === 100 ? "success" : overallProgress > 50 ? "primary" : "default"}
          sx={{ height: 20, fontSize: 10 }}
        />
      )}
    </Box>
  );

  const dialogs = (
    <>
      <Dialog
        open={assignOpen}
        onClose={() => !assigning && setAssignOpen(false)}
        maxWidth="xs"
        fullWidth
        onKeyDown={(e) => {
          if (e.key === "Escape" && !assigning) setAssignOpen(false);
        }}
      >
        <DialogTitle>Assign technician</DialogTitle>
        <DialogContent>
          <Typography variant="body2" gutterBottom>
            <strong>{selectionCount}</strong> task{selectionCount === 1 ? "" : "s"} will get the same technician.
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
          <Button onClick={() => setAssignOpen(false)} disabled={assigning}>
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
        {templatePicker}
        {bulkBar}
        {loading ? (
          <Box display="flex" justifyContent="center" py={2}>
            <CircularProgress size={22} />
          </Box>
        ) : (
          <Box sx={{ maxHeight: 360, overflowY: "auto", border: "1px solid #e0e0e0", borderRadius: 1 }}>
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
            maxHeight: 360,
            overflowY: "auto",
            border: "1px solid #e0e0e0",
            borderTop: 0,
            borderRadius: "0 0 4px 4px",
            p: templatePicker || bulkBar ? 1 : 0,
          }}
        >
          {templatePicker}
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
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const id = task.id ?? task.Id;
  const isCompleted = task.isCompleted ?? task.IsCompleted;
  const isOverdue = !!(task.isOverdue ?? task.IsOverdue) && !isCompleted;
  const taskName = task.taskName ?? task.TaskName;
  const dueDate = task.dueDate ?? task.DueDate;
  const subTasks = task.subTasks || task.SubTasks || [];
  const isUpdating = updating[`task-${id}`];
  const [showSubs, setShowSubs] = useState(false);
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

  const rowBg = selected
    ? "rgba(25,118,210,0.08)"
    : isOverdue
      ? "rgba(211,47,47,0.05)"
      : "transparent";

  if (selectionOnly) {
    const nameBlock = (
      <Box minWidth={0} sx={{ overflow: "hidden" }}>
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
        sx={{ p: 0.25 }}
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
          "&:hover": { bgcolor: selected ? "rgba(25,118,210,0.12)" : isOverdue ? "rgba(211,47,47,0.08)" : "#fafafa" },
        }}
      >
        {isMobile ? (
          <Stack spacing={1}>
            <Stack direction="row" alignItems="center" spacing={1}>
              {checkbox}
              <Box sx={{ flex: 1, minWidth: 0 }}>{nameBlock}</Box>
              {dueBlock}
            </Stack>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ pl: 4.5, minWidth: 0 }}>
              <Box sx={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
                <TechnicianChip task={task} disabled={disabled} onAssignClick={() => onAssignClick?.(id)} />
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
            {checkbox}
            {nameBlock}
            <Box sx={{ minWidth: 0, overflow: "hidden" }}>
              <TechnicianChip task={task} disabled={disabled} onAssignClick={() => onAssignClick?.(id)} />
            </Box>
            {statusBlock}
            {dueBlock}
          </Box>
        )}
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
        {subTasks.length > 0 && (
          <IconButton size="small" onClick={() => setShowSubs(!showSubs)} sx={{ p: 0 }}>
            {showSubs ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
          </IconButton>
        )}
      </Stack>

      {subTasks.length > 0 && (
        <Collapse in={showSubs}>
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
