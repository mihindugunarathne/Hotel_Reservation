import React, { useState } from "react";
import {
  Accordion, AccordionDetails, AccordionSummary, Box, Typography,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { parseMealInclusionSnapshot } from "@/utils/hotel-reservation/mealInclusionDisplay";

export default function IncludedMealsPanel({
  snapshot,
  title = "Included meals",
  defaultExpanded = false,
  dense = false,
}) {
  const items = parseMealInclusionSnapshot(snapshot);
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (!items?.length) {
    return (
      <Box sx={{ mt: dense ? 0.5 : 1 }}>
        <Typography variant="caption" color="text.secondary">No meals included.</Typography>
      </Box>
    );
  }

  const body = (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {items.map((meal) => (
        <Box key={meal.name}>
          <Typography variant="subtitle2" fontWeight={600}>{meal.name}</Typography>
          {meal.menu ? (
            <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "pre-wrap" }}>
              {meal.menu}
            </Typography>
          ) : (
            <Typography variant="caption" color="text.secondary">Menu details not recorded.</Typography>
          )}
        </Box>
      ))}
    </Box>
  );

  if (dense) {
    return (
      <Accordion
        expanded={expanded}
        onChange={(_, v) => setExpanded(v)}
        disableGutters
        elevation={0}
        sx={{
          mt: 0.5,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 1,
          "&:before": { display: "none" },
        }}
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon fontSize="small" />} sx={{ minHeight: 36, py: 0 }}>
          <Typography variant="caption" fontWeight={600}>{title}</Typography>
        </AccordionSummary>
        <AccordionDetails sx={{ pt: 0, pb: 1.5 }}>{body}</AccordionDetails>
      </Accordion>
    );
  }

  return (
    <Box sx={{ mt: 1.5 }}>
      <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 0.5 }}>{title}</Typography>
      {body}
    </Box>
  );
}