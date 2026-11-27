import { BOOKING_KIND } from "./constants";
import { pick } from "./api";

/** Server-provided line/booking unit — not client input. */
export function lineRequiredAccommodationUnitId(line, booking) {
  const fromLine = pick(line, "accommodationUnitId", "AccommodationUnitId");
  if (fromLine) return Number(fromLine);
  const kind = Number(pick(booking, "bookingKind", "BookingKind"));
  if (kind === BOOKING_KIND.WholeUnit) {
    const fromBooking = pick(booking, "accommodationUnitId", "AccommodationUnitId");
    if (fromBooking) return Number(fromBooking);
  }
  return null;
}

/** Match edit-booking rules: unassigned physical rooms stay eligible when a unit is required. */
export function physicalRoomMatchesLineUnit(requiredUnitId, roomUnitId) {
  if (!requiredUnitId) return true;
  if (roomUnitId != null && roomUnitId !== "" && Number(roomUnitId) !== Number(requiredUnitId)) return false;
  return true;
}

export function sortAssignableRooms(options) {
  return [...options].sort((a, b) => {
    const aReady = pick(a, "isReady", "IsReady") ? 1 : 0;
    const bReady = pick(b, "isReady", "IsReady") ? 1 : 0;
    if (aReady !== bReady) return bReady - aReady;
    const aAvail = pick(a, "isAvailable", "IsAvailable") ? 1 : 0;
    const bAvail = pick(b, "isAvailable", "IsAvailable") ? 1 : 0;
    if (aAvail !== bAvail) return bAvail - aAvail;
    const an = String(pick(a, "roomNumber", "RoomNumber") || "");
    const bn = String(pick(b, "roomNumber", "RoomNumber") || "");
    return an.localeCompare(bn, undefined, { numeric: true });
  });
}

export function assignableRoomsForBookingLine(rooms, line, booking, lineId, assignments, selected) {
  const typeId = pick(line, "roomTypeId", "RoomTypeId");
  const requiredUnitId = lineRequiredAccommodationUnitId(line, booking);
  return sortAssignableRooms(
    (rooms || []).filter((r) => {
      const rid = pick(r, "roomTypeId", "RoomTypeId");
      const pid = pick(r, "physicalRoomId", "PhysicalRoomId");
      if (Number(rid) !== Number(typeId)) return false;
      const roomUnit = pick(r, "accommodationUnitId", "AccommodationUnitId");
      if (!physicalRoomMatchesLineUnit(requiredUnitId, roomUnit)) return false;
      const takenByOther = Object.entries(assignments || {}).some(
        ([otherId, val]) => String(otherId) !== String(lineId) && String(val) === String(pid) && selected?.[otherId],
      );
      return !takenByOther;
    }),
  );
}