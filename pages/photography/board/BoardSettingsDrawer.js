import React, { useMemo, useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  Drawer,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import TuneIcon from "@mui/icons-material/Tune";

const Section = ({ title, children }) => (
  <Box>
    <Typography
      sx={{
        fontWeight: 800,
        fontSize: 12,
        letterSpacing: 0.6,
        textTransform: "uppercase",
        color: "#64748B",
        mb: 1.25,
      }}
    >
      {title}
    </Typography>
    <Stack spacing={1.75}>{children}</Stack>
  </Box>
);

const statusIdOf = (status) => Number(status?.id ?? status?.Id);
const statusNameOf = (status) => status?.name ?? status?.Name ?? "";
const statusColorOf = (status) => status?.colorCode || status?.ColorCode || "#6366F1";

const buildStatusGroups = (statuses, agentTypes) => {
  const list = Array.isArray(statuses) ? statuses : [];
  const groupedIds = new Set();

  const agentGroups = (agentTypes || [])
    .map((agent) => {
      const items = list.filter((status) => {
        const types = (status.agentTypes ?? status.AgentTypes ?? [])
          .map(Number)
          .filter(Number.isFinite);
        return types.includes(Number(agent.value));
      });
      items.forEach((status) => groupedIds.add(statusIdOf(status)));
      return {
        key: `agent-${agent.value}`,
        title: agent.label,
        kind: "Agent",
        items,
      };
    })
    .filter((group) => group.items.length > 0);

  const technicianNames = new Set();
  list.forEach((status) => {
    (status.technicianTypes ?? status.TechnicianTypes ?? []).forEach((name) => {
      const trimmed = String(name || "").trim();
      if (trimmed) technicianNames.add(trimmed);
    });
  });

  const technicianGroups = [...technicianNames]
    .sort((a, b) => a.localeCompare(b))
    .map((name) => {
      const items = list.filter((status) =>
        (status.technicianTypes ?? status.TechnicianTypes ?? []).some(
          (item) => String(item).trim().toLowerCase() === name.toLowerCase()
        )
      );
      items.forEach((status) => groupedIds.add(statusIdOf(status)));
      return {
        key: `tech-${name}`,
        title: name,
        kind: "Technician",
        items,
      };
    });

  const other = list.filter((status) => !groupedIds.has(statusIdOf(status)));
  if (other.length) {
    technicianGroups.push({
      key: "other",
      title: "Other statuses",
      kind: "Other",
      items: other,
    });
  }

  return [...agentGroups, ...technicianGroups];
};

export default function BoardSettingsDrawer({
  open,
  onClose,
  settings,
  onChange,
  statuses,
  eventTypes,
  teams,
  agentTypes,
}) {
  const set = (patch) => onChange({ ...settings, ...patch });

  const visibleIds = Array.isArray(settings.visibleStatusIds)
    ? settings.visibleStatusIds.map(Number)
    : (statuses || []).map((s) => Number(s.id ?? s.Id));

  const toggleStatus = (id) => {
    const nid = Number(id);
    const next = visibleIds.includes(nid)
      ? visibleIds.filter((x) => Number(x) !== nid)
      : [...visibleIds, nid];
    set({ visibleStatusIds: next });
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: "100%", sm: 400 },
          bgcolor: "#F8FAFC",
        },
      }}
    >
      <Box
        sx={{
          p: 2.5,
          bgcolor: "#fff",
          borderBottom: "1px solid #E2E8F0",
          position: "sticky",
          top: 0,
          zIndex: 1,
        }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              bgcolor: "#EEF2FF",
              color: "#4F46E5",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <TuneIcon />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
              Display settings
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
              Saved for your user on this device
            </Typography>
          </Box>
        </Stack>
      </Box>

      <Box sx={{ p: 2.5 }}>
        <Stack spacing={3}>
          <Section title="Appearance">
            <FormControl fullWidth size="small">
              <InputLabel>Text scale</InputLabel>
              <Select
                label="Text scale"
                value={settings.scale}
                onChange={(e) => set({ scale: e.target.value })}
                sx={{ bgcolor: "#fff", borderRadius: 2 }}
              >
                <MenuItem value="normal">Normal</MenuItem>
                <MenuItem value="large">Large (recommended)</MenuItem>
                <MenuItem value="xl">XL (far viewing)</MenuItem>
              </Select>
            </FormControl>

            <FormControlLabel
              control={
                <Switch
                  checked={!!settings.displayMode}
                  onChange={(e) => set({ displayMode: e.target.checked })}
                />
              }
              label="Display mode (compact chrome)"
              sx={{ m: 0, bgcolor: "#fff", px: 1.5, py: 0.75, borderRadius: 2, border: "1px solid #E2E8F0" }}
            />

            <FormControlLabel
              control={
                <Switch
                  checked={!!settings.hideEmpty}
                  onChange={(e) => set({ hideEmpty: e.target.checked })}
                />
              }
              label="Hide empty status columns"
              sx={{ m: 0, bgcolor: "#fff", px: 1.5, py: 0.75, borderRadius: 2, border: "1px solid #E2E8F0" }}
            />
          </Section>

          <Divider />

          <Section title="Refresh & window">
            <FormControl fullWidth size="small">
              <InputLabel>Auto-refresh</InputLabel>
              <Select
                label="Auto-refresh"
                value={settings.refreshSec}
                onChange={(e) => set({ refreshSec: Number(e.target.value) })}
                sx={{ bgcolor: "#fff", borderRadius: 2 }}
              >
                <MenuItem value={0}>Off</MenuItem>
                <MenuItem value={15}>Every 15 seconds</MenuItem>
                <MenuItem value={30}>Every 30 seconds</MenuItem>
                <MenuItem value={60}>Every 60 seconds</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>Date window</InputLabel>
              <Select
                label="Date window"
                value={settings.dateWindow}
                onChange={(e) => set({ dateWindow: Number(e.target.value) })}
                sx={{ bgcolor: "#fff", borderRadius: 2 }}
              >
                <MenuItem value={-1}>All reservations</MenuItem>
                <MenuItem value={0}>All upcoming</MenuItem>
                <MenuItem value={30}>Today + 30 days</MenuItem>
                <MenuItem value={60}>Today + 60 days</MenuItem>
                <MenuItem value={90}>Today + 90 days</MenuItem>
              </Select>
            </FormControl>
          </Section>

          <Divider />

          <Section title="Filters">
            <TextField
              size="small"
              label="Search"
              value={settings.search || ""}
              onChange={(e) => set({ search: e.target.value })}
              placeholder="Card no, name, location…"
              sx={{ bgcolor: "#fff", "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
            />

            <FormControl fullWidth size="small">
              <InputLabel>Event type</InputLabel>
              <Select
                label="Event type"
                value={settings.eventTypeId || ""}
                onChange={(e) => set({ eventTypeId: e.target.value })}
                sx={{ bgcolor: "#fff", borderRadius: 2 }}
              >
                <MenuItem value="">All types</MenuItem>
                {(eventTypes || []).map((t) => (
                  <MenuItem key={t.id} value={String(t.id)}>
                    {t.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>Team</InputLabel>
              <Select
                label="Team"
                value={settings.teamId || ""}
                onChange={(e) => set({ teamId: e.target.value })}
                sx={{ bgcolor: "#fff", borderRadius: 2 }}
              >
                <MenuItem value="">All teams</MenuItem>
                {(teams || []).map((t) => (
                  <MenuItem key={t.id} value={String(t.id)}>
                    {t.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Section>

          <Divider />

          <VisibleStatuses
            statuses={statuses}
            agentTypes={agentTypes}
            visibleIds={visibleIds}
            onToggle={toggleStatus}
            onSetVisible={(next) => set({ visibleStatusIds: next })}
          />

          <Button
            variant="contained"
            fullWidth
            onClick={onClose}
            sx={{
              mt: 0.5,
              py: 1.25,
              borderRadius: 2,
              fontWeight: 800,
              bgcolor: "#0F172A",
              "&:hover": { bgcolor: "#1E293B" },
            }}
          >
            Apply & close
          </Button>
        </Stack>
      </Box>
    </Drawer>
  );
}

function StatusCheckbox({ status, checked, onToggle }) {
  const id = statusIdOf(status);
  return (
    <FormControlLabel
      control={<Checkbox checked={checked} onChange={() => onToggle(id)} />}
      label={
        <Stack direction="row" spacing={1} alignItems="center">
          <Box
            sx={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              bgcolor: statusColorOf(status),
            }}
          />
          <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{statusNameOf(status)}</Typography>
        </Stack>
      }
      sx={{
        m: 0,
        px: 0.75,
        py: 0.15,
        borderRadius: 1.5,
        "&:hover": { bgcolor: "#F8FAFC" },
      }}
    />
  );
}

function VisibleStatuses({ statuses, agentTypes, visibleIds, onToggle, onSetVisible }) {
  const groups = useMemo(
    () => buildStatusGroups(statuses, agentTypes),
    [statuses, agentTypes]
  );
  const [expanded, setExpanded] = useState({});
  const allIds = (statuses || []).map(statusIdOf).filter(Number.isFinite);
  const allSelected = allIds.length > 0 && allIds.every((id) => visibleIds.includes(id));

  const setGroup = (items, select) => {
    const ids = items.map(statusIdOf).filter(Number.isFinite);
    const next = select
      ? [...new Set([...visibleIds, ...ids])]
      : visibleIds.filter((id) => !ids.includes(Number(id)));
    onSetVisible(next);
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
        <Typography
          sx={{
            fontWeight: 800,
            fontSize: 12,
            letterSpacing: 0.6,
            textTransform: "uppercase",
            color: "#64748B",
          }}
        >
          Visible statuses
        </Typography>
        <Button
          size="small"
          onClick={() => onSetVisible(allSelected ? [] : allIds)}
          sx={{ fontWeight: 700 }}
        >
          {allSelected ? "Deselect all" : "Select all"}
        </Button>
      </Stack>
      <Stack spacing={1}>
        {groups.map((group) => {
          const ids = group.items.map(statusIdOf).filter(Number.isFinite);
          const selectedCount = ids.filter((id) => visibleIds.includes(id)).length;
          const groupAll = ids.length > 0 && selectedCount === ids.length;
          const isOpen = expanded[group.key] !== false;
          return (
            <Accordion
              key={group.key}
              expanded={isOpen}
              onChange={() => setExpanded((current) => ({ ...current, [group.key]: !isOpen }))}
              disableGutters
              elevation={0}
              sx={{
                bgcolor: "#fff",
                border: "1px solid #E2E8F0",
                borderRadius: "8px !important",
                "&:before": { display: "none" },
                overflow: "hidden",
              }}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 1.25, minHeight: 44 }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ width: "100%", pr: 1 }}>
                  <Typography sx={{ fontWeight: 800, fontSize: 14, flex: 1 }}>{group.title}</Typography>
                  <Chip
                    size="small"
                    label={group.kind}
                    sx={{ height: 22, fontWeight: 700, bgcolor: "#F1F5F9" }}
                  />
                  <Typography variant="caption" sx={{ fontWeight: 700, color: "#64748B" }}>
                    {selectedCount}/{ids.length}
                  </Typography>
                </Stack>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0, px: 1 }}>
                <Button
                  size="small"
                  onClick={() => setGroup(group.items, !groupAll)}
                  sx={{ fontWeight: 700, mb: 0.5 }}
                >
                  {groupAll ? "Deselect all" : "Select all"}
                </Button>
                <Stack spacing={0.15}>
                  {group.items.map((status) => (
                    <StatusCheckbox
                      key={`${group.key}-${statusIdOf(status)}`}
                      status={status}
                      checked={visibleIds.includes(statusIdOf(status))}
                      onToggle={onToggle}
                    />
                  ))}
                </Stack>
              </AccordionDetails>
            </Accordion>
          );
        })}
      </Stack>
    </Box>
  );
}
