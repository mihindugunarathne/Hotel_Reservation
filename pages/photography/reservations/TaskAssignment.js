import React, { useCallback, useEffect, useState } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputLabel,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";
import { formatDate } from "@/components/utils/formatHelper";

const STATUS_COLORS = {
  Pending: "default",
  InProgress: "info",
  Hold: "warning",
  Completed: "success",
};

function getAssignment(item) {
  return item?.assignment || item?.Assignment || null;
}

function assignmentStarted(assignment) {
  if (!assignment) return false;
  const status = assignment.statusName || assignment.StatusName || "";
  if (assignment.startedOn || assignment.StartedOn) return true;
  return status === "InProgress" || status === "Completed";
}

function statusChip(assignment) {
  if (!assignment) return null;
  const name = assignment.statusName || assignment.StatusName || "Pending";
  return (
    <Chip
      size="small"
      label={name}
      color={STATUS_COLORS[name] || "default"}
      sx={{ height: 20, fontSize: 10 }}
    />
  );
}

function AssignmentActions({ item, enabled, canManageTasks, onAssign, onReassign }) {
  const assignment = getAssignment(item);
  const technicianName =
    assignment?.technicianName ||
    assignment?.TechnicianName ||
    (item.assignedTechnicians?.length ? item.assignedTechnicians.join(", ") : "");
  const started = assignmentStarted(assignment);
  const canReassign = enabled && canManageTasks && assignment && !started;

  if (technicianName) {
    return (
      <Stack direction="row" alignItems="center" spacing={0.5}>
        {statusChip(assignment)}
        <Chip size="small" label={technicianName} color="success" sx={{ height: 20, fontSize: 10 }} />
        {canReassign && (
          <IconButton size="small" color="primary" onClick={onReassign} title="Reassign technician">
            <SwapHorizIcon fontSize="small" />
          </IconButton>
        )}
      </Stack>
    );
  }

  if (!canManageTasks) return null;

  return (
    <IconButton
      size="small"
      color="primary"
      onClick={onAssign}
      title="Assign Technician"
      disabled={!enabled}
    >
      <PersonAddIcon fontSize="small" />
    </IconButton>
  );
}

export default function TaskAssignment({
  reservationId,
  refreshKey = 0,
  enabled = true,
  userAgentType,
  isAdminUser = false,
  onlyTaskIds,
}) {
  const canManageTasks =
    isAdminUser ||
    userAgentType === 3 ||
    userAgentType === 1;
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [selectedSubTask, setSelectedSubTask] = useState(null);
  const [bulkTargets, setBulkTargets] = useState(null);
  const [selectedTechnician, setSelectedTechnician] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [assigning, setAssigning] = useState(false);

  const fetchTasks = useCallback(async () => {
    if (!reservationId) return;
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${BASE_URL}/PhotographyTaskBoard/GetUnassignedTasks?reservationId=${reservationId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (data.result) {
        setTasks(data.result);
      }
    } catch (e) {
      console.error("Failed to load tasks", e);
    } finally {
      setLoading(false);
    }
  }, [reservationId]);

  const fetchTechnicians = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${BASE_URL}/PhotographyTechnician/GetActive`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.result) {
        setTechnicians(data.result);
      }
    } catch (e) {
      console.error("Failed to load technicians", e);
    }
  };

  useEffect(() => {
    fetchTasks();
    fetchTechnicians();
  }, [fetchTasks, refreshKey]);

  const restrictToSelection = Array.isArray(onlyTaskIds);
  const visibleTasks = restrictToSelection
    ? tasks.filter((task) => onlyTaskIds.map(Number).includes(Number(task.id ?? task.Id)))
    : tasks;

  useEffect(() => {
    if (restrictToSelection && visibleTasks.length > 0) setExpanded(true);
  }, [restrictToSelection, visibleTasks.length]);

  const collectAssignableTargets = (taskList) => {
    const targets = [];
    (taskList || []).forEach((task) => {
      const subs = task.subTasks || task.SubTasks || [];
      if (!subs.length) {
        const assignment = getAssignment(task);
        if (!assignmentStarted(assignment)) {
          targets.push({ task, subTask: null });
        }
        return;
      }
      subs.forEach((subTask) => {
        const assignment = getAssignment(subTask);
        if (!assignmentStarted(assignment)) {
          targets.push({ task, subTask });
        }
      });
    });
    return targets;
  };

  const handleOpenAssign = (task, subTask = null, isReassign = false) => {
    if (!enabled) {
      toast.info("Task assignment unlocks after handover to After Wedding Manager");
      return;
    }
    if (!canManageTasks) {
      toast.info("Only After Wedding Manager, Admin, or an authorized Customer Coordinator can assign or reassign tasks");
      return;
    }
    const assignment = getAssignment(subTask || task);
    if (isReassign && assignmentStarted(assignment)) {
      toast.info("Cannot reassign after the technician has started this task");
      return;
    }
    setBulkTargets(null);
    setSelectedTask(task);
    setSelectedSubTask(subTask);
    setSelectedTechnician("");
    setAssignNotes("");
    setDialogOpen(true);
  };

  const handleOpenBulkAssign = () => {
    if (!enabled) {
      toast.info("Task assignment unlocks after handover to After Wedding Manager");
      return;
    }
    if (!canManageTasks) {
      toast.info("Only After Wedding Manager, Admin, or an authorized Customer Coordinator can assign or reassign tasks");
      return;
    }
    const targets = collectAssignableTargets(visibleTasks);
    if (!targets.length) {
      toast.info("No selected tasks are available to assign (already started or completed)");
      return;
    }
    setBulkTargets(targets);
    setSelectedTask(null);
    setSelectedSubTask(null);
    setSelectedTechnician("");
    setAssignNotes("");
    setDialogOpen(true);
  };

  const assignOne = async (token, task, subTask) => {
    const payload = {
      reservationTaskId: task.id ?? task.Id,
      reservationSubTaskId: subTask ? subTask.id ?? subTask.Id : null,
      technicianId: selectedTechnician,
      notes: assignNotes || null,
    };
    const res = await fetch(`${BASE_URL}/PhotographyTaskBoard/AssignTask`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    const ok = data.statusCode === "SUCCESS" || data.statusCode === 200 || data.StatusCode === "SUCCESS";
    return { ok, message: data.message || data.Message };
  };

  const handleAssign = async () => {
    if (!selectedTechnician) {
      toast.error("Please select a technician");
      return;
    }
    setAssigning(true);
    try {
      const token = localStorage.getItem("token");
      if (bulkTargets?.length) {
        let successCount = 0;
        let lastError = "";
        for (const target of bulkTargets) {
          const result = await assignOne(token, target.task, target.subTask);
          if (result.ok) successCount += 1;
          else lastError = result.message || "Failed to assign task";
        }
        if (successCount === bulkTargets.length) {
          toast.success(
            successCount === 1
              ? "Task assigned successfully"
              : `${successCount} tasks assigned to the same technician`
          );
          setDialogOpen(false);
          fetchTasks();
        } else if (successCount > 0) {
          toast.warning(`Assigned ${successCount} of ${bulkTargets.length}. ${lastError}`);
          setDialogOpen(false);
          fetchTasks();
        } else {
          toast.error(lastError || "Failed to assign tasks");
        }
        return;
      }

      const result = await assignOne(token, selectedTask, selectedSubTask);
      if (result.ok) {
        toast.success(result.message || "Task assigned successfully");
        setDialogOpen(false);
        fetchTasks();
      } else {
        toast.error(result.message || "Failed to assign task");
      }
    } catch (e) {
      toast.error("Failed to assign task");
    } finally {
      setAssigning(false);
    }
  };

  const bulkAssignableCount = restrictToSelection ? collectAssignableTargets(visibleTasks).length : 0;

  if (visibleTasks.length === 0 && !loading) {
    return (
      <Box sx={{ mb: 1.5, p: 1.25, border: "1px dashed", borderColor: "divider", borderRadius: 1 }}>
        <Typography variant="caption" color="text.secondary" display="block">
          {restrictToSelection
            ? "Select one or more tasks above, then assign one technician to all of them here."
            : enabled
              ? "No tasks to assign yet. Generate tasks above first, then assign technicians here."
              : "Task assignment unlocks after handover to After Wedding Manager."}
        </Typography>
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
          bgcolor: "#e3f2fd",
          "&:hover": { bgcolor: loading ? "#e3f2fd" : "#bbdefb" },
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          <AssignmentIndIcon sx={{ color: "#1976d2", fontSize: 20 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#1976d2" }}>
            Task Assignment ({visibleTasks.length})
          </Typography>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={1} onClick={(e) => e.stopPropagation()}>
          {restrictToSelection && canManageTasks && bulkAssignableCount > 0 && (
            <Button
              size="small"
              variant="contained"
              disabled={!enabled || loading}
              onClick={handleOpenBulkAssign}
              sx={{ textTransform: "none", mr: 0.5 }}
            >
              {bulkAssignableCount > 1
                ? `Assign technician to all (${bulkAssignableCount})`
                : "Assign technician"}
            </Button>
          )}
          {loading ? (
            <CircularProgress size={16} />
          ) : expanded ? (
            <ExpandLessIcon fontSize="small" />
          ) : (
            <ExpandMoreIcon fontSize="small" />
          )}
        </Stack>
      </Box>

      <Collapse in={expanded && !loading}>
        <Box
          sx={{
            maxHeight: 300,
            overflowY: "auto",
            border: "1px solid #e0e0e0",
            borderTop: 0,
            borderRadius: "0 0 4px 4px",
          }}
        >
          {[...visibleTasks]
            .sort((a, b) =>
              String(a.eventTypeName || a.EventTypeName || "").localeCompare(
                String(b.eventTypeName || b.EventTypeName || "")
              )
            )
            .map((task) => (
            <Box key={task.id} sx={{ borderBottom: "1px solid #f0f0f0" }}>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  p: 1,
                  bgcolor: "#fafafa",
                }}
              >
                <Box flex={1}>
                  <Typography variant="caption" fontWeight={600}>
                    {task.taskName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {task.eventTypeName || task.EventTypeName || "Event"}
                    {task.dueDate ? ` · Due: ${formatDate(task.dueDate)}` : ""}
                  </Typography>
                </Box>
                {task.subTasks?.length === 0 && (
                  <AssignmentActions
                    item={task}
                    enabled={enabled}
                    canManageTasks={canManageTasks}
                    onAssign={() => handleOpenAssign(task)}
                    onReassign={() => handleOpenAssign(task, null, true)}
                  />
                )}
              </Box>
              {task.subTasks?.length > 0 && (
                <Box sx={{ pl: 2, borderLeft: "3px solid #e0e0e0", ml: 1, mb: 1 }}>
                  {task.subTasks.map((subTask) => (
                    <Box
                      key={subTask.id}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        py: 0.5,
                        px: 1,
                      }}
                    >
                      <Box flex={1}>
                        <Typography variant="caption">{subTask.subTaskName}</Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          {task.eventTypeName || task.EventTypeName || "Event"}
                          {subTask.dueDate ? ` · Due: ${formatDate(subTask.dueDate)}` : ""}
                        </Typography>
                      </Box>
                      <AssignmentActions
                        item={subTask}
                        enabled={enabled}
                        canManageTasks={canManageTasks}
                        onAssign={() => handleOpenAssign(task, subTask)}
                        onReassign={() => handleOpenAssign(task, subTask, true)}
                      />
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          ))}
        </Box>
      </Collapse>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {bulkTargets?.length
            ? "Assign Technician to Selected Tasks"
            : getAssignment(selectedSubTask || selectedTask)
              ? "Reassign Technician"
              : "Assign Technician"}
        </DialogTitle>
        <DialogContent>
          {bulkTargets?.length ? (
            <>
              <Typography variant="body2" gutterBottom>
                <strong>{bulkTargets.length}</strong> task
                {bulkTargets.length === 1 ? "" : "s"} will get the same technician.
              </Typography>
              <Box sx={{ maxHeight: 140, overflowY: "auto", mb: 1, pl: 1 }}>
                {bulkTargets.map(({ task, subTask }) => {
                  const key = `${task.id ?? task.Id}-${subTask?.id ?? subTask?.Id ?? "root"}`;
                  const label = subTask
                    ? `${task.taskName || task.TaskName} · ${subTask.subTaskName || subTask.SubTaskName}`
                    : task.taskName || task.TaskName;
                  return (
                    <Typography key={key} variant="caption" display="block" color="text.secondary">
                      {label}
                    </Typography>
                  );
                })}
              </Box>
            </>
          ) : (
            <>
              <Typography variant="body2" gutterBottom>
                <strong>Task:</strong> {selectedSubTask?.subTaskName || selectedTask?.taskName}
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                <strong>Event:</strong> {selectedTask?.eventTypeName || selectedTask?.EventTypeName || "Event"}
              </Typography>
            </>
          )}
          <FormControl fullWidth size="small" sx={{ mt: 2 }}>
            <InputLabel>Technician</InputLabel>
            <Select
              value={selectedTechnician}
              label="Technician"
              onChange={(e) => setSelectedTechnician(e.target.value)}
            >
              {technicians.map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {t.userName} {t.specialization ? `(${t.specialization})` : ""}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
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
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleAssign}
            disabled={assigning || !selectedTechnician}
          >
            {assigning ? (
              <CircularProgress size={20} />
            ) : bulkTargets?.length ? (
              bulkTargets.length > 1 ? `Assign to all (${bulkTargets.length})` : "Assign"
            ) : getAssignment(selectedSubTask || selectedTask) ? (
              "Reassign"
            ) : (
              "Assign"
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
