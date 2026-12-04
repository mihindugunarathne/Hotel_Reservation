import React from "react";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import EventNoteOutlinedIcon from "@mui/icons-material/EventNoteOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import CleaningServicesOutlinedIcon from "@mui/icons-material/CleaningServicesOutlined";
import RoomServiceOutlinedIcon from "@mui/icons-material/RoomServiceOutlined";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import RequestQuoteOutlinedIcon from "@mui/icons-material/RequestQuoteOutlined";
import { CATEGORY } from "@/utils/hotel-reservation/constants";

/** Leave POS shell → ERP hotel sidebar (Setup). */
export const HOTEL_POS_EXIT_PATH = "/hotel-reservation/properties/";

/** Front-desk operations only (no setup/master data, no Properties). */
export const HOTEL_POS_NAV_ITEMS = [
  {
    id: "dashboard",
    title: "Dashboard",
    short: "Home",
    path: "/hotel-reservation/dashboard/",
    categoryId: CATEGORY.dashboard,
    icon: <DashboardOutlinedIcon />,
  },
  {
    id: "bookings",
    title: "Bookings",
    short: "Bookings",
    path: "/hotel-reservation/bookings/",
    categoryId: CATEGORY.booking,
    icon: <EventNoteOutlinedIcon />,
  },
  {
    id: "availability",
    title: "Availability",
    short: "Avail",
    path: "/hotel-reservation/availability/",
    categoryId: CATEGORY.booking,
    icon: <CalendarMonthOutlinedIcon />,
  },
  {
    id: "rooms",
    title: "Rooms",
    short: "Rooms",
    path: "/hotel-reservation/rooms/",
    categoryId: CATEGORY.property,
    icon: <MeetingRoomOutlinedIcon />,
  },
  {
    id: "housekeeping",
    title: "Housekeeping",
    short: "HK",
    path: "/hotel-reservation/housekeeping/",
    categoryId: CATEGORY.property,
    icon: <CleaningServicesOutlinedIcon />,
  },
  {
    id: "guests",
    title: "Guests",
    short: "Guests",
    path: "/hotel-reservation/guests/",
    categoryId: CATEGORY.guest,
    icon: <PeopleAltOutlinedIcon />,
  },
  {
    id: "roomServiceOrders",
    title: "Room service orders",
    short: "RS",
    path: "/hotel-reservation/room-service-orders/",
    categoryId: CATEGORY.roomServiceOrder,
    icon: <RoomServiceOutlinedIcon />,
  },
  {
    id: "priceQuote",
    title: "Price quote",
    short: "Quote",
    path: "/hotel-reservation/price-quote/",
    categoryId: CATEGORY.pricePreview,
    icon: <RequestQuoteOutlinedIcon />,
  },
];