import React from "react";
import { useRouter } from "next/router";
import { Box } from "@mui/material";
import HotelPosNavRail from "@/components/hotel-reservation/HotelPosNavRail";
import { HotelOperationsNavProvider } from "@/components/hotel-reservation/HotelOperationsNavContext";
import { getHotelOperationsActiveNavId } from "@/utils/hotel-reservation/hotelOperationsRoutes";

export default function HotelOperationsLayout({ children }) {
  const router = useRouter();
  const activeId = getHotelOperationsActiveNavId(router.pathname);

  return (
    <HotelOperationsNavProvider>
      <Box
        sx={{
          height: { xs: "auto", lg: "100vh" },
          minHeight: "100vh",
          boxSizing: "border-box",
          bgcolor: "#F3F6FB",
          display: "flex",
          flexDirection: { xs: "column", lg: "row" },
          gap: { xs: 1.5, lg: 2 },
          p: { xs: 1.5, md: 2.25 },
          overflow: { xs: "visible", lg: "hidden" },
        }}
      >
        <Box
          sx={{
            flexShrink: 0,
            position: { xs: "sticky", lg: "static" },
            top: { xs: 0 },
            zIndex: 30,
            width: { xs: "100%", lg: "auto" },
            bgcolor: { xs: "#F3F6FB", lg: "transparent" },
            py: { xs: 0.5, lg: 0 },
            alignSelf: { lg: "stretch" },
            display: { lg: "flex" },
          }}
        >
          <HotelPosNavRail activeId={activeId} />
        </Box>
        <Box
          component="main"
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            width: "100%",
            overflowY: { xs: "visible", lg: "auto" },
            overflowX: "hidden",
            WebkitOverflowScrolling: "touch",
            pr: { lg: 0.5 },
          }}
        >
          {children}
        </Box>
      </Box>
    </HotelOperationsNavProvider>
  );
}