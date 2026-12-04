import React from "react";
import Link from "next/link";
import { Box, Button, IconButton, Tooltip } from "@mui/material";
import BorderColorIcon from "@mui/icons-material/BorderColor";
import RemoveRedEyeIcon from "@mui/icons-material/RemoveRedEye";
import DeleteConfirmationById from "@/components/UIElements/Modal/DeleteConfirmationById";
import { BOOKING_STATUS } from "@/utils/hotel-reservation/constants";

export default function BookingListRowMenu({
  item,
  update,
  remove,
  approve1,
  approve2,
  onCheckIn,
  onCheckOut,
  fetchList,
  touchTargets = false,
}) {
  const iconSx = touchTargets ? { width: 40, height: 40 } : {};
  const status = item.status ?? item.Status;
  const canCheckIn = update && status === BOOKING_STATUS.Confirmed;
  const canCheckOut = update && status === BOOKING_STATUS.CheckedIn;
  const canEdit = update && status !== BOOKING_STATUS.CheckedOut && status !== BOOKING_STATUS.Cancelled;
  const canElevatedDelete =
    remove && (approve1 || approve2) && status === BOOKING_STATUS.CheckedOut;
  const canDelete =
    canElevatedDelete ||
    (remove && status !== BOOKING_STATUS.CheckedIn && status !== BOOKING_STATUS.CheckedOut);

  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", flexWrap: "nowrap", gap: 0.25 }}>
      <Tooltip title="Open booking">
        <IconButton
          size={touchTargets ? "medium" : "small"}
          sx={iconSx}
          component={Link}
          href={`/hotel-reservation/bookings/view/?id=${item.id}`}
          aria-label="Open booking"
        >
          <RemoveRedEyeIcon color="primary" fontSize="inherit" />
        </IconButton>
      </Tooltip>
      {canEdit ? (
        <Tooltip title="Edit booking">
          <IconButton
            size={touchTargets ? "medium" : "small"}
            sx={iconSx}
            component={Link}
            href={`/hotel-reservation/bookings/edit/?id=${item.id}`}
            aria-label="Edit booking"
          >
            <BorderColorIcon color="primary" fontSize="inherit" />
          </IconButton>
        </Tooltip>
      ) : null}
      {canDelete ? (
        <DeleteConfirmationById
          id={item.id}
          controller="HotelReservationBooking/DeleteBooking"
          fetchItems={fetchList}
        />
      ) : null}
      {canCheckIn ? (
        <Button
          size={touchTargets ? "medium" : "small"}
          variant="contained"
          onClick={() => onCheckIn(item.id)}
          sx={{
            ml: 0.5,
            fontWeight: 800,
            textTransform: "none",
            borderRadius: 2,
            ...(touchTargets ? { minHeight: 40 } : {}),
          }}
        >
          Check in
        </Button>
      ) : null}
      {canCheckOut ? (
        <Button
          size={touchTargets ? "medium" : "small"}
          variant="contained"
          color="secondary"
          onClick={() => onCheckOut(item.id)}
          sx={{
            ml: 0.5,
            fontWeight: 800,
            textTransform: "none",
            borderRadius: 2,
            ...(touchTargets ? { minHeight: 40 } : {}),
          }}
        >
          Check out
        </Button>
      ) : null}
    </Box>
  );
}