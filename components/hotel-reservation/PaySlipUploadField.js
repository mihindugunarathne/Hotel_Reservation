import React from "react";
import { Box, Button, Typography } from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import { styled } from "@mui/material/styles";
import { PAY_SLIP_ACCEPT } from "@/utils/hotel-reservation/paySlip";

const VisuallyHiddenInput = styled("input")({
  clip: "rect(0 0 0 0)",
  clipPath: "inset(50%)",
  height: 1,
  overflow: "hidden",
  position: "absolute",
  bottom: 0,
  left: 0,
  whiteSpace: "nowrap",
  width: 1,
});

export default function PaySlipUploadField({ file, fileName, onChange, disabled, required }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
        {required ? "Pay slip (required)" : "Pay slip (optional)"} · JPG, PNG, or PDF, max 5MB
      </Typography>
      <Button
        component="label"
        variant="outlined"
        size="small"
        startIcon={<CloudUploadIcon />}
        disabled={disabled}
        sx={{ textTransform: "none" }}
      >
        {fileName || "Choose file"}
        <VisuallyHiddenInput
          type="file"
          accept={PAY_SLIP_ACCEPT}
          onChange={(e) => {
            const selected = e.target.files?.[0] ?? null;
            onChange?.(selected);
            e.target.value = "";
          }}
        />
      </Button>
      {file ? (
        <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.5 }}>
          {file.name}
        </Typography>
      ) : null}
    </Box>
  );
}