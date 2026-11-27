function parseClock(value) {
  const s = String(value || "00:00").slice(0, 5);
  const [hh, mm] = s.split(":").map(Number);
  return { hh: hh || 0, mm: mm || 0 };
}

/** Build wall-clock start/end for a fixed-slot package on a selected calendar date. */
export function fixedSlotWindow(packageDate, slotStart, slotEnd, endsNextDay) {
  if (!packageDate) return null;
  const date = String(packageDate).slice(0, 10);
  const a = parseClock(slotStart);
  const b = parseClock(slotEnd);
  const pad = (n) => String(n).padStart(2, "0");
  const start = `${date}T${pad(a.hh)}:${pad(a.mm)}:00`;
  if (!endsNextDay) {
    return { start, end: `${date}T${pad(b.hh)}:${pad(b.mm)}:00` };
  }
  const [y, m, d] = date.split("-").map(Number);
  const next = new Date(y, m - 1, d + 1);
  const nextDate = `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
  return { start, end: `${nextDate}T${pad(b.hh)}:${pad(b.mm)}:00` };
}

export function formatFixedSlotUsage(slotStart, slotEnd, endsNextDay) {
  const a = String(slotStart || "").slice(0, 5);
  const b = String(slotEnd || "").slice(0, 5);
  if (!endsNextDay) return `${a}–${b}`;
  if (a === b) return `${a}–${b} next day (24 hours)`;
  return `${a}–${b} next day`;
}

export function formatFixedSlotDurationHours(slotStart, slotEnd, endsNextDay) {
  const window = fixedSlotWindow("2026-01-01", slotStart, slotEnd, endsNextDay);
  if (!window) return "";
  const start = new Date(window.start);
  const end = new Date(window.end);
  const hours = (end - start) / 3600000;
  if (hours <= 0) return "Invalid duration";
  if (hours > 24) return "Cannot exceed 24 hours";
  if (Math.abs(hours - Math.round(hours)) < 0.01) {
    const h = Math.round(hours);
    return `${h} hour${h === 1 ? "" : "s"}`;
  }
  return `${hours.toFixed(1)} hours`;
}