import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import { QRCodeCanvas } from "qrcode.react";
import BASE_URL from "Base/api";
import { apiOk } from "@/utils/hotel-reservation/api";

export default function RoomMenuQrDialog({ open, onClose, physicalRoomId, roomNumber, propertyName }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [payload, setPayload] = useState(null);
  const printRef = useRef(null);

  const load = useCallback(async () => {
    if (!physicalRoomId) return;
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${BASE_URL}/HotelReservationGuestStayAccess/GetRoomQr?physicalRoomId=${physicalRoomId}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} },
      );
      const json = await res.json();
      if (!apiOk(json)) {
        setError(json?.message || json?.Message || "Could not load room QR");
        setPayload(null);
        return;
      }
      setPayload(json.result ?? json.Result);
    } catch (e) {
      console.error(e);
      setError("Could not load room QR");
      setPayload(null);
    } finally {
      setLoading(false);
    }
  }, [physicalRoomId]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const handlePrint = () => {
    const w = window.open("", "_blank", "noopener,noreferrer");
    if (!w || !payload) return;
    const qrUrl = payload.qrUrl ?? payload.QrUrl ?? "";
    const instructions = payload.instructions ?? payload.Instructions ?? "";
    const prop = payload.propertyName ?? payload.PropertyName ?? propertyName ?? "";
    const room = payload.roomNumber ?? payload.RoomNumber ?? roomNumber ?? "";
    const canvas = document.getElementById("room-menu-qr-canvas");
    const img = canvas?.toDataURL("image/png") ?? "";
    w.document.write(`
      <!DOCTYPE html><html><head><title>Room ${room} — QR menu</title>
      <style>
        body { font-family: system-ui, sans-serif; text-align: center; padding: 24px; }
        h1 { font-size: 1.25rem; margin-bottom: 4px; }
        p { color: #444; max-width: 360px; margin: 8px auto; font-size: 14px; }
        .url { font-size: 11px; word-break: break-all; color: #666; }
      </style></head><body>
      <h1>${prop}</h1>
      <h2>Room ${room}</h2>
      <p>${instructions}</p>
      ${img ? `<img src="${img}" width="220" height="220" alt="QR" />` : ""}
      <p class="url">${qrUrl}</p>
      </body></html>`);
    w.document.close();
    w.focus();
    w.print();
  };

  const qrUrl = payload?.qrUrl ?? payload?.QrUrl;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Room menu QR</DialogTitle>
      <DialogContent ref={printRef}>
        {loading ? (
          <Box display="flex" justifyContent="center" py={3}>
            <CircularProgress size={32} />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : payload ? (
          <Box textAlign="center" py={1}>
            <Typography variant="subtitle1" fontWeight={600}>
              {payload.propertyName ?? payload.PropertyName ?? propertyName}
            </Typography>
            <Typography variant="h6" gutterBottom>
              Room {payload.roomNumber ?? payload.RoomNumber ?? roomNumber}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {payload.instructions ?? payload.Instructions}
            </Typography>
            {qrUrl ? (
              <QRCodeCanvas id="room-menu-qr-canvas" value={qrUrl} size={200} level="M" includeMargin />
            ) : null}
            <Typography variant="caption" display="block" sx={{ mt: 1, wordBreak: "break-all" }}>
              {qrUrl}
            </Typography>
          </Box>
        ) : null}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        <Button onClick={load} disabled={loading}>
          Refresh
        </Button>
        <Button variant="contained" onClick={handlePrint} disabled={!qrUrl}>
          Print
        </Button>
      </DialogActions>
    </Dialog>
  );
}