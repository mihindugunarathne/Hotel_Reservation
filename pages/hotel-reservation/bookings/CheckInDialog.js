import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";
import {
  BOOKING_KIND,
  HOUSEKEEPING_STATE,
  HOUSEKEEPING_STATE_LABEL,
  ROOM_STAY_STATUS,
} from "@/utils/hotel-reservation/constants";
import { apiOk, pick } from "@/utils/hotel-reservation/api";
import { assignableRoomsForBookingLine } from "@/utils/hotel-reservation/assignableRooms";

function roomSelectionIssue(assignableRoom) {
  if (!assignableRoom) return null;
  const ready = pick(assignableRoom, "isReady", "IsReady");
  const avail = pick(assignableRoom, "isAvailable", "IsAvailable");
  const hk = pick(assignableRoom, "housekeepingState", "HousekeepingState");
  const reason = pick(assignableRoom, "unavailableReason", "UnavailableReason");
  if (!avail && reason) return reason;
  if (!ready) {
    if (hk === HOUSEKEEPING_STATE.Dirty) return "Room is dirty — mark it ready in housekeeping before check-in.";
    if (hk === HOUSEKEEPING_STATE.Cleaning) return "Room is still being cleaned — wait until it is marked ready.";
    return "Room is not ready for check-in.";
  }
  return null;
}

export default function CheckInDialog({ open, bookingId, onClose, onDone, token }) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState({});
  const [assignments, setAssignments] = useState({});

  const hdr = useMemo(
    () => ({ Authorization: `Bearer ${token || (typeof window !== "undefined" ? localStorage.getItem("token") : "")}` }),
    [token],
  );

  useEffect(() => {
    if (!open || !bookingId) return;
    setLoading(true);
    fetch(`${BASE_URL}/HotelReservationBooking/GetBookingWorkspace?id=${bookingId}`, { headers: hdr })
      .then((r) => r.json())
      .then((d) => {
        if (!apiOk(d)) {
          toast.error(d.message || d.Message || "Could not load booking");
          return;
        }
        const ws = d.result || d.Result;
        setData(ws);
        const lines = pick(ws, "roomLines", "RoomLines") || [];
        const nextSel = {};
        const nextAssign = {};
        lines.forEach((l) => {
          const id = pick(l, "id", "Id");
          const stay = pick(l, "stayStatus", "StayStatus");
          if (stay === ROOM_STAY_STATUS.Pending) nextSel[id] = true;
          nextAssign[id] = pick(l, "physicalRoomId", "PhysicalRoomId") || "";
        });
        setSelected(nextSel);
        setAssignments(nextAssign);
      })
      .finally(() => setLoading(false));
  }, [open, bookingId, hdr]);

  const isRoomStay = Number(pick(data, "bookingKind", "BookingKind")) === BOOKING_KIND.RoomStay;
  const lines = (pick(data, "roomLines", "RoomLines") || []).filter(
    (l) => pick(l, "stayStatus", "StayStatus") === ROOM_STAY_STATUS.Pending,
  );
  const rooms = pick(data, "assignableRooms", "AssignableRooms") || [];
  const pendingCount = lines.length;
  const selectedCount = Object.values(selected).filter(Boolean).length;
  const multi = pendingCount > 1;

  const roomsForLine = (line, lineId) =>
    assignableRoomsForBookingLine(rooms, line, data, lineId, assignments, selected);

  const activeLineIds = isRoomStay
    ? lines.map((l) => pick(l, "id", "Id")).filter((id) => (multi ? selected[id] : true))
    : [];

  const selectionIssues = activeLineIds
    .map((lineId) => {
      const line = lines.find((l) => pick(l, "id", "Id") === lineId);
      const pid = assignments[lineId];
      if (!pid) return { lineId, message: "Select a physical room." };
      const room = roomsForLine(line, lineId).find(
        (r) => String(pick(r, "physicalRoomId", "PhysicalRoomId")) === String(pid),
      );
      const issue = roomSelectionIssue(room);
      return issue ? { lineId, message: issue } : null;
    })
    .filter(Boolean);

  const canSubmit =
    !saving
    && !loading
    && (!isRoomStay || (selectedCount > 0 && selectionIssues.length === 0 && activeLineIds.every((id) => assignments[id])));

  const submit = () => {
    const body = { BookingId: bookingId };
    if (isRoomStay) {
      const ids = lines.map((l) => pick(l, "id", "Id")).filter((id) => selected[id]);
      if (!ids.length) {
        toast.error("Select at least one room to check in");
        return;
      }
      body.RoomLineIds = ids;
      body.Assignments = ids.map((id) => ({
        RoomLineId: Number(id),
        PhysicalRoomId: assignments[id] ? Number(assignments[id]) : null,
      }));
      const missing = body.Assignments.find((a) => !a.PhysicalRoomId);
      if (missing) {
        toast.error("Assign a ready room for each selected stay");
        return;
      }
    }
    setSaving(true);
    fetch(`${BASE_URL}/HotelReservationBooking/CheckInStay`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...hdr },
      body: JSON.stringify(body),
    })
      .then((r) => r.json())
      .then((d) => {
        if (!apiOk(d)) {
          toast.error(d.message || d.Message || "Check-in failed");
          return;
        }
        toast.success(d.message || d.Message || "Checked in");
        onDone?.(d.result || d.Result);
        onClose?.();
      })
      .finally(() => setSaving(false));
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Check in</DialogTitle>
      <DialogContent>
        {loading ? (
          <Typography variant="body2">Loading…</Typography>
        ) : !data ? (
          <Alert severity="error">Booking not found</Alert>
        ) : !isRoomStay ? (
          <Typography variant="body2" sx={{ mt: 1 }}>
            Check in the whole property stay for {pick(data, "guestName", "GuestName")}?
          </Typography>
        ) : !pendingCount ? (
          <Alert severity="info" sx={{ mt: 1 }}>No rooms are pending check-in.</Alert>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 1.5 }}>
              {multi
                ? "Select stays and assign a ready room to each."
                : "Choose a ready room. Dirty or in-cleaning rooms cannot be used."}
            </Typography>
            {selectionIssues.length ? (
              <Alert severity="warning" sx={{ mb: 1.5 }}>
                {selectionIssues.map((i) => (
                  <Typography key={i.lineId} variant="body2">{i.message}</Typography>
                ))}
              </Alert>
            ) : null}
            <Table size="small">
              <TableHead>
                <TableRow>
                  {multi ? <TableCell padding="checkbox" /> : null}
                  <TableCell>Type</TableCell>
                  <TableCell>Room</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {lines.map((line) => {
                  const id = pick(line, "id", "Id");
                  const options = roomsForLine(line, id);
                  return (
                    <TableRow key={id}>
                      {multi ? (
                        <TableCell padding="checkbox">
                          <Checkbox
                            checked={!!selected[id]}
                            onChange={(e) => setSelected((s) => ({ ...s, [id]: e.target.checked }))}
                          />
                        </TableCell>
                      ) : null}
                      <TableCell>{pick(line, "roomTypeName", "RoomTypeName")}</TableCell>
                      <TableCell>
                        <FormControl fullWidth size="small">
                          <InputLabel>Physical room</InputLabel>
                          <Select
                            label="Physical room"
                            value={assignments[id] ? String(assignments[id]) : ""}
                            onChange={(e) => setAssignments((a) => ({ ...a, [id]: e.target.value }))}
                          >
                            <MenuItem value="">Select room</MenuItem>
                            {options.map((r) => {
                              const pid = String(pick(r, "physicalRoomId", "PhysicalRoomId"));
                              const ready = pick(r, "isReady", "IsReady");
                              const avail = pick(r, "isAvailable", "IsAvailable");
                              const reason = pick(r, "unavailableReason", "UnavailableReason");
                              const hk = HOUSEKEEPING_STATE_LABEL[pick(r, "housekeepingState", "HousekeepingState")] || "";
                              const disabled = !avail || !ready;
                              const tag = ready && avail ? "Ready" : disabled && reason ? reason : hk || "Unavailable";
                              return (
                                <MenuItem key={pid} value={pid} disabled={disabled}>
                                  <Typography component="span" fontWeight={ready ? 600 : 400}>
                                    {pick(r, "roomNumber", "RoomNumber")}
                                  </Typography>
                                  {` · ${tag}`}
                                </MenuItem>
                              );
                            })}
                          </Select>
                        </FormControl>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {multi ? (
              <FormControlLabel
                sx={{ mt: 1 }}
                control={
                  <Checkbox
                    checked={selectedCount === pendingCount}
                    onChange={(e) => {
                      const next = {};
                      lines.forEach((l) => { next[pick(l, "id", "Id")] = e.target.checked; });
                      setSelected(next);
                    }}
                  />
                }
                label="Check in all pending rooms"
              />
            ) : null}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Back</Button>
        <Button variant="contained" onClick={submit} disabled={!canSubmit}>
          {saving ? "Checking in…" : "Check in"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
