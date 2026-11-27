import React, { useMemo } from "react";
import { Avatar, Box, MenuItem, TextField, Typography } from "@mui/material";
import { DEFAULT_COMPANY_LOGO } from "Base/catelogue";
import {
  DEFAULT_RESERVATION_COMPANY,
  normalizeReservationCompany,
} from "@/components/Photography/reservationCompany";

/**
 * Company select for photography reservations — shows logo + contact details.
 */
export default function ReservationCompanySelect({
  companies = [],
  value = "",
  onChange,
  name = "CompanyId",
  label = "Company",
  required = false,
  error = false,
  helperText = "",
  disabled = false,
  size = "small",
  showDetails = true,
}) {
  const list = useMemo(
    () =>
      (Array.isArray(companies) ? companies : [])
        .map(normalizeReservationCompany)
        .filter(Boolean),
    [companies]
  );

  const selected = useMemo(() => {
    if (value === "" || value == null) return null;
    return list.find((c) => String(c.id) === String(value)) || null;
  }, [list, value]);

  return (
    <Box>
      <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "5px" }}>
        {label}
        {required ? " *" : ""}
      </Typography>
      <TextField
        select
        fullWidth
        size={size}
        name={name}
        value={value || ""}
        onChange={(e) => onChange?.(e.target.value)}
        error={error}
        helperText={helperText}
        disabled={disabled}
        SelectProps={{
          renderValue: (selectedId) => {
            if (!selectedId) return "Select company";
            const company =
              list.find((c) => String(c.id) === String(selectedId)) || null;
            if (!company) return "Select company";
            return (
              <Box display="flex" alignItems="center" gap={1}>
                <Avatar
                  src={company.logoUrl || DEFAULT_COMPANY_LOGO}
                  alt={company.name}
                  variant="rounded"
                  imgProps={{ style: { objectFit: "contain" } }}
                  sx={{
                    width: 24,
                    height: 24,
                    bgcolor: "grey.100",
                    fontSize: 11,
                    border: "1px solid",
                    borderColor: "divider",
                    flexShrink: 0,
                  }}
                >
                  {(company.name || "?").charAt(0)}
                </Avatar>
                <Typography variant="body2" noWrap>
                  {company.name}
                </Typography>
              </Box>
            );
          },
        }}
      >
        <MenuItem value="">
          <em>Select company</em>
        </MenuItem>
        {list.map((company) => (
          <MenuItem key={company.id} value={company.id} sx={{ py: 1.25 }}>
            <Box display="flex" alignItems="flex-start" gap={1.25} width="100%">
              <Avatar
                src={company.logoUrl || DEFAULT_COMPANY_LOGO}
                alt={company.name}
                variant="rounded"
                imgProps={{ style: { objectFit: "contain" } }}
                sx={{
                  width: 36,
                  height: 36,
                  bgcolor: "grey.100",
                  flexShrink: 0,
                  border: "1px solid",
                  borderColor: "divider",
                }}
              >
                {(company.name || "?").charAt(0)}
              </Avatar>
              <Box minWidth={0} flex={1}>
                <Typography variant="body2" fontWeight={600} noWrap>
                  {company.name || "Unnamed company"}
                </Typography>
                {company.code ? (
                  <Typography variant="caption" color="text.secondary" display="block">
                    Code: {company.code}
                  </Typography>
                ) : null}
                {company.contactNumber ? (
                  <Typography variant="caption" color="text.secondary" display="block">
                    Phone: {company.contactNumber}
                  </Typography>
                ) : null}
                {company.contactPerson ? (
                  <Typography variant="caption" color="text.secondary" display="block">
                    Contact: {company.contactPerson}
                  </Typography>
                ) : null}
                {company.description ? (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      mt: 0.25,
                      whiteSpace: "normal",
                      overflow: "hidden",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                    }}
                  >
                    {company.description}
                  </Typography>
                ) : null}
              </Box>
            </Box>
          </MenuItem>
        ))}
      </TextField>

      {showDetails && selected ? (
        <Box
          mt={1}
          p={1.25}
          borderRadius={1}
          border="1px solid"
          borderColor="divider"
          bgcolor="action.hover"
          display="flex"
          gap={1.25}
          alignItems="flex-start"
        >
          <Avatar
            src={selected.logoUrl || DEFAULT_COMPANY_LOGO || DEFAULT_RESERVATION_COMPANY.logoUrl}
            alt={selected.name}
            variant="rounded"
            sx={{ width: 48, height: 48, bgcolor: "grey.200", flexShrink: 0 }}
          >
            {(selected.name || "?").charAt(0)}
          </Avatar>
          <Box minWidth={0}>
            <Typography variant="body2" fontWeight={700}>
              {selected.name}
            </Typography>
            {selected.contactNumber ? (
              <Typography variant="caption" color="text.secondary" display="block">
                {selected.contactNumber}
              </Typography>
            ) : null}
            {selected.contactPerson ? (
              <Typography variant="caption" color="text.secondary" display="block">
                {selected.contactPerson}
              </Typography>
            ) : null}
            {selected.description ? (
              <Typography variant="caption" color="text.secondary" display="block">
                {selected.description}
              </Typography>
            ) : null}
          </Box>
        </Box>
      ) : null}
    </Box>
  );
}
