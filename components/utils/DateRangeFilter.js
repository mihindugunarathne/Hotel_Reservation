import React from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";

export function getTodayInputValue() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function buildDateRangeQuery(fromDate, toDate) {
  const query = {};
  if (fromDate) query.FromDate = fromDate;
  if (toDate) query.ToDate = toDate;
  return query;
}

export function readQueryValue(query, key) {
  const value = query?.[key];
  if (Array.isArray(value)) return value[0] || "";
  return typeof value === "string" ? value : "";
}

export function appendDateRangeParams(url, fromDate, toDate) {
  let next = url;
  if (fromDate) next += `&FromDate=${encodeURIComponent(fromDate)}`;
  if (toDate) next += `&ToDate=${encodeURIComponent(toDate)}`;
  return next;
}

const fieldSx = { minWidth: 150 };

export default function DateRangeFilter({ fromDate, toDate, onChange }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
      <TextField
        label="From Date"
        type="date"
        size="small"
        value={fromDate}
        onChange={(event) => onChange(event.target.value, toDate)}
        InputLabelProps={{ shrink: true }}
        sx={fieldSx}
      />
      <TextField
        label="To Date"
        type="date"
        size="small"
        value={toDate}
        onChange={(event) => onChange(fromDate, event.target.value)}
        InputLabelProps={{ shrink: true }}
        sx={fieldSx}
      />
      <Button size="small" variant="text" onClick={() => onChange("", "")}>
        Clear
      </Button>
    </Box>
  );
}
