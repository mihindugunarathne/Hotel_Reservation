import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import BASE_URL from "Base/api";
import { apiOk } from "@/utils/hotel-reservation/api";
import { formatDateTime } from "@/utils/hotel-reservation/format";

export default function GuestStayAccessPanel({ bookingId, canManage, onRefreshBooking }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [codeDialog, setCodeDialog] = useState(null);
  const [busyLine, setBusyLine] = useState(null);

  const hdr = () => {
    const token = localStorage.getItem("token");
    return token
      ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }
      : { "Content-Type": "application/json" };
  };

  const load = useCallback(async () => {
    if (!bookingId) return;
    setLoading(true);
    try {
      const res = await fetch(
        `${BASE_URL}/HotelReservationGuestStayAccess/GetStayAccessForBooking?bookingId=${bookingId}`,
        { headers: hdr() },
      );
      const json = await res.json();
      if (apiOk(json)) setRows(json.result ?? json.Result ?? []);
      else setRows([]);
    } catch (e) {
      console.error(e);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    load();
  }, [load]);

  const issueOrReset = async (lineId, reset) => {
    setBusyLine(lineId);
    try {
      const path = reset ? "ResetStayAccess" : "IssueStayAccess";
      const res = await fetch(`${BASE_URL}/HotelReservationGuestStayAccess/${path}`, {
        method: "POST",
        headers: hdr(),
        body: JSON.stringify({ bookingRoomLineId: lineId }),
      });
      const json = await res.json();
      if (!apiOk(json)) {
        alert(json?.message || json?.Message || "Request failed");
        return;
      }
      const data = json.result ?? json.Result;
      setCodeDialog({
        roomNumber: data?.roomNumber ?? data?.RoomNumber,
        code: data?.accessCode ?? data?.AccessCode,
        message: data?.message ?? data?.Message,
      });
      await load();
    } catch (e) {
      console.error(e);
      alert("Request failed");
    } finally {
      setBusyLine(null);
    }
  };

  const closeCodeDialog = () => {
    setCodeDialog(null);
    // Refreshing the booking unmounts this panel. Keep the one-time code
    // visible until the staff member explicitly dismisses the dialog.
    onRefreshBooking?.();
  };

  if (loading && !rows.length) {
    return <Typography variant="body2" color="text.secondary">Loading guest access…</Typography>;
  }

  if (!rows.length) return null;

  return (
  <>
    <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
      <Typography variant="subtitle2" fontWeight={600} gutterBottom>
        Guest room-service access
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Issue a one-time access code after check-in. Codes are not stored in activity logs — show the code to the guest once.
      </Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Room</TableCell>
            <TableCell>Stay</TableCell>
            <TableCell>Access</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => {
            const lineId = row.bookingRoomLineId ?? row.BookingRoomLineId;
            const canIssue = row.canIssue ?? row.CanIssue;
            const unsupported = row.unsupportedReason ?? row.UnsupportedReason;
            const hasActive = row.hasActiveAccess ?? row.HasActiveAccess;
            const issued = row.issuedOn ?? row.IssuedOn;
            return (
              <TableRow key={lineId || "whole"}>
                <TableCell>{row.roomNumber ?? row.RoomNumber ?? "—"}</TableCell>
                <TableCell>{row.stayStatusLabel ?? row.StayStatusLabel}</TableCell>
                <TableCell>
                  {!canIssue && unsupported ? (
                    <Typography variant="caption" color="text.secondary">{unsupported}</Typography>
                  ) : hasActive ? (
                    <Typography variant="body2">
                      Active · v{row.credentialVersion ?? row.CredentialVersion}
                      {issued ? ` · ${formatDateTime(issued)}` : ""}
                    </Typography>
                  ) : (
                    <Typography variant="body2" color="text.secondary">Not issued</Typography>
                  )}
                </TableCell>
                <TableCell align="right">
                  {canManage && canIssue ? (
                    <Box display="flex" gap={1} justifyContent="flex-end">
                      <Button
                        size="small"
                        variant="contained"
                        disabled={busyLine === lineId}
                        onClick={() => issueOrReset(lineId, false)}
                      >
                        {hasActive ? "New code" : "Issue access"}
                      </Button>
                      {hasActive ? (
                        <Button
                          size="small"
                          variant="outlined"
                          disabled={busyLine === lineId}
                          onClick={() => issueOrReset(lineId, true)}
                        >
                          Reset
                        </Button>
                      ) : null}
                    </Box>
                  ) : null}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Paper>

    <Dialog open={!!codeDialog} onClose={closeCodeDialog} maxWidth="xs" fullWidth>
      <DialogTitle>Guest access code</DialogTitle>
      <DialogContent>
        <Alert severity="warning" sx={{ mb: 2 }}>
          Show this code to the guest once. It cannot be retrieved later.
        </Alert>
        <Typography variant="body2" gutterBottom>
          Room {codeDialog?.roomNumber}
        </Typography>
        <Typography variant="h4" fontWeight={700} textAlign="center" letterSpacing={4}>
          {codeDialog?.code}
        </Typography>
        <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 1 }}>
          {codeDialog?.message}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={closeCodeDialog}>Done</Button>
      </DialogActions>
    </Dialog>
  </>
  );
}
