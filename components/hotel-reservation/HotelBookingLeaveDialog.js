import React from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";

export default function HotelBookingLeaveDialog({
  open,
  saving,
  onStay,
  onLeave,
  onSaveDraft,
}) {
  return (
    <Dialog open={open} onClose={onStay} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 800 }}>Leave this booking?</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">
          You have unsaved changes on this new booking. Save a draft, leave without saving, or stay here.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2, flexWrap: "wrap", gap: 1 }}>
        <Button onClick={onStay} sx={{ fontWeight: 700 }}>
          Stay
        </Button>
        <Button onClick={onLeave} color="inherit" sx={{ fontWeight: 700 }}>
          Leave
        </Button>
        <Button variant="contained" disabled={saving} onClick={onSaveDraft} sx={{ fontWeight: 800 }}>
          Save draft
        </Button>
      </DialogActions>
    </Dialog>
  );
}