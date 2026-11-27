import { PRICING_BASIS } from "@/utils/hotel-reservation/constants";

export function stayNightCount(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const a = new Date(checkIn);
  const b = new Date(checkOut);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  return Math.max(0, Math.round((b - a) / 86400000));
}

export function formatDateShort(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/** e.g. 18 Nov – 20 Nov 2026 · 2 nights */
export function formatStayRange(checkIn, checkOut, options = {}) {
  const { units, basis } = options;
  const ci = checkIn ? new Date(checkIn) : null;
  const co = checkOut ? new Date(checkOut) : null;
  if (!ci || Number.isNaN(ci.getTime())) return "—";

  if (basis === PRICING_BASIS.Hour || basis === PRICING_BASIS.Month) {
    const u = units ?? 1;
    const unitWord = basis === PRICING_BASIS.Hour ? "hour" : "month";
    return `${formatDateShort(checkIn)} · ${u} ${unitWord}${u === 1 ? "" : "s"}`;
  }

  if (!co || Number.isNaN(co.getTime())) {
    return formatDateShort(checkIn);
  }

  const pad = (dt) => ({
    day: dt.getDate(),
    mon: dt.toLocaleDateString(undefined, { month: "short" }),
    year: dt.getFullYear(),
  });
  const s = pad(ci);
  const e = pad(co);
  const nights = units ?? stayNightCount(checkIn, checkOut);
  const range = `${s.day} ${s.mon} – ${e.day} ${e.mon} ${e.year}`;
  return nights > 0 ? `${range} · ${nights} night${nights === 1 ? "" : "s"}` : range;
}

function wallParts(value) {
  const s = String(value);
  const [datePart, timePart] = s.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh = 0, mm = 0] = (timePart || "00:00").replace("Z", "").split(":").map(Number);
  return { y, m, d, hh, mm };
}

function formatWall(value) {
  if (!value) return "—";
  const { y, m, d, hh, mm } = wallParts(value);
  if (!y || !m || !d) return String(value);
  const dt = new Date(y, m - 1, d, hh, mm, 0, 0);
  const day = dt.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  const time = dt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hour12: true });
  return `${day} ${time}`;
}

/** Package stays show the clock interval. Nightly stays keep the date range. */
export function formatOccupation(checkIn, checkOut, options = {}) {
  if (Number(options.occupationMode) === 2) {
    return `${formatWall(checkIn)} – ${formatWall(checkOut)}`;
  }
  return formatStayRange(checkIn, checkOut, options);
}

export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}