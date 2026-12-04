import React from "react";
import { FormControl, MenuItem, Pagination, Select, Stack, Typography } from "@mui/material";
import { POS_BLUE, POS_MUTED } from "@/utils/hotel-reservation/posTheme";

const defaultPageSizes = [10, 20, 50];

export default function HotelOperationsTablePagination({
  page,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = defaultPageSizes,
}) {
  const total = Math.max(0, Number(totalCount) || 0);
  const size = Math.max(1, Number(pageSize) || 10);
  const pageCount = Math.max(1, Math.ceil(total / size));
  const currentPage = Math.min(Math.max(1, Number(page) || 1), pageCount);
  const from = total === 0 ? 0 : (currentPage - 1) * size + 1;
  const to = Math.min(currentPage * size, total);

  if (total === 0) return null;

  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      alignItems={{ xs: "stretch", sm: "center" }}
      justifyContent="space-between"
      spacing={1.5}
      sx={{ pt: 0.5 }}
    >
      <Typography variant="body2" sx={{ color: POS_MUTED, fontWeight: 700 }}>
        Showing {from}–{to} of {total}
      </Typography>

      <Stack direction="row" alignItems="center" spacing={1.5} justifyContent={{ xs: "center", sm: "flex-end" }}>
        {onPageSizeChange ? (
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <Select
              value={size}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              sx={{
                borderRadius: 2.5,
                fontWeight: 700,
                bgcolor: "#fff",
                "& .MuiOutlinedInput-notchedOutline": { borderColor: "#E2E8F0" },
              }}
            >
              {pageSizeOptions.map((n) => (
                <MenuItem key={n} value={n}>
                  {n} / page
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        ) : null}

        {pageCount > 1 ? (
          <Pagination
            sx={{
              "& .MuiPaginationItem-root.Mui-selected": { bgcolor: POS_BLUE, color: "#fff" },
            }}
            count={pageCount}
            page={currentPage}
            onChange={(_, p) => onPageChange(p)}
          />
        ) : null}
      </Stack>
    </Stack>
  );
}