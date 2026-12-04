/** Normalize Next.js pathname (trailing slash optional). */
export function normalizeHotelPath(pathname = "") {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/+$/, "");
}

/** Daily front-desk routes that use the shared POS operations shell (no ERP sidebar). */
const HOTEL_OPERATIONS_PATHS = new Set([
  "/hotel-reservation/dashboard",
  "/hotel-reservation/bookings",
  "/hotel-reservation/bookings/edit",
  "/hotel-reservation/bookings/view",
  "/hotel-reservation/availability",
  "/hotel-reservation/rooms",
  "/hotel-reservation/housekeeping",
  "/hotel-reservation/guests",
  "/hotel-reservation/guests/view",
  "/hotel-reservation/room-service-orders",
  "/hotel-reservation/price-quote",
]);

export function isHotelOperationsRoute(pathname) {
  const path = normalizeHotelPath(pathname);
  return HOTEL_OPERATIONS_PATHS.has(path);
}

/** Map pathname → `HOTEL_POS_NAV_ITEMS` id for active highlight. */
export function getHotelOperationsActiveNavId(pathname) {
  const path = normalizeHotelPath(pathname);

  if (path.startsWith("/hotel-reservation/bookings")) return "bookings";
  if (path === "/hotel-reservation/dashboard") return "dashboard";
  if (path === "/hotel-reservation/availability") return "availability";
  if (path === "/hotel-reservation/rooms") return "rooms";
  if (path === "/hotel-reservation/housekeeping") return "housekeeping";
  if (path.startsWith("/hotel-reservation/guests")) return "guests";
  if (path === "/hotel-reservation/room-service-orders") return "roomServiceOrders";
  if (path === "/hotel-reservation/price-quote") return "priceQuote";

  return null;
}