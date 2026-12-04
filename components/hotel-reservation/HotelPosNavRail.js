import React, { useMemo } from "react";
import { useRouter } from "next/router";
import {
  Box,
  IconButton,
  Tooltip,
} from "@mui/material";
import ApartmentOutlinedIcon from "@mui/icons-material/ApartmentOutlined";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import { HOTEL_POS_EXIT_PATH, HOTEL_POS_NAV_ITEMS } from "@/utils/hotel-reservation/hotelPosNav";
import { useHotelOperationsNav } from "@/components/hotel-reservation/HotelOperationsNavContext";

const RAIL_BG = "#0F172A";
const RAIL_BORDER = "rgba(148, 163, 184, 0.18)";
const RAIL_ACTIVE = "#2563EB";
const RAIL_MUTED = "#94A3B8";

export default function HotelPosNavRail({ activeId = null }) {
  const router = useRouter();
  const items = useMemo(() => HOTEL_POS_NAV_ITEMS, []);
  const { guard } = useHotelOperationsNav();
  const saving = Boolean(guard?.saving);

  const navigate = (href) => {
    if (!href) return;
    if (guard?.onNavigateRequest) {
      guard.onNavigateRequest(href);
      return;
    }
    router.push(href);
  };

  return (
    <Box
      component="nav"
      aria-label="Hotel front desk"
      sx={{
        width: { xs: "100%", lg: 72 },
        flexShrink: 0,
        bgcolor: RAIL_BG,
        borderRadius: { xs: 2.5, lg: 3 },
        border: `1px solid ${RAIL_BORDER}`,
        display: "flex",
        flexDirection: { xs: "row", lg: "column" },
        alignItems: "center",
        py: { xs: 1, lg: 1.5 },
        px: { xs: 1, lg: 0.75 },
        gap: { xs: 0.5, lg: 0.75 },
        overflowX: { xs: "auto", lg: "visible" },
        overflowY: { lg: "hidden" },
        height: { lg: "100%" },
        minHeight: { xs: "auto", lg: "calc(100vh - 36px)" },
        maxHeight: { xs: "none", lg: "calc(100vh - 36px)" },
        flex: { lg: 1 },
      }}
    >
      <Tooltip title="Hotel Reservation" placement="right">
        <Box
          sx={{
            display: { xs: "none", lg: "flex" },
            alignItems: "center",
            justifyContent: "center",
            width: 48,
            height: 48,
            mb: 0.5,
            borderRadius: 2,
            color: "#E2E8F0",
          }}
        >
          <ApartmentOutlinedIcon />
        </Box>
      </Tooltip>

      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "row", lg: "column" },
          alignItems: "center",
          gap: { xs: 0.5, lg: 0.75 },
          flex: { lg: 1 },
          minHeight: 0,
          overflowY: { lg: "auto" },
          overflowX: { xs: "auto", lg: "visible" },
          width: "100%",
          justifyContent: { xs: "flex-start", lg: "flex-start" },
        }}
      >
      {items.map((item) => {
        const active = Boolean(activeId && item.id === activeId);
        return (
          <Tooltip key={item.id} title={item.title} placement="right">
            <IconButton
              aria-label={item.title}
              aria-current={active ? "page" : undefined}
              disabled={saving}
              onClick={() => {
                if (active) return;
                navigate(item.path);
              }}
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2,
                flexShrink: 0,
                color: active ? "#fff" : RAIL_MUTED,
                bgcolor: active ? RAIL_ACTIVE : "transparent",
                "&:hover": {
                  bgcolor: active ? RAIL_ACTIVE : "rgba(148, 163, 184, 0.12)",
                  color: active ? "#fff" : "#E2E8F0",
                },
              }}
            >
              {item.icon}
            </IconButton>
          </Tooltip>
        );
      })}
      </Box>

      <Box
        sx={{
          mt: { lg: "auto" },
          ml: { xs: "auto", lg: 0 },
          pt: { lg: 1 },
          width: "100%",
          display: "flex",
          justifyContent: "center",
          borderTop: { lg: `1px solid ${RAIL_BORDER}` },
        }}
      >
        <Tooltip title="Back to Hotel Reservation (setup)" placement="right">
          <IconButton
            aria-label="Back to Hotel Reservation setup"
            disabled={saving}
            onClick={() => navigate(HOTEL_POS_EXIT_PATH)}
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              flexShrink: 0,
              color: RAIL_MUTED,
              "&:hover": {
                bgcolor: "rgba(148, 163, 184, 0.12)",
                color: "#E2E8F0",
              },
            }}
          >
            <ArrowBackOutlinedIcon />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
}