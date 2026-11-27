export const SESSION_EXPIRED_EVENT = "apexflow:session-expired";
export const SHOW_LOGIN_FLAG = "apexflow:show-login";

const AUTH_FAILURE_SKIP = [
  "/User/SignIn",
  "/User/Logout",
  "/User/SendTwoFactorLoginOtp",
  "/User/VerifyTwoFactorLogin",
  "/User/ForgotPassword",
  "/User/ResetPassword",
];

export function isAccessTokenActive(token) {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    const exp = Number(payload.exp);
    if (!Number.isFinite(exp) || exp <= 0) return false;
    return Date.now() < exp * 1000;
  } catch {
    return false;
  }
}

export function shouldShowLoginImmediately() {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(SHOW_LOGIN_FLAG) === "1";
}

export function markShowLogin() {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(SHOW_LOGIN_FLAG, "1");
}

export function clearShowLogin() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(SHOW_LOGIN_FLAG);
}

export function requestUrl(input) {
  if (typeof input === "string") return input;
  if (typeof Request !== "undefined" && input instanceof Request) return input.url || "";
  return "";
}

export function isAuthFailureIgnored(url) {
  return AUTH_FAILURE_SKIP.some((part) => url.includes(part));
}

export function notifySessionExpired() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}
