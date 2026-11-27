import BASE_URL from "Base/api";
import { AMENITY_APPLIES_TO } from "./constants";

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem("token")}` };
}

/** Active amenities for villa/unit pickers (unit + both), plus any included ids. */
export function fetchUnitAmenityOptions(includeIds = []) {
  const ids = (includeIds || []).filter((x) => Number(x) > 0);
  const extra = ids.length ? `&includeIds=${ids.join(",")}` : "";
  return fetch(
    `${BASE_URL}/HotelReservationAmenity/GetActiveAmenities?appliesTo=${AMENITY_APPLIES_TO.AccommodationUnit}${extra}`,
    { headers: authHeaders() },
  )
    .then((r) => r.json())
    .then((d) => (d.statusCode === 200 || d.statusCode === "SUCCESS" ? d.result || d.Result || [] : []));
}

/** Active amenities for physical room pickers (room + both), plus any included ids. */
export function fetchRoomAmenityOptions(includeIds = []) {
  const ids = (includeIds || []).filter((x) => Number(x) > 0);
  const extra = ids.length ? `&includeIds=${ids.join(",")}` : "";
  return fetch(
    `${BASE_URL}/HotelReservationAmenity/GetActiveAmenities?appliesTo=${AMENITY_APPLIES_TO.PhysicalRoom}${extra}`,
    { headers: authHeaders() },
  )
    .then((r) => r.json())
    .then((d) => (d.statusCode === 200 || d.statusCode === "SUCCESS" ? d.result || d.Result || [] : []));
}

export function amenityOptionLabel(amenity) {
  if (!amenity) return "";
  let label = amenity.name || "";
  if (amenity.isActive === false) label += " — inactive";
  return label;
}