export const PAGE_ZOOM_KEY = "apexPageZoom";
export const PAGE_ZOOM_MIN = 80;
export const PAGE_ZOOM_MAX = 150;
export const PAGE_ZOOM_STEP = 10;
export const PAGE_ZOOM_DEFAULT = 100;
export const PAGE_ZOOM_EVENT = "apex-page-zoom";

export function clampPageZoom(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return PAGE_ZOOM_DEFAULT;
  const stepped = Math.round(numeric / PAGE_ZOOM_STEP) * PAGE_ZOOM_STEP;
  return Math.min(PAGE_ZOOM_MAX, Math.max(PAGE_ZOOM_MIN, stepped));
}

export function readPageZoom() {
  if (typeof window === "undefined") return PAGE_ZOOM_DEFAULT;
  const raw = sessionStorage.getItem(PAGE_ZOOM_KEY);
  if (raw == null || raw === "") return PAGE_ZOOM_DEFAULT;
  return clampPageZoom(raw);
}

export function applyPageZoom(percent) {
  const value = clampPageZoom(percent);
  if (typeof document === "undefined") return value;

  sessionStorage.setItem(PAGE_ZOOM_KEY, String(value));
  const html = document.documentElement;
  // Menus measure with getBoundingClientRect(), which already includes this
  // zoom, then the browser zooms top/left again. scripts/muiPageZoomLoader.js
  // removes that second scale so dropdowns stay on their fields.
  html.style.zoom = value === PAGE_ZOOM_DEFAULT ? "" : String(value / 100);
  if (value === PAGE_ZOOM_DEFAULT) {
    delete html.dataset.pageZoom;
  } else {
    html.dataset.pageZoom = String(value);
  }
  window.dispatchEvent(new CustomEvent(PAGE_ZOOM_EVENT, { detail: value }));
  return value;
}

export function adjustPageZoom(direction) {
  return applyPageZoom(readPageZoom() + direction * PAGE_ZOOM_STEP);
}

export function clearAppliedPageZoom() {
  if (typeof document === "undefined") return;
  document.documentElement.style.zoom = "";
  delete document.documentElement.dataset.pageZoom;
}
