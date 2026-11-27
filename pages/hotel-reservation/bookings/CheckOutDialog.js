import React, { useEffect, useMemo, useRef, useState } from "react";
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
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";
import {
  BOOKING_KIND,
  PAYMENT_METHOD,
  PAYMENT_METHOD_LABEL,
  ROOM_STAY_STATUS,
} from "@/utils/hotel-reservation/constants";
import { apiOk, clientRef, money, pick } from "@/utils/hotel-reservation/api";

export default function CheckOutDialog({ open, bookingId, onClose, onDone, token }) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState({});
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState(PAYMENT_METHOD.Cash);
  const [payRef, setPayRef] = useState("");
  const submitLock = useRef(false);
  const payClientRef = useRef(clientRef());

  const hdr = useMemo(
    () => ({ Authorization: `Bearer ${token || (typeof window !== "undefined" ? localStorage.getItem("token") : "")}` }),
    [token],
  );

  useEffect(() => {
    if (!open || !bookingId) return;
    payClientRef.current = clientRef();
    submitLock.current = false;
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
        lines.forEach((l) => {
          if (pick(l, "stayStatus", "StayStatus") === ROOM_STAY_STATUS.CheckedIn) {
            nextSel[pick(l, "id", "Id")] = true;
          }
        });
        setSelected(nextSel);
        const due = Number(pick(ws, "balanceDue", "BalanceDue") || 0);
        setPayAmount(due > 0.01 ? String(due) : "");
      })
      .finally(() => setLoading(false));
  }, [open, bookingId, hdr]);

  const isRoomStay = Number(pick(data, "bookingKind", "BookingKind")) === BOOKING_KIND.RoomStay;
  const inHouse = (pick(data, "roomLines", "RoomLines") || []).filter(
    (l) => pick(l, "stayStatus", "StayStatus") === ROOM_STAY_STATUS.CheckedIn,
  );
  const allLines = pick(data, "roomLines", "RoomLines") || [];
  const selectedIds = inHouse.map((l) => pick(l, "id", "Id")).filter((id) => selected[id]);
  const remainingAfter = isRoomStay
    ? allLines.filter((l) => {
        const id = pick(l, "id", "Id");
        const stay = pick(l, "stayStatus", "StayStatus");
        if (selected[id]) return false;
        return stay !== ROOM_STAY_STATUS.CheckedOut;
      }).length
    : 0;
  const willClose = !isRoomStay || remainingAfter === 0;
  const balanceDue = Number(pick(data, "balanceDue", "BalanceDue") || 0);
  const pay = Number(payAmount) || 0;
  const remainingBalance = Math.max(0, Math.round((balanceDue - pay) * 100) / 100);
  const needsPayment = willClose && remainingBalance > 0.01;

  const submit = () => {
    if (submitLock.current || saving) return;
    if (isRoomStay && !selectedIds.length) {
      toast.error("Select at least one room to check out");
      return;
    }
    if (needsPayment) {
      toast.error(`Collect the remaining balance (${money(remainingBalance)}) to close this reservation.`);
      return;
    }
    if (pay > 0 && pay - balanceDue > 0.01) {
      toast.error(`Payment exceeds balance due (${money(balanceDue)}).`);
      return;
    }
    submitLock.current = true;
    setSaving(true);
    const body = {
      BookingId: bookingId,
      RoomLineIds: isRoomStay ? selectedIds : null,
      PaymentAmount: pay > 0 ? pay : null,
      PaymentMethod: Number(payMethod),
      PaymentReference: payRef || null,
      ClientReference: pay > 0 ? payClientRef.current : null,
    };
    fetch(`${BASE_URL}/HotelReservationBooking/CheckOutStay`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...hdr },
      body: JSON.stringify(body),
    })
      .then((r) => r.json())
      .then((d) => {
        if (!apiOk(d)) {
          toast.error(d.message || d.Message || "Check-out failed");
          submitLock.current = false;
          return;
        }
        toast.success(d.message || d.Message || "Checked out");
        onDone?.(d.result || d.Result);
        onClose?.();
      })
      .catch(() => {
        submitLock.current = false;
        toast.error("Check-out failed");
      })
      .finally(() => setSaving(false));
  };

  const chargeLines = pick(data, "chargeLines", "ChargeLines") || [];
  const payments = (pick(data, "payments", "Payments") || []).filter((p) => Number(pick(p, "recordStatus", "RecordStatus")) !== 2);
  const btnLabel = pay > 0.01 ? "Collect payment & Check out" : "Check out";

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Check out</DialogTitle>
      <DialogContent>
        {loading ? (
          <Typography variant="body2">Loading…</Typography>
        ) : !data ? (
          <Alert severity="error">Booking not found</Alert>
        ) : (
          <>
            <Typography variant="subtitle2" fontWeight={600} sx={{ mt: 1 }}>Charges</Typography>
            <Table size="small" sx={{ mb: 2 }}>
              <TableBody>
                {chargeLines.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell>{pick(row, "description", "Description")}</TableCell>
                    <TableCell align="right">{money(pick(row, "amount", "Amount"))}</TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell><strong>Total charges</strong></TableCell>
                  <TableCell align="right"><strong>{money(pick(data, "chargesTotal", "ChargesTotal"))}</strong></TableCell>
                </TableRow>
              </TableBody>
            </Table>

            <Typography variant="subtitle2" fontWeight={600}>Payments received</Typography>
            <Table size="small" sx={{ mb: 2 }}>
              <TableBody>
                {!payments.length ? (
                  <TableRow><TableCell colSpan={2}><Typography variant="body2" color="text.secondary">None yet</Typography></TableCell></TableRow>
                ) : payments.map((p) => (
                  <TableRow key={pick(p, "id", "Id")}>
                    <TableCell>{PAYMENT_METHOD_LABEL[pick(p, "paymentMethod", "PaymentMethod")] || "Payment"}</TableCell>
                    <TableCell align="right">{money(pick(p, "amount", "Amount"))}</TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell><strong>Balance due</strong></TableCell>
                  <TableCell align="right"><strong>{money(balanceDue)}</strong></TableCell>
                </TableRow>
              </TableBody>
            </Table>

            {isRoomStay && inHouse.length > 1 ? (
              <>
                <Typography variant="subtitle2" fontWeight={600}>Rooms</Typography>
                {inHouse.map((line) => {
                  const id = pick(line, "id", "Id");
                  return (
                    <FormControlLabel
                      key={id}
                      control={
                        <Checkbox
                          checked={!!selected[id]}
                          onChange={(e) => setSelected((s) => ({ ...s, [id]: e.target.checked }))}
                        />
                      }
                      label={`${pick(line, "physicalRoomNumber", "PhysicalRoomNumber") || "Unassigned"} · ${pick(line, "roomTypeName", "RoomTypeName")}`}
                    />
                  );
                })}
                <Typography variant="caption" display="block" color="text.secondary" sx={{ mb: 1 }}>
                  {willClose
                    ? "All remaining rooms are selected — this will close the reservation."
                    : "Partial checkout keeps the reservation open until every room has left."}
                </Typography>
              </>
            ) : isRoomStay && inHouse.length === 1 ? (
              <Alert severity="info" sx={{ mb: 2 }}>
                Checking out {pick(inHouse[0], "physicalRoomNumber", "PhysicalRoomNumber") || "the assigned room"} will close this reservation.
              </Alert>
            ) : null}

            {willClose && remainingBalance > 0.01 ? (
              <Alert severity="warning" sx={{ mb: 2 }}>
                Balance {money(remainingBalance)} must be collected to close the reservation.
              </Alert>
            ) : null}

            {balanceDue > 0.01 ? (
              <Grid container spacing={1} sx={{ mb: 1 }}>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Final payment"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                  />
                </Grid>
                <Grid item xs={6}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Method</InputLabel>
                    <Select label="Method" value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                      {Object.entries(PAYMENT_METHOD_LABEL).map(([v, lbl]) => (
                        <MenuItem key={v} value={Number(v)}>{lbl}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <TextField fullWidth size="small" label="Reference (optional)" value={payRef} onChange={(e) => setPayRef(e.target.value)} />
                </Grid>
              </Grid>
            ) : (
              <Alert severity="success" sx={{ mb: 1 }}>This stay is fully settled.</Alert>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Back</Button>
        <Button variant="contained" onClick={submit} disabled={saving || loading || needsPayment}>
          {saving ? "Working…" : btnLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
