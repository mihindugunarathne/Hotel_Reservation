import React from "react";
import {
  Checkbox,
  FormControlLabel,
  ListItemText,
  MenuItem,
  OutlinedInput,
  Select,
  Typography,
} from "@mui/material";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";

const CEREMONY_TYPES = [
  { value: 1, label: "Poruwa" },
  { value: 2, label: "Church" },
  { value: 3, label: "Other" },
];

export const emptyEventDetails = () => ({
  CeremonyType: "",
  CeremonyTypeOther: "",
  NoOfGuests: "",
  MakeupArtist: "",
  AssignedTeamId: "",
  PhotographerIds: [],
  HasVideography: false,
  AssignedVideographyTeamId: "",
  VideographerIds: [],
  MobileContentCreatorRequired: false,
  MobileContentCreatorId: "",
});

export default function EventCrewFields({
  event,
  teams,
  photographers,
  videographers,
  onUpdate,
  onPatch,
  showErrors = false,
}) {
  const teamDefaultIds = (teamId, crew) => {
    if (!teamId) return [];
    return (crew || [])
      .filter((p) => Number(p.defaultTeamId) === Number(teamId))
      .map((p) => p.id);
  };

  const photoLocked = teamDefaultIds(event.AssignedTeamId, photographers);
  const photoSelected = Array.from(new Set([...photoLocked, ...(event.PhotographerIds || [])]));
  const videoLocked = teamDefaultIds(event.AssignedVideographyTeamId, videographers);
  const videoSelected = Array.from(new Set([...videoLocked, ...(event.VideographerIds || [])]));

  return (
    <Box sx={{ mt: 1 }}>
      <Box
        sx={{
          display: "grid",
          gap: 1,
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr" },
        }}
      >
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 500 }}>Ceremony Type</Typography>
          <TextField
            select
            fullWidth
            size="small"
            value={event.CeremonyType || ""}
            onChange={(e) => {
              const next = e.target.value;
              onPatch({
                CeremonyType: next,
                CeremonyTypeOther: Number(next) === 3 ? event.CeremonyTypeOther || "" : "",
              });
            }}
          >
            <MenuItem value="">Not specified</MenuItem>
            {CEREMONY_TYPES.map((c) => (
              <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>
            ))}
          </TextField>
        </Box>

        {Number(event.CeremonyType) === 3 && (
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 500 }}>Ceremony (Other)</Typography>
            <TextField
              fullWidth
              size="small"
              value={event.CeremonyTypeOther || ""}
              onChange={(e) => onUpdate("CeremonyTypeOther", e.target.value)}
            />
          </Box>
        )}

        <Box>
          <Typography variant="caption" sx={{ fontWeight: 500 }}>
            No. of Guests
          </Typography>
          <TextField
            fullWidth
            type="number"
            size="small"
            value={event.NoOfGuests ?? ""}
            inputProps={{ min: 1 }}
            onChange={(e) => onUpdate("NoOfGuests", e.target.value)}
          />
        </Box>

        <Box>
          <Typography variant="caption" sx={{ fontWeight: 500 }}>Makeup Artist</Typography>
          <TextField
            fullWidth
            size="small"
            value={event.MakeupArtist || ""}
            onChange={(e) => onUpdate("MakeupArtist", e.target.value)}
          />
        </Box>

        <Box>
          <Typography variant="caption" sx={{ fontWeight: 500 }}>Assigned Team</Typography>
          <TextField
            select
            fullWidth
            size="small"
            value={event.AssignedTeamId || ""}
            onChange={(e) => {
              const newTeamId = e.target.value;
              const oldDefaults = teamDefaultIds(event.AssignedTeamId, photographers);
              const newDefaults = teamDefaultIds(newTeamId, photographers);
              const kept = (event.PhotographerIds || []).filter((id) => !oldDefaults.includes(id));
              onPatch({
                AssignedTeamId: newTeamId,
                PhotographerIds: Array.from(new Set([...newDefaults, ...kept])),
              });
            }}
          >
            <MenuItem value="">Unassigned</MenuItem>
            {(teams || []).map((t) => (
              <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>
            ))}
          </TextField>
        </Box>

        <Box>
          <Typography variant="caption" sx={{ fontWeight: 500 }}>Photographers</Typography>
          <Select
            multiple
            fullWidth
            size="small"
            value={photoSelected}
            onChange={(e) => {
              const unlocked = e.target.value.filter((id) => !photoLocked.includes(id));
              onUpdate("PhotographerIds", Array.from(new Set([...photoLocked, ...unlocked])));
            }}
            input={<OutlinedInput />}
            renderValue={(selectedIds) =>
              (photographers || [])
                .filter((p) => selectedIds.includes(p.id))
                .map((p) => p.name)
                .join(", ")
            }
          >
            {(photographers || []).map((p) => {
              const locked = photoLocked.includes(p.id);
              return (
                <MenuItem key={p.id} value={p.id} disabled={locked}>
                  <Checkbox checked={photoSelected.includes(p.id)} />
                  <ListItemText primary={p.name} secondary={locked ? "Team default" : p.defaultTeam?.name || ""} />
                </MenuItem>
              );
            })}
          </Select>
        </Box>
      </Box>

      <FormControlLabel
        sx={{ mt: 0.5 }}
        control={
          <Checkbox
            checked={!!event.HasVideography}
            onChange={(e) => {
              const checked = e.target.checked;
              onPatch({
                HasVideography: checked,
                AssignedVideographyTeamId: checked ? event.AssignedVideographyTeamId || "" : "",
                VideographerIds: checked ? event.VideographerIds || [] : [],
              });
            }}
          />
        }
        label="Videography"
      />

      {event.HasVideography && (
        <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, mb: 0.5 }}>
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 500 }}>Assigned Videography Team</Typography>
            <TextField
              select
              fullWidth
              size="small"
              value={event.AssignedVideographyTeamId || ""}
              onChange={(e) => {
                const newTeamId = e.target.value;
                const oldDefaults = teamDefaultIds(event.AssignedVideographyTeamId, videographers);
                const newDefaults = teamDefaultIds(newTeamId, videographers);
                const kept = (event.VideographerIds || []).filter((id) => !oldDefaults.includes(id));
                onPatch({
                  AssignedVideographyTeamId: newTeamId,
                  VideographerIds: Array.from(new Set([...newDefaults, ...kept])),
                });
              }}
            >
              <MenuItem value="">Unassigned</MenuItem>
              {(teams || []).map((t) => (
                <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>
              ))}
            </TextField>
          </Box>
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 500 }}>Videographers</Typography>
            <Select
              multiple
              fullWidth
              size="small"
              value={videoSelected}
              onChange={(e) => {
                const unlocked = e.target.value.filter((id) => !videoLocked.includes(id));
                onUpdate("VideographerIds", Array.from(new Set([...videoLocked, ...unlocked])));
              }}
              input={<OutlinedInput />}
              renderValue={(selectedIds) =>
                (videographers || [])
                  .filter((p) => selectedIds.includes(p.id))
                  .map((p) => p.name)
                  .join(", ")
              }
            >
              {(videographers || []).map((p) => {
                const locked = videoLocked.includes(p.id);
                return (
                  <MenuItem key={p.id} value={p.id} disabled={locked}>
                    <Checkbox checked={videoSelected.includes(p.id)} />
                    <ListItemText primary={p.name} secondary={locked ? "Team default" : ""} />
                  </MenuItem>
                );
              })}
            </Select>
          </Box>
        </Box>
      )}

      <FormControlLabel
        sx={{ mt: 0.5 }}
        control={
          <Checkbox
            checked={!!event.MobileContentCreatorRequired}
            onChange={(e) => {
              const checked = e.target.checked;
              onPatch({
                MobileContentCreatorRequired: checked,
                MobileContentCreatorId: checked ? event.MobileContentCreatorId || "" : "",
              });
            }}
          />
        }
        label="Mobile Content Creator Required"
      />

      {event.MobileContentCreatorRequired && (
        <Box sx={{ maxWidth: { md: 360 }, mb: 0.5 }}>
          <Typography variant="caption" sx={{ fontWeight: 500 }}>Mobile Content Creator</Typography>
          <TextField
            select
            fullWidth
            size="small"
            value={event.MobileContentCreatorId || ""}
            onChange={(e) => onUpdate("MobileContentCreatorId", e.target.value)}
          >
            <MenuItem value="">Select...</MenuItem>
            {(photographers || [])
              .filter((p) => p.isContentCreator)
              .map((p) => (
                <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
              ))}
          </TextField>
        </Box>
      )}
    </Box>
  );
}
