import BASE_URL from "Base/api";

/**
 * The API does not say who created a reservation, so ids created by the signed-in user
 * are remembered in this browser only (per user email).
 */
const storageKey = () => {
  if (typeof window === "undefined") return null;
  const email = localStorage.getItem("user");
  return email ? `photoResvCreatedBy:${email.toLowerCase()}` : null;
};

export const getOwnReservationIds = () => {
  const key = storageKey();
  if (!key) return new Set();
  try {
    const ids = JSON.parse(localStorage.getItem(key) || "[]");
    return new Set((Array.isArray(ids) ? ids : []).map(Number).filter(Number.isFinite));
  } catch {
    return new Set();
  }
};

export const addOwnReservationId = (id) => {
  const key = storageKey();
  const n = Number(id);
  if (!key || !Number.isFinite(n) || n <= 0) return;
  const ids = getOwnReservationIds();
  ids.add(n);
  localStorage.setItem(key, JSON.stringify([...ids]));
};

const idFromCreateResponse = (data) => {
  const r = data?.result ?? data?.Result;
  if (typeof r === "number") return r;
  return r?.id ?? r?.Id ?? r?.reservationId ?? r?.ReservationId ?? null;
};

/**
 * Records the reservation just created. Falls back to the newest reservation with the
 * same couple names created in the last few minutes when the response has no id.
 */
export const rememberCreatedReservation = async (data, coupleNames) => {
  const id = idFromCreateResponse(data);
  if (id) {
    addOwnReservationId(id);
    return;
  }
  if (!coupleNames) return;
  try {
    const res = await fetch(
      `${BASE_URL}/PhotographyReservation/GetAllReservationPaged?SkipCount=0&MaxResultCount=20&Search=${encodeURIComponent(coupleNames)}&Filter=`,
      { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
    );
    const json = await res.json();
    const items = json?.result?.items ?? json?.result?.Items ?? [];
    const cutoff = Date.now() - 5 * 60 * 1000;
    const newest = items
      .filter((i) => String(i.coupleNames ?? "").trim() === String(coupleNames).trim())
      .filter((i) => new Date(i.createdOn).getTime() >= cutoff)
      .sort((a, b) => Number(b.id) - Number(a.id))[0];
    if (newest) addOwnReservationId(newest.id);
  } catch {
    // Best effort only.
  }
};
