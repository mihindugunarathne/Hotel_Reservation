import React from "react";
import { Stack, Typography, Box } from "@mui/material";
import { POS_INK, POS_MUTED } from "@/utils/hotel-reservation/posTheme";

export default function HotelOperationsPageHeader({ title, actions, subtitle }) {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      alignItems={{ xs: "stretch", sm: "center" }}
      justifyContent="space-between"
      spacing={1.5}
      sx={{ mb: 2 }}
    >
      <Box>
        <Typography
          variant="h4"
          sx={{ fontWeight: 800, color: POS_INK, letterSpacing: -0.4, lineHeight: 1.15 }}
        >
          {title}
        </Typography>
        {subtitle ? (
          <Typography variant="body2" sx={{ color: POS_MUTED, mt: 0.5, fontWeight: 600 }}>
            {subtitle}
          </Typography>
        ) : null}
      </Box>
      {actions ? (
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap justifyContent={{ xs: "stretch", sm: "flex-end" }}>
          {actions}
        </Stack>
      ) : null}
    </Stack>
  );
}