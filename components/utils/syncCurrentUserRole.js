import BASE_URL from "Base/api";
import { PERMISSIONS_UPDATED_EVENT } from "Base/catelogue";

/**
 * The role id is cached in localStorage at sign-in. Re-reads it from the server so a
 * role changed on Administrator > Users applies without signing out, and notifies
 * the sidebar when it changed.
 */
const syncCurrentUserRole = async () => {
  if (typeof window === "undefined") return false;
  const email = localStorage.getItem("user");
  const token = localStorage.getItem("token");
  if (!email || !token) return false;

  try {
    const response = await fetch(
      `${BASE_URL}/User/GetUserDetailByEmail?email=${encodeURIComponent(email)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!response.ok) return false;
    const json = await response.json();
    const serverRole = json?.result?.userRole ?? json?.result?.UserRole;
    if (serverRole == null || String(serverRole) === localStorage.getItem("role")) {
      return false;
    }
    localStorage.setItem("role", String(serverRole));
    window.dispatchEvent(new Event(PERMISSIONS_UPDATED_EVENT));
    return true;
  } catch {
    return false;
  }
};

export default syncCurrentUserRole;
