export function getFrontendOrigin() {
  if (typeof window === "undefined") return "";
  return window.location?.origin || "";
}

export function withFrontendOrigin(headers = {}) {
  const origin = getFrontendOrigin();
  if (!origin) return headers;
  return { ...headers, "X-Frontend-Origin": origin };
}
